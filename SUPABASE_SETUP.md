# Supabase Database Setup Documentation

## Project Information

**Project Name:** attendance-system-somalia  
**Project ID:** sqbftmobtyfqlfpepuxz  
**Region:** eu-west-1  
**Status:** Active  

**Supabase URL:** https://sqbftmobtyfqlfpepuxz.supabase.co

---

## Database Schema

### Tables Created

#### 1. **users** - User Authentication & Roles
- `id` (UUID, Primary Key)
- `email` (Text, Unique)
- `full_name` (Text)
- `role` (Text) - Enum: 'super_admin', 'admin', 'teacher'
- `created_at` (Timestamp)
- `updated_at` (Timestamp)

**Indexes:**
- `idx_users_email` on email
- `idx_users_role` on role

---

#### 2. **classes** - Fasalka Class Sections
- `id` (UUID, Primary Key)
- `name` (Text) - e.g., 'Fasalka 1aad'
- `section` (Text) - 'A' or 'B'
- `created_at` (Timestamp)

**Unique Constraint:** (name, section)

**Indexes:**
- `idx_classes_name_section` on (name, section)

**Seeded Data:** 14 class sections from Fasalka 1aad to 10aad

---

#### 3. **students** - Student Records
- `id` (UUID, Primary Key)
- `student_id` (Text, Unique) - Custom student ID
- `full_name` (Text)
- `class_id` (UUID, Foreign Key → classes.id)
- `created_at` (Timestamp)
- `updated_at` (Timestamp)

**Indexes:**
- `idx_students_class_id` on class_id
- `idx_students_student_id` on student_id

---

#### 4. **teachers** - Teacher Records
- `id` (UUID, Primary Key)
- `user_id` (UUID, Unique, Foreign Key → users.id)
- `full_name` (Text)
- `created_at` (Timestamp)

**Indexes:**
- `idx_teachers_user_id` on user_id

---

#### 5. **teacher_classes** - Teacher-Class Assignments (Junction Table)
- `id` (UUID, Primary Key)
- `teacher_id` (UUID, Foreign Key → teachers.id)
- `class_id` (UUID, Foreign Key → classes.id)
- `created_at` (Timestamp)

**Unique Constraint:** (teacher_id, class_id)

**Indexes:**
- `idx_teacher_classes_teacher_id` on teacher_id
- `idx_teacher_classes_class_id` on class_id

---

#### 6. **attendance** - Daily Attendance Records
- `id` (UUID, Primary Key)
- `student_id` (UUID, Foreign Key → students.id)
- `class_id` (UUID, Foreign Key → classes.id)
- `date` (Date)
- `status` (Text) - Enum: 'present', 'absent', 'late'
- `marked_by` (UUID, Foreign Key → users.id)
- `created_at` (Timestamp)

**Unique Constraint:** (student_id, class_id, date)

**Indexes:**
- `idx_attendance_student_id` on student_id
- `idx_attendance_class_id` on class_id
- `idx_attendance_date` on date
- `idx_attendance_status` on status
- `idx_attendance_class_date` on (class_id, date)

---

#### 7. **activity_logs** - Audit Trail
- `id` (UUID, Primary Key)
- `user_id` (UUID, Foreign Key → users.id)
- `action` (Text)
- `details` (JSONB)
- `created_at` (Timestamp)

**Indexes:**
- `idx_activity_logs_user_id` on user_id
- `idx_activity_logs_action` on action
- `idx_activity_logs_created_at` on created_at (DESC)

---

## Row Level Security (RLS)

All tables have RLS enabled with the following policies:

### Users Table
- Super Admin can view all users
- Users can view their own record
- Super Admin can insert users
- Super Admin and Admin can update users

### Classes Table
- All authenticated users can view classes
- Super Admin can manage classes

### Students Table
- Admin and Super Admin can view all students
- Teachers can view students in their assigned classes
- Admin and Super Admin can insert/update/delete students

### Teachers Table
- Admin and Super Admin can view all teachers
- Teachers can view their own record
- Admin and Super Admin can manage teachers

### Teacher Classes Table
- Admin and Super Admin can view all assignments
- Teachers can view their own assignments
- Admin and Super Admin can manage assignments

### Attendance Table
- Admin and Super Admin can view all attendance
- Teachers can view attendance for their classes
- Teachers can mark attendance for their classes
- Admin and Super Admin can update/delete attendance

### Activity Logs Table
- Super Admin can view all logs
- Users can view their own logs
- All authenticated users can insert logs

---

## Helper Functions

### 1. **get_teacher_classes(teacher_user_id UUID)**
Returns all classes assigned to a teacher with student counts.

**Returns:**
- class_id
- class_name
- class_section
- student_count

### 2. **get_attendance_stats(p_class_id UUID, p_start_date DATE, p_end_date DATE)**
Returns attendance statistics for a class within a date range.

**Returns:**
- total_days
- total_students
- present_count
- absent_count
- late_count
- attendance_rate (percentage)

---

## Seeded Classes (14 Total)

| Fasalka | Section A | Section B |
|---------|-----------|-----------|
| 1aad    | ✓         | ✓         |
| 2aad    | ✓         | ✓         |
| 3aad    | ✓         | ✓         |
| 4aad    | ✓         | -         |
| 5aad    | ✓         | ✓         |
| 6aad    | ✓         | -         |
| 7aad    | ✓         | -         |
| 8aad    | ✓         | -         |
| 9aad    | ✓         | -         |
| 10aad   | ✓         | -         |

---

## Migrations Applied

1. `create_users_table`
2. `create_classes_table`
3. `create_students_table`
4. `create_teachers_table`
5. `create_teacher_classes_table`
6. `create_attendance_table`
7. `create_activity_logs_table`
8. `setup_row_level_security`
9. `setup_rls_students_teachers`
10. `setup_rls_attendance_logs`
11. `create_helper_functions`

---

## Environment Variables

Copy the `.env.example` file to `.env` and update with your credentials:

```env
VITE_SUPABASE_URL=https://sqbftmobtyfqlfpepuxz.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key_here
```

**Note:** The actual credentials are already configured in your `.env` file.

---

## Next Steps

1. ✅ Database schema created
2. ✅ RLS policies applied
3. ✅ Helper functions created
4. ✅ Classes seeded
5. ✅ TypeScript types generated
6. ⏳ Create Supabase client configuration
7. ⏳ Build authentication system
8. ⏳ Create role-based routing
9. ⏳ Build UI components
10. ⏳ Implement attendance marking
11. ⏳ Build reporting system
12. ⏳ Add CSV upload/export

---

## Database Access

Visit your Supabase dashboard:
https://supabase.com/dashboard/project/sqbftmobtyfqlfpepuxz

---

## Security Notes

- All tables have Row Level Security enabled
- Foreign key constraints ensure data integrity
- Unique constraints prevent duplicates
- Indexes optimize query performance
- Activity logs provide audit trail
- Environment variables protect sensitive keys

---

**Database Status:** ✅ Ready for Frontend Development



