-- =========================================================================
-- SECURITY DEFINER HELPER FUNCTIONS (To break RLS recursion loop)
-- =========================================================================

-- 1. Check if user is a teacher
create or replace function public.is_teacher(user_uid uuid)
returns boolean security definer set search_path = public as $$
begin
  return exists (
    select 1 from public.users
    where id = user_uid and role = 'teacher'
  );
end;
$$ language plpgsql;

-- 2. Check if a teacher teaches a specific class
create or replace function public.is_teacher_of_class(teacher_uid uuid, class_uid uuid)
returns boolean security definer set search_path = public as $$
begin
  return exists (
    select 1 from public.teachers
    where id = teacher_uid and class_uid = any(assigned_classes)
  );
end;
$$ language plpgsql;

-- 3. Check if a student is in a specific class
create or replace function public.is_student_of_class(student_uid uuid, class_uid uuid)
returns boolean security definer set search_path = public as $$
begin
  return exists (
    select 1 from public.students
    where id = student_uid and class_id = class_uid
  );
end;
$$ language plpgsql;

-- 4. Check if a teacher teaches a specific student
create or replace function public.is_teacher_of_student(teacher_uid uuid, student_uid uuid)
returns boolean security definer set search_path = public as $$
begin
  return exists (
    select 1 from public.teachers t
    join public.students s on s.class_id = any(t.assigned_classes)
    where t.id = teacher_uid and s.id = student_uid
  );
end;
$$ language plpgsql;

-- 5. Check if a student is taught by a specific teacher
create or replace function public.is_student_of_teacher(student_uid uuid, teacher_uid uuid)
returns boolean security definer set search_path = public as $$
begin
  return exists (
    select 1 from public.students s
    join public.teachers t on s.class_id = any(t.assigned_classes)
    where s.id = student_uid and t.id = teacher_uid
  );
end;
$$ language plpgsql;

-- 6. Helper for storage objects checking student ID as string
create or replace function public.is_teacher_of_student_str(teacher_uid uuid, student_uid_str text)
returns boolean security definer set search_path = public as $$
declare
  student_uuid uuid;
begin
  begin
    student_uuid := student_uid_str::uuid;
  exception when others then
    return false;
  end;
  return public.is_teacher_of_student(teacher_uid, student_uuid);
end;
$$ language plpgsql;

-- =========================================================================
-- REWRITE RLS POLICIES USING THE SECURITY DEFINER FUNCTIONS
-- =========================================================================

-- 1. Users policies
drop policy if exists "Teachers can view student profiles" on public.users;
create policy "Teachers can view student profiles" on public.users
    for select using (
        public.is_teacher(auth.uid())
    );

-- 2. Students policies
drop policy if exists "Teachers can view students in their classes" on public.students;
create policy "Teachers can view students in their classes" on public.students
    for select using (
        public.is_teacher_of_class(auth.uid(), class_id)
    );

-- 3. Teachers policies
drop policy if exists "Students can view teachers" on public.teachers;
create policy "Students can view teachers" on public.teachers
    for select using (
        public.is_student_of_teacher(auth.uid(), id)
    );

-- 4. Attendance policies
drop policy if exists "Teachers can view attendance for their classes" on public.attendance;
drop policy if exists "Teachers can manage attendance for their classes" on public.attendance;

create policy "Teachers can view attendance for their classes" on public.attendance
    for select using (
        public.is_teacher_of_student(auth.uid(), student_id)
    );

create policy "Teachers can manage attendance for their classes" on public.attendance
    for all using (
        public.is_teacher_of_student(auth.uid(), student_id)
    );

-- 5. Timetable policies
drop policy if exists "Students can view timetable of their class" on public.timetable;
drop policy if exists "Teachers can view timetable of their assigned classes" on public.timetable;

create policy "Students can view timetable of their class" on public.timetable
    for select using (
        public.is_student_of_class(auth.uid(), class_id)
    );

create policy "Teachers can view timetable of their assigned classes" on public.timetable
    for select using (
        public.is_teacher_of_class(auth.uid(), class_id)
    );

-- 6. Results policies
drop policy if exists "Teachers can view results for students they teach" on public.results;
drop policy if exists "Teachers can manage results for students they teach" on public.results;

create policy "Teachers can view results for students they teach" on public.results
    for select using (
        public.is_teacher_of_student(auth.uid(), student_id)
    );

create policy "Teachers can manage results for students they teach" on public.results
    for all using (
        public.is_teacher_of_student(auth.uid(), student_id)
    );

-- 7. Schedules policies
drop policy if exists "Students can view schedules for their class" on public.schedules;
drop policy if exists "Teachers can view schedules of their assigned classes" on public.schedules;
drop policy if exists "Teachers can manage schedules for their assigned classes" on public.schedules;

create policy "Students can view schedules for their class" on public.schedules
    for select using (
        public.is_student_of_class(auth.uid(), class_id)
    );

create policy "Teachers can view schedules of their assigned classes" on public.schedules
    for select using (
        public.is_teacher_of_class(auth.uid(), class_id)
    );

create policy "Teachers can manage schedules for their assigned classes" on public.schedules
    for all using (
        public.is_teacher_of_class(auth.uid(), class_id)
    );

-- 8. Competitions policies
drop policy if exists "Teachers can manage competitions" on public.competitions;
create policy "Teachers can manage competitions" on public.competitions
    for all using (
        public.is_teacher(auth.uid())
    );

-- 9. Competition Registrations policies
drop policy if exists "Teachers can view registrations for competitions" on public.competition_registrations;
create policy "Teachers can view registrations for competitions" on public.competition_registrations
    for select using (
        public.is_teacher(auth.uid())
    );

-- 10. Scholarships policies
drop policy if exists "Teachers can view student scholarship applications" on public.scholarships;
create policy "Teachers can view student scholarship applications" on public.scholarships
    for select using (
        public.is_teacher_of_student(auth.uid(), student_id)
    );

-- 11. Documents policies
drop policy if exists "Teachers can view documents of students they teach" on public.documents;
create policy "Teachers can view documents of students they teach" on public.documents
    for select using (
        public.is_teacher_of_student(auth.uid(), user_id)
    );

-- 12. Storage Policies for documents
drop policy if exists "Teachers can view student documents files" on storage.objects;
create policy "Teachers can view student documents files" on storage.objects
    for select using (
        bucket_id = 'documents' and (
            auth.uid()::text = split_part(name, '/', 1) or
            public.is_teacher_of_student_str(auth.uid(), split_part(name, '/', 1))
        )
    );
