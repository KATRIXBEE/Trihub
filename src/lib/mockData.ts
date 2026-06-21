export interface User {
  id: string;
  email: string;
  role: 'student' | 'teacher';
  full_name: string;
  created_at: string;
}

export interface CollegeClass {
  id: string;
  name: string;
  branch: string;
  year: string;
}

export interface Student {
  id: string;
  user_id: string;
  roll_no: string;
  branch: string;
  year: string;
  class_id: string;
}

export interface Teacher {
  id: string;
  user_id: string;
  subjects: string[];
  assigned_classes: string[];
}

export interface Attendance {
  id: string;
  student_id: string;
  subject: string;
  date: string; // YYYY-MM-DD
  status: 'present' | 'absent';
}

export interface TimetableEntry {
  id: string;
  class_id: string;
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';
  period: number; // 1 to 8
  subject: string;
  teacher_id: string;
}

export interface Result {
  id: string;
  student_id: string;
  semester: string; // e.g. 'Semester 1', 'Semester 5'
  subject: string;
  marks: number;
  max_marks: number;
}

export interface Schedule {
  id: string;
  class_id: string;
  type: 'exam' | 'test' | 'deadline';
  title: string;
  date: string; // YYYY-MM-DD
}

export interface Competition {
  id: string;
  title: string;
  description: string;
  deadline: string; // YYYY-MM-DD
  posted_by: string; // User ID
}

export interface CompetitionRegistration {
  id: string;
  competition_id: string;
  student_id: string;
  registered_at: string;
}

export interface Scholarship {
  id: string;
  student_id: string;
  status: 'pending' | 'approved' | 'rejected';
  document_url: string | null;
  applied_at: string;
}

export interface Subscription {
  id: string;
  student_id: string;
  status: 'paid' | 'due';
  amount: number;
  due_date: string; // YYYY-MM-DD
}

export interface TravelPass {
  id: string;
  student_id: string;
  route: string;
  valid_until: string; // YYYY-MM-DD
  status: 'active' | 'pending' | 'expired';
}

export interface Notice {
  id: string;
  posted_by: string; // User ID
  title: string;
  body: string;
  visible_to: string; // class_id or 'all'
  created_at: string;
}

// Initial Database Mock Seed
export const INITIAL_CLASSES: CollegeClass[] = [
  { id: 'class-co-ty', name: 'TY Computer Engineering', branch: 'Computer Engineering', year: 'TY' },
  { id: 'class-co-sy', name: 'SY Computer Engineering', branch: 'Computer Engineering', year: 'SY' },
  { id: 'class-co-fy', name: 'FY Computer Engineering', branch: 'Computer Engineering', year: 'FY' },
];

export const INITIAL_USERS: User[] = [
  {
    id: 'student-user-uuid',
    email: 'student@trinity.edu',
    role: 'student',
    full_name: 'Aditya Shinde',
    created_at: new Date('2025-06-01').toISOString(),
  },
  {
    id: 'student2-user-uuid',
    email: 'rohan@trinity.edu',
    role: 'student',
    full_name: 'Rohan Deshmukh',
    created_at: new Date('2025-06-01').toISOString(),
  },
  {
    id: 'teacher-user-uuid',
    email: 'teacher@trinity.edu',
    role: 'teacher',
    full_name: 'Dr. Sunita Patil',
    created_at: new Date('2024-06-01').toISOString(),
  },
];

export const INITIAL_STUDENTS: Student[] = [
  {
    id: 'student-profile-uuid',
    user_id: 'student-user-uuid',
    roll_no: 'TY-CO-42',
    branch: 'Computer Engineering',
    year: 'TY',
    class_id: 'class-co-ty',
  },
  {
    id: 'student2-profile-uuid',
    user_id: 'student2-user-uuid',
    roll_no: 'TY-CO-18',
    branch: 'Computer Engineering',
    year: 'TY',
    class_id: 'class-co-ty',
  },
];

export const INITIAL_TEACHERS: Teacher[] = [
  {
    id: 'teacher-profile-uuid',
    user_id: 'teacher-user-uuid',
    subjects: ['Software Engineering', 'Advanced Java', 'Web Technologies'],
    assigned_classes: ['class-co-ty', 'class-co-sy'],
  },
];

// Pre-fill some attendance records for past 5 days (present/absent mix)
export const INITIAL_ATTENDANCE: Attendance[] = [
  { id: 'att-1', student_id: 'student-profile-uuid', subject: 'Software Engineering', date: '2026-06-15', status: 'present' },
  { id: 'att-2', student_id: 'student-profile-uuid', subject: 'Software Engineering', date: '2026-06-16', status: 'present' },
  { id: 'att-3', student_id: 'student-profile-uuid', subject: 'Software Engineering', date: '2026-06-17', status: 'present' },
  { id: 'att-4', student_id: 'student-profile-uuid', subject: 'Software Engineering', date: '2026-06-18', status: 'absent' },
  { id: 'att-5', student_id: 'student-profile-uuid', subject: 'Software Engineering', date: '2026-06-19', status: 'present' },
  
  { id: 'att-6', student_id: 'student-profile-uuid', subject: 'Advanced Java', date: '2026-06-15', status: 'present' },
  { id: 'att-7', student_id: 'student-profile-uuid', subject: 'Advanced Java', date: '2026-06-16', status: 'present' },
  { id: 'att-8', student_id: 'student-profile-uuid', subject: 'Advanced Java', date: '2026-06-17', status: 'present' },
  { id: 'att-9', student_id: 'student-profile-uuid', subject: 'Advanced Java', date: '2026-06-18', status: 'present' },
  { id: 'att-10', student_id: 'student-profile-uuid', subject: 'Advanced Java', date: '2026-06-19', status: 'absent' },

  { id: 'att-11', student_id: 'student-profile-uuid', subject: 'Web Technologies', date: '2026-06-15', status: 'present' },
  { id: 'att-12', student_id: 'student-profile-uuid', subject: 'Web Technologies', date: '2026-06-16', status: 'absent' },
  { id: 'att-13', student_id: 'student-profile-uuid', subject: 'Web Technologies', date: '2026-06-17', status: 'present' },
  { id: 'att-14', student_id: 'student-profile-uuid', subject: 'Web Technologies', date: '2026-06-18', status: 'present' },
  { id: 'att-15', student_id: 'student-profile-uuid', subject: 'Web Technologies', date: '2026-06-19', status: 'present' },

  // Rohan's attendance (student 2)
  { id: 'att2-1', student_id: 'student2-profile-uuid', subject: 'Software Engineering', date: '2026-06-15', status: 'present' },
  { id: 'att2-2', student_id: 'student2-profile-uuid', subject: 'Software Engineering', date: '2026-06-16', status: 'present' },
  { id: 'att2-3', student_id: 'student2-profile-uuid', subject: 'Software Engineering', date: '2026-06-17', status: 'absent' },
  { id: 'att2-4', student_id: 'student2-profile-uuid', subject: 'Software Engineering', date: '2026-06-18', status: 'absent' },
  { id: 'att2-5', student_id: 'student2-profile-uuid', subject: 'Software Engineering', date: '2026-06-19', status: 'present' },
];

export const INITIAL_TIMETABLE: TimetableEntry[] = [
  // Monday
  { id: 'tt-1', class_id: 'class-co-ty', day: 'Monday', period: 1, subject: 'Advanced Java', teacher_id: 'teacher-profile-uuid' },
  { id: 'tt-2', class_id: 'class-co-ty', day: 'Monday', period: 2, subject: 'Advanced Java', teacher_id: 'teacher-profile-uuid' },
  { id: 'tt-3', class_id: 'class-co-ty', day: 'Monday', period: 3, subject: 'Software Engineering', teacher_id: 'teacher-profile-uuid' },
  { id: 'tt-4', class_id: 'class-co-ty', day: 'Monday', period: 4, subject: 'Software Engineering', teacher_id: 'teacher-profile-uuid' },
  // Tuesday
  { id: 'tt-5', class_id: 'class-co-ty', day: 'Tuesday', period: 1, subject: 'Web Technologies', teacher_id: 'teacher-profile-uuid' },
  { id: 'tt-6', class_id: 'class-co-ty', day: 'Tuesday', period: 2, subject: 'Web Technologies', teacher_id: 'teacher-profile-uuid' },
  { id: 'tt-7', class_id: 'class-co-ty', day: 'Tuesday', period: 5, subject: 'Software Engineering', teacher_id: 'teacher-profile-uuid' },
  // Wednesday
  { id: 'tt-8', class_id: 'class-co-ty', day: 'Wednesday', period: 3, subject: 'Advanced Java', teacher_id: 'teacher-profile-uuid' },
  { id: 'tt-9', class_id: 'class-co-ty', day: 'Wednesday', period: 4, subject: 'Web Technologies', teacher_id: 'teacher-profile-uuid' },
  // Thursday
  { id: 'tt-10', class_id: 'class-co-ty', day: 'Thursday', period: 1, subject: 'Software Engineering', teacher_id: 'teacher-profile-uuid' },
  { id: 'tt-11', class_id: 'class-co-ty', day: 'Thursday', period: 2, subject: 'Advanced Java', teacher_id: 'teacher-profile-uuid' },
  // Friday
  { id: 'tt-12', class_id: 'class-co-ty', day: 'Friday', period: 3, subject: 'Web Technologies', teacher_id: 'teacher-profile-uuid' },
  { id: 'tt-13', class_id: 'class-co-ty', day: 'Friday', period: 4, subject: 'Software Engineering', teacher_id: 'teacher-profile-uuid' },
];

export const INITIAL_RESULTS: Result[] = [
  // Semester 4 (Past results)
  { id: 'res-1', student_id: 'student-profile-uuid', semester: 'Semester 4', subject: 'Database Management Systems', marks: 88, max_marks: 100 },
  { id: 'res-2', student_id: 'student-profile-uuid', semester: 'Semester 4', subject: 'Computer Networks', marks: 82, max_marks: 100 },
  { id: 'res-3', student_id: 'student-profile-uuid', semester: 'Semester 4', subject: 'Operating Systems', marks: 91, max_marks: 100 },
  { id: 'res-4', student_id: 'student-profile-uuid', semester: 'Semester 4', subject: 'Theory of Computation', marks: 76, max_marks: 100 },

  // Semester 5 (Recent results)
  { id: 'res-5', student_id: 'student-profile-uuid', semester: 'Semester 5', subject: 'Software Engineering', marks: 85, max_marks: 100 },
  { id: 'res-6', student_id: 'student-profile-uuid', semester: 'Semester 5', subject: 'Advanced Java', marks: 90, max_marks: 100 },
  { id: 'res-7', student_id: 'student-profile-uuid', semester: 'Semester 5', subject: 'Web Technologies', marks: 94, max_marks: 100 },
  
  // Rohan's results (student 2)
  { id: 'res-8', student_id: 'student2-profile-uuid', semester: 'Semester 5', subject: 'Software Engineering', marks: 74, max_marks: 100 },
  { id: 'res-9', student_id: 'student2-profile-uuid', semester: 'Semester 5', subject: 'Advanced Java', marks: 80, max_marks: 100 },
  { id: 'res-10', student_id: 'student2-profile-uuid', semester: 'Semester 5', subject: 'Web Technologies', marks: 78, max_marks: 100 },
];

export const INITIAL_SCHEDULES: Schedule[] = [
  { id: 'sch-1', class_id: 'class-co-ty', type: 'test', title: 'Internal Unit Test - Java', date: '2026-06-25' },
  { id: 'sch-2', class_id: 'class-co-ty', type: 'deadline', title: 'Software Engineering Project Phase 1 Submission', date: '2026-06-28' },
  { id: 'sch-3', class_id: 'class-co-ty', type: 'exam', title: 'Final Semester Theory Examination', date: '2026-07-10' },
  { id: 'sch-4', class_id: 'class-co-ty', type: 'deadline', title: 'Web Technologies Practical Portfolio Submission', date: '2026-07-03' },
];

export const INITIAL_COMPETITIONS: Competition[] = [
  { id: 'comp-1', title: 'Trinity Hackathon 2026', description: 'A 24-hour hackathon to solve civic problems in Pune. Top prize is ₹25,000.', deadline: '2026-06-30', posted_by: 'teacher-user-uuid' },
  { id: 'comp-2', title: 'National Coding Contest', description: 'Algorithmic programming contest hosted by Computer Engineering Department.', deadline: '2026-07-05', posted_by: 'teacher-user-uuid' },
  { id: 'comp-3', title: 'Web Design Face-Off', description: 'Create a landing page for a sustainable tech company in 3 hours.', deadline: '2026-07-15', posted_by: 'teacher-user-uuid' },
];

export const INITIAL_COMPETITION_REGISTRATIONS: CompetitionRegistration[] = [
  { id: 'reg-1', competition_id: 'comp-1', student_id: 'student-profile-uuid', registered_at: '2026-06-20T10:00:00Z' },
];

export const INITIAL_SCHOLARSHIPS: Scholarship[] = [
  { id: 'sch-app-1', student_id: 'student-profile-uuid', status: 'approved', document_url: '/documents/scholarship_receipt.pdf', applied_at: '2026-05-15T08:30:00Z' },
];

export const INITIAL_SUBSCRIPTIONS: Subscription[] = [
  { id: 'sub-1', student_id: 'student-profile-uuid', status: 'paid', amount: 15000.00, due_date: '2026-06-15' },
  { id: 'sub-2', student_id: 'student-profile-uuid', status: 'due', amount: 5000.00, due_date: '2026-07-15' },
];

export const INITIAL_TRAVEL_PASSES: TravelPass[] = [
  { id: 'pass-1', student_id: 'student-profile-uuid', route: 'Kothrud - Trinity Campus', valid_until: '2026-08-31', status: 'active' },
];

export const INITIAL_NOTICES: Notice[] = [
  {
    id: 'not-1',
    posted_by: 'teacher-user-uuid',
    title: 'Submission Guidelines for SE Practical Lab Book',
    body: 'All students are requested to compile their lab work in a single PDF and submit it to the portal before 28th June. Late submissions will result in a deduction of internal marks.',
    visible_to: 'class-co-ty',
    created_at: '2026-06-20T09:00:00Z',
  },
  {
    id: 'not-2',
    posted_by: 'teacher-user-uuid',
    title: 'Annual Tech Fest "Spandan 2026" Dates Announced',
    body: 'Trinity Polytechnic is proud to announce Spandan 2026 will be held from October 12th to October 15th. Project registrations open next week.',
    visible_to: 'all',
    created_at: '2026-06-21T11:00:00Z',
  },
];
