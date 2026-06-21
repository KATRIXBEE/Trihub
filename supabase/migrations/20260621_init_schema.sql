-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. Classes Table
create table public.classes (
    id uuid primary key default uuid_generate_v4(),
    name text not null,
    branch text not null,
    year text not null, -- e.g., 'FY', 'SY', 'TY'
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. Users Table (extends auth.users)
create table public.users (
    id uuid primary key references auth.users on delete cascade,
    email text not null unique,
    role text not null check (role in ('student', 'teacher')),
    full_name text not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. Students Table
create table public.students (
    id uuid primary key default uuid_generate_v4(),
    user_id uuid not null unique references public.users(id) on delete cascade,
    roll_no text not null unique,
    branch text not null,
    year text not null,
    class_id uuid not null references public.classes(id) on delete restrict,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. Teachers Table
create table public.teachers (
    id uuid primary key default uuid_generate_v4(),
    user_id uuid not null unique references public.users(id) on delete cascade,
    subjects text[] not null default '{}', -- array of subject names
    assigned_classes uuid[] not null default '{}', -- array of class UUIDs
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 5. Attendance Table
create table public.attendance (
    id uuid primary key default uuid_generate_v4(),
    student_id uuid not null references public.students(id) on delete cascade,
    subject text not null,
    date date not null default current_date,
    status text not null check (status in ('present', 'absent')),
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    unique (student_id, subject, date)
);

-- 6. Timetable Table
create table public.timetable (
    id uuid primary key default uuid_generate_v4(),
    class_id uuid not null references public.classes(id) on delete cascade,
    day text not null check (day in ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday')),
    period integer not null check (period between 1 and 8),
    subject text not null,
    teacher_id uuid not null references public.teachers(id) on delete cascade,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    unique (class_id, day, period)
);

-- 7. Results Table
create table public.results (
    id uuid primary key default uuid_generate_v4(),
    student_id uuid not null references public.students(id) on delete cascade,
    semester text not null, -- e.g., 'Sem 1', 'Sem 2'
    subject text not null,
    marks integer not null check (marks >= 0),
    max_marks integer not null check (max_marks > 0),
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    unique (student_id, semester, subject)
);

-- 8. Schedules Table (Exams, tests, deadlines)
create table public.schedules (
    id uuid primary key default uuid_generate_v4(),
    class_id uuid not null references public.classes(id) on delete cascade,
    type text not null check (type in ('exam', 'test', 'deadline')),
    title text not null,
    date date not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 9. Competitions Table
create table public.competitions (
    id uuid primary key default uuid_generate_v4(),
    title text not null,
    description text not null,
    deadline date not null,
    posted_by uuid not null references public.users(id) on delete cascade,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 10. Competition Registrations Table
create table public.competition_registrations (
    id uuid primary key default uuid_generate_v4(),
    competition_id uuid not null references public.competitions(id) on delete cascade,
    student_id uuid not null references public.students(id) on delete cascade,
    registered_at timestamp with time zone default timezone('utc'::text, now()) not null,
    unique (competition_id, student_id)
);

-- 11. Scholarships Table
create table public.scholarships (
    id uuid primary key default uuid_generate_v4(),
    student_id uuid not null references public.students(id) on delete cascade,
    status text not null check (status in ('pending', 'approved', 'rejected')),
    document_url text,
    applied_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 12. Subscriptions Table (Fees/Subscriptions)
create table public.subscriptions (
    id uuid primary key default uuid_generate_v4(),
    student_id uuid not null references public.students(id) on delete cascade,
    status text not null check (status in ('paid', 'due')),
    amount numeric(10, 2) not null check (amount >= 0),
    due_date date not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 13. Travel Passes Table
create table public.travel_passes (
    id uuid primary key default uuid_generate_v4(),
    student_id uuid not null references public.students(id) on delete cascade,
    route text not null,
    valid_until date not null,
    status text not null check (status in ('active', 'pending', 'expired')),
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 14. Notices Table
create table public.notices (
    id uuid primary key default uuid_generate_v4(),
    posted_by uuid not null references public.users(id) on delete cascade,
    title text not null,
    body text not null,
    visible_to text not null, -- class_id (UUID string) or 'all'
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);


-- =========================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =========================================================================

-- Enable RLS on all tables
alter table public.users enable row level security;
alter table public.classes enable row level security;
alter table public.students enable row level security;
alter table public.teachers enable row level security;
alter table public.attendance enable row level security;
alter table public.timetable enable row level security;
alter table public.results enable row level security;
alter table public.schedules enable row level security;
alter table public.competitions enable row level security;
alter table public.competition_registrations enable row level security;
alter table public.scholarships enable row level security;
alter table public.subscriptions enable row level security;
alter table public.travel_passes enable row level security;
alter table public.notices enable row level security;


-- 1. Users Policies
create policy "Users can select their own profile" on public.users
    for select using (auth.uid() = id);

create policy "Users can update their own profile" on public.users
    for update using (auth.uid() = id);


-- 2. Classes Policies
create policy "Students can view their assigned class" on public.classes
    for select using (
        exists (
            select 1 from public.students
            where students.user_id = auth.uid() and students.class_id = classes.id
        )
    );

create policy "Teachers can view their assigned classes" on public.classes
    for select using (
        exists (
            select 1 from public.teachers
            where teachers.user_id = auth.uid() and teachers.assigned_classes @> array[classes.id]
        )
    );


-- 3. Students Policies
create policy "Students can select their own student record" on public.students
    for select using (user_id = auth.uid());

create policy "Teachers can select students in their assigned classes" on public.students
    for select using (
        exists (
            select 1 from public.teachers
            where teachers.user_id = auth.uid() and teachers.assigned_classes @> array[students.class_id]
        )
    );


-- 4. Teachers Policies
create policy "Teachers can select their own teacher record" on public.teachers
    for select using (user_id = auth.uid());

create policy "Students can view teachers of their class" on public.teachers
    for select using (
        exists (
            select 1 from public.students
            where students.user_id = auth.uid()
            and teachers.assigned_classes @> array[students.class_id]
        )
    );


-- Helper function to check if student is in class taught by teacher
create or replace function public.is_student_taught_by_teacher(student_uuid uuid, teacher_user_uuid uuid)
returns boolean security definer as $$
begin
    return exists (
        select 1 from public.students s
        join public.teachers t on t.assigned_classes @> array[s.class_id]
        where s.id = student_uuid and t.user_id = teacher_user_uuid
    );
end;
$$ language plpgsql;


-- 5. Attendance Policies
create policy "Students can view their own attendance" on public.attendance
    for select using (
        exists (
            select 1 from public.students
            where students.user_id = auth.uid() and students.id = attendance.student_id
        )
    );

create policy "Teachers can view attendance for their classes" on public.attendance
    for select using (
        public.is_student_taught_by_teacher(attendance.student_id, auth.uid())
    );

create policy "Teachers can insert/update attendance for their classes" on public.attendance
    for all using (
        public.is_student_taught_by_teacher(attendance.student_id, auth.uid())
    );


-- 6. Timetable Policies
create policy "Students can view timetable of their class" on public.timetable
    for select using (
        exists (
            select 1 from public.students
            where students.user_id = auth.uid() and students.class_id = timetable.class_id
        )
    );

create policy "Teachers can view timetable of their assigned classes" on public.timetable
    for select using (
        exists (
            select 1 from public.teachers
            where teachers.user_id = auth.uid() and teachers.assigned_classes @> array[timetable.class_id]
        )
    );


-- 7. Results Policies
create policy "Students can view their own results" on public.results
    for select using (
        exists (
            select 1 from public.students
            where students.user_id = auth.uid() and students.id = results.student_id
        )
    );

create policy "Teachers can view results for students they teach" on public.results
    for select using (
        public.is_student_taught_by_teacher(results.student_id, auth.uid())
    );

create policy "Teachers can insert/update results for students they teach" on public.results
    for all using (
        public.is_student_taught_by_teacher(results.student_id, auth.uid())
    );


-- 8. Schedules Policies
create policy "Students can view schedules for their class" on public.schedules
    for select using (
        exists (
            select 1 from public.students
            where students.user_id = auth.uid() and students.class_id = schedules.class_id
        )
    );

create policy "Teachers can view schedules of their assigned classes" on public.schedules
    for select using (
        exists (
            select 1 from public.teachers
            where teachers.user_id = auth.uid() and teachers.assigned_classes @> array[schedules.class_id]
        )
    );

create policy "Teachers can manage schedules for their assigned classes" on public.schedules
    for all using (
        exists (
            select 1 from public.teachers
            where teachers.user_id = auth.uid() and teachers.assigned_classes @> array[schedules.class_id]
        )
    );


-- 9. Competitions Policies
create policy "Anyone authenticated can view competitions" on public.competitions
    for select using (true);

create policy "Teachers can create and manage competitions" on public.competitions
    for all using (
        exists (
            select 1 from public.teachers where teachers.user_id = auth.uid()
        )
    );


-- 10. Competition Registrations Policies
create policy "Students can view their own registrations" on public.competition_registrations
    for select using (
        exists (
            select 1 from public.students
            where students.user_id = auth.uid() and students.id = competition_registrations.student_id
        )
    );

create policy "Students can register for competitions" on public.competition_registrations
    for insert with check (
        exists (
            select 1 from public.students
            where students.user_id = auth.uid() and students.id = competition_registrations.student_id
        )
    );

create policy "Teachers can view registrations for competitions they teach/manage" on public.competition_registrations
    for select using (true);


-- 11. Scholarships Policies
create policy "Students can view/create their own scholarship status" on public.scholarships
    for select using (
        exists (
            select 1 from public.students
            where students.user_id = auth.uid() and students.id = scholarships.student_id
        )
    );

create policy "Students can insert their own scholarship applications" on public.scholarships
    for insert with check (
        exists (
            select 1 from public.students
            where students.user_id = auth.uid() and students.id = scholarships.student_id
        )
    );


-- 12. Subscriptions Policies
create policy "Students can view their own subscriptions/fees" on public.subscriptions
    for select using (
        exists (
            select 1 from public.students
            where students.user_id = auth.uid() and students.id = subscriptions.student_id
        )
    );


-- 13. Travel Passes Policies
create policy "Students can view/apply for travel passes" on public.travel_passes
    for select using (
        exists (
            select 1 from public.students
            where students.user_id = auth.uid() and students.id = travel_passes.student_id
        )
    );

create policy "Students can insert travel pass requests" on public.travel_passes
    for insert with check (
        exists (
            select 1 from public.students
            where students.user_id = auth.uid() and students.id = travel_passes.student_id
        )
    );


-- 14. Notices Policies
create policy "Users can view notices visible to them" on public.notices
    for select using (
        visible_to = 'all' or
        exists (
            select 1 from public.students
            where students.user_id = auth.uid() and students.class_id::text = visible_to
        ) or
        exists (
            select 1 from public.teachers
            where teachers.user_id = auth.uid() and teachers.assigned_classes @> array[visible_to::uuid]
        )
    );

create policy "Teachers can create notices" on public.notices
    for insert with check (
        exists (
            select 1 from public.teachers where teachers.user_id = auth.uid()
        )
    );
