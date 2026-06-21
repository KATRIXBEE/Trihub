-- Enable UUID extension if not exists
create extension if not exists "uuid-ossp";

-- Drop old tables if they exist to start clean
drop table if exists public.documents cascade;
drop table if exists public.travel_passes cascade;
drop table if exists public.subscriptions cascade;
drop table if exists public.scholarships cascade;
drop table if exists public.competition_registrations cascade;
drop table if exists public.competitions cascade;
drop table if exists public.schedules cascade;
drop table if exists public.results cascade;
drop table if exists public.timetable cascade;
drop table if exists public.attendance cascade;
drop table if exists public.teachers cascade;
drop table if exists public.students cascade;
drop table if exists public.users cascade;
drop table if exists public.classes cascade;

-- 1. Classes Table
create table public.classes (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    branch text not null,
    year text not null, -- 'FY', 'SY', 'TY'
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Seed Classes with predictable UUIDs
insert into public.classes (id, name, branch, year) values
('c0c0c0c0-c0c0-c0c0-c0c0-c0c0c0c00001', 'FY Computer Engineering', 'Computer Engineering', 'FY'),
('c0c0c0c0-c0c0-c0c0-c0c0-c0c0c0c00002', 'SY Computer Engineering', 'Computer Engineering', 'SY'),
('c0c0c0c0-c0c0-c0c0-c0c0-c0c0c0c00003', 'TY Computer Engineering', 'Computer Engineering', 'TY')
on conflict (id) do nothing;

-- 2. Users Table (extends auth.users)
create table public.users (
    id uuid primary key references auth.users(id) on delete cascade,
    email text not null unique,
    role text not null check (role in ('student', 'teacher')),
    full_name text,
    photo_url text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. Students Table
create table public.students (
    id uuid primary key references public.users(id) on delete cascade,
    roll_no text,
    branch text,
    year integer, -- year int (1, 2, 3, etc.)
    class_id uuid references public.classes(id) on delete set null
);

-- 4. Teachers Table
create table public.teachers (
    id uuid primary key references public.users(id) on delete cascade,
    subjects text[] not null default '{}',
    assigned_classes uuid[] not null default '{}'
);

-- 5. Attendance Table
create table public.attendance (
    id uuid primary key default gen_random_uuid(),
    student_id uuid not null references public.students(id) on delete cascade,
    subject text not null,
    date date not null default current_date,
    status text not null check (status in ('present', 'absent')),
    unique(student_id, subject, date)
);

-- 6. Timetable Table
create table public.timetable (
    id uuid primary key default gen_random_uuid(),
    class_id uuid references public.classes(id) on delete cascade,
    day text not null,
    period integer not null,
    subject text not null,
    teacher_id uuid not null references public.teachers(id) on delete cascade,
    unique(class_id, day, period)
);

-- 7. Results Table
create table public.results (
    id uuid primary key default gen_random_uuid(),
    student_id uuid not null references public.students(id) on delete cascade,
    semester integer not null,
    subject text not null,
    marks numeric not null,
    max_marks numeric not null,
    unique(student_id, semester, subject)
);

-- 8. Schedules Table
create table public.schedules (
    id uuid primary key default gen_random_uuid(),
    class_id uuid references public.classes(id) on delete cascade,
    type text not null,
    title text not null,
    date date not null
);

-- 9. Competitions Table
create table public.competitions (
    id uuid primary key default gen_random_uuid(),
    title text not null,
    description text not null,
    deadline date not null,
    posted_by uuid references public.users(id) on delete set null
);

-- 10. Competition Registrations Table
create table public.competition_registrations (
    id uuid primary key default gen_random_uuid(),
    competition_id uuid not null references public.competitions(id) on delete cascade,
    student_id uuid not null references public.students(id) on delete cascade,
    registered_at timestamp with time zone default timezone('utc'::text, now()) not null,
    unique(competition_id, student_id)
);

-- 11. Scholarships Table
create table public.scholarships (
    id uuid primary key default gen_random_uuid(),
    student_id uuid not null references public.students(id) on delete cascade,
    status text not null check (status in ('pending', 'approved', 'rejected')),
    document_url text,
    applied_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 12. Subscriptions Table
create table public.subscriptions (
    id uuid primary key default gen_random_uuid(),
    student_id uuid not null references public.students(id) on delete cascade,
    status text not null check (status in ('paid', 'due')),
    amount numeric not null,
    due_date date not null
);

-- 13. Travel Passes Table
create table public.travel_passes (
    id uuid primary key default gen_random_uuid(),
    student_id uuid not null references public.students(id) on delete cascade,
    route text not null,
    valid_until date not null,
    status text not null check (status in ('active', 'pending', 'expired'))
);

-- 14. Documents Table
create table public.documents (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references public.users(id) on delete cascade,
    doc_type text not null,
    file_url text not null,
    uploaded_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- =========================================================================
-- TRIGGER TO SYNC AUTH.USERS -> PUBLIC.USERS & STUDENTS/TEACHERS
-- =========================================================================
create or replace function public.handle_new_user()
returns trigger as $$
declare
  user_role text;
  fullname text;
  subjects_array text[];
  classes_array uuid[];
begin
  user_role := coalesce(new.raw_user_meta_data->>'role', 'student');
  fullname := coalesce(new.raw_user_meta_data->>'full_name', '');

  -- 1. Insert into public.users
  insert into public.users (id, email, role, full_name, created_at)
  values (new.id, new.email, user_role, fullname, now());

  -- 2. Insert into role-specific tables
  if user_role = 'student' then
    insert into public.students (id, roll_no, branch, year, class_id)
    values (
      new.id,
      coalesce(new.raw_user_meta_data->>'roll_no', ''),
      coalesce(new.raw_user_meta_data->>'branch', ''),
      coalesce((new.raw_user_meta_data->>'year')::integer, 1),
      case 
        when (new.raw_user_meta_data->>'class_id') is not null and (new.raw_user_meta_data->>'class_id') <> ''
        then (new.raw_user_meta_data->>'class_id')::uuid
        else null
      end
    );
  elsif user_role = 'teacher' then
    begin
      select array_agg(val)::text[] into subjects_array
      from jsonb_array_elements_text(coalesce(new.raw_user_meta_data->'subjects', '[]'::jsonb)) as val;
    exception when others then
      subjects_array := array[]::text[];
    end;

    begin
      select array_agg(val::uuid)::uuid[] into classes_array
      from jsonb_array_elements_text(coalesce(new.raw_user_meta_data->'assigned_classes', '[]'::jsonb)) as val;
    exception when others then
      classes_array := array[]::uuid[];
    end;

    insert into public.teachers (id, subjects, assigned_classes)
    values (
      new.id,
      coalesce(subjects_array, array[]::text[]),
      coalesce(classes_array, array[]::uuid[])
    );
  end if;

  return new;
end;
$$ language plpgsql security definer;

-- Create user trigger
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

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
alter table public.documents enable row level security;

-- 1. Classes policies (teachers and students can read all classes for filtering)
create policy "Anyone authenticated can view classes" on public.classes
    for select using (auth.role() = 'authenticated');

-- 2. Users policies
create policy "Users can select their own profile" on public.users
    for select using (auth.uid() = id);

create policy "Users can update their own profile" on public.users
    for update using (auth.uid() = id);

create policy "Teachers can view student profiles" on public.users
    for select using (
        exists (
            select 1 from public.users
            where id = auth.uid() and role = 'teacher'
        )
    );

-- 3. Students policies
create policy "Students can view their own record" on public.students
    for select using (id = auth.uid());

create policy "Teachers can view students in their classes" on public.students
    for select using (
        exists (
            select 1 from public.teachers
            where teachers.id = auth.uid() and students.class_id = any(teachers.assigned_classes)
        )
    );

-- 4. Teachers policies
create policy "Teachers can view their own record" on public.teachers
    for select using (id = auth.uid());

create policy "Students can view teachers" on public.teachers
    for select using (
        exists (
            select 1 from public.students
            where students.id = auth.uid() and teachers.assigned_classes @> array[students.class_id]
        )
    );

-- 5. Attendance policies
create policy "Students can view their own attendance" on public.attendance
    for select using (student_id = auth.uid());

create policy "Teachers can view attendance for their classes" on public.attendance
    for select using (
        exists (
            select 1 from public.teachers t
            join public.students s on s.class_id = any(t.assigned_classes)
            where t.id = auth.uid() and s.id = attendance.student_id
        )
    );

create policy "Teachers can manage attendance for their classes" on public.attendance
    for all using (
        exists (
            select 1 from public.teachers t
            join public.students s on s.class_id = any(t.assigned_classes)
            where t.id = auth.uid() and s.id = attendance.student_id
        )
    );

-- 6. Timetable policies
create policy "Students can view timetable of their class" on public.timetable
    for select using (
        exists (
            select 1 from public.students
            where students.id = auth.uid() and students.class_id = timetable.class_id
        )
    );

create policy "Teachers can view timetable of their assigned classes" on public.timetable
    for select using (
        exists (
            select 1 from public.teachers
            where teachers.id = auth.uid() and timetable.class_id = any(teachers.assigned_classes)
        )
    );

-- 7. Results policies
create policy "Students can view their own results" on public.results
    for select using (student_id = auth.uid());

create policy "Teachers can view results for students they teach" on public.results
    for select using (
        exists (
            select 1 from public.teachers t
            join public.students s on s.class_id = any(t.assigned_classes)
            where t.id = auth.uid() and s.id = results.student_id
        )
    );

create policy "Teachers can manage results for students they teach" on public.results
    for all using (
        exists (
            select 1 from public.teachers t
            join public.students s on s.class_id = any(t.assigned_classes)
            where t.id = auth.uid() and s.id = results.student_id
        )
    );

-- 8. Schedules policies
create policy "Students can view schedules for their class" on public.schedules
    for select using (
        exists (
            select 1 from public.students
            where students.id = auth.uid() and students.class_id = schedules.class_id
        )
    );

create policy "Teachers can view schedules of their assigned classes" on public.schedules
    for select using (
        exists (
            select 1 from public.teachers
            where teachers.id = auth.uid() and schedules.class_id = any(teachers.assigned_classes)
        )
    );

create policy "Teachers can manage schedules for their assigned classes" on public.schedules
    for all using (
        exists (
            select 1 from public.teachers
            where teachers.id = auth.uid() and schedules.class_id = any(teachers.assigned_classes)
        )
    );

-- 9. Competitions policies
create policy "Anyone authenticated can view competitions" on public.competitions
    for select using (auth.role() = 'authenticated');

create policy "Teachers can manage competitions" on public.competitions
    for all using (
        exists (
            select 1 from public.users where id = auth.uid() and role = 'teacher'
        )
    );

-- 10. Competition Registrations policies
create policy "Students can view their own competition registrations" on public.competition_registrations
    for select using (student_id = auth.uid());

create policy "Students can register for competitions" on public.competition_registrations
    for insert with check (student_id = auth.uid());

create policy "Teachers can view registrations for competitions" on public.competition_registrations
    for select using (
        exists (
            select 1 from public.users where id = auth.uid() and role = 'teacher'
        )
    );

-- 11. Scholarships policies
create policy "Students can view/apply for scholarships" on public.scholarships
    for select using (student_id = auth.uid());

create policy "Students can create scholarship applications" on public.scholarships
    for insert with check (student_id = auth.uid());

create policy "Teachers can view student scholarship applications" on public.scholarships
    for select using (
        exists (
            select 1 from public.teachers t
            join public.students s on s.class_id = any(t.assigned_classes)
            where t.id = auth.uid() and s.id = scholarships.student_id
        )
    );

-- 12. Subscriptions policies
create policy "Students can view their own subscriptions" on public.subscriptions
    for select using (student_id = auth.uid());

-- 13. Travel Passes policies
create policy "Students can view/apply for travel passes" on public.travel_passes
    for select using (student_id = auth.uid());

create policy "Students can request travel pass" on public.travel_passes
    for insert with check (student_id = auth.uid());

-- 14. Documents policies
create policy "Users can view/manage their own documents" on public.documents
    for all using (user_id = auth.uid());

create policy "Teachers can view documents of students they teach" on public.documents
    for select using (
        exists (
            select 1 from public.teachers t
            join public.students s on s.class_id = any(t.assigned_classes)
            where t.id = auth.uid() and s.id = documents.user_id
        )
    );

-- =========================================================================
-- STORAGE BUCKETS AND STORAGE POLICIES
-- =========================================================================

-- Create storage buckets
insert into storage.buckets (id, name, public)
values ('student-photos', 'student-photos', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('documents', 'documents', false)
on conflict (id) do nothing;

-- Storage Policies for student-photos
create policy "Students can upload/modify their own photos" on storage.objects
    for all using (
        bucket_id = 'student-photos' and 
        auth.uid()::text = split_part(name, '/', 1)
    );

create policy "Authenticated users can select photos" on storage.objects
    for select using (
        bucket_id = 'student-photos' and 
        auth.role() = 'authenticated'
    );

-- Storage Policies for documents
create policy "Users can upload/manage their own documents files" on storage.objects
    for all using (
        bucket_id = 'documents' and 
        auth.uid()::text = split_part(name, '/', 1)
    );

create policy "Teachers can view student documents files" on storage.objects
    for select using (
        bucket_id = 'documents' and (
            auth.uid()::text = split_part(name, '/', 1) or
            exists (
                select 1 from public.teachers t
                join public.students s on s.class_id = any(t.assigned_classes)
                where t.id = auth.uid() and s.id::text = split_part(name, '/', 1)
            )
        )
    );
