This is a comprehensive master prompt for building a complete attendance management system for schools in Somalia. Let me break down the key components and explain what this system is designed to do:

## System Overview

This is a **role-based attendance management system** specifically designed for Somali schools using the "Fasalka" (grade) system. It's built with React + Tailwind frontend and Supabase backend.

## Core Architecture

### 1. **Four-Tier Role Hierarchy**
- **Super Admin**: Ultimate authority, can create Admins, seed classes, manage everything
- **Admin**: Manages teachers/students, enrolls students, generates reports
- **Teacher**: Works only with assigned classes, marks daily attendance
- **Student**: Passive role, exists to be marked present/absent/late

### 2. **Class Structure (Fasalka System)**
The system uses Somalia's educational terminology:
- **Fasalka 1aad** through **Fasalka 10aad** (Grades 1-10)
- Each Fasalka has sections A and B (except some higher grades only have A)
- Total of **14 class sections** across all grades
- Each section is a separate database entry

### 3. **Database Schema (Supabase)**
- `users` table: Authentication with role information
- `classes` table: All Fasalka sections
- `students` table: Student profiles linked to classes
- `teachers` table: Teacher information
- `teacher_classes` table: Many-to-many relationship
- `attendance` table: Daily attendance records
- `activity_logs` table: Audit trail

## Key Features

### **Attendance Management**
- Teachers mark daily attendance (Present/Absent/Late)
- One record per student per class per day
- Once submitted, teachers cannot edit (only Admins can override)
- Real-time updates via Supabase

### **Bulk Operations**
- CSV upload for student enrollment (Admin/Super Admin only)
- CSV validation with error reporting
- Bulk student promotion at year-end
- Export capabilities for reports and student lists

### **Reporting System**
- Role-based report access
- Filter by class, date, student
- Color-coded status indicators (Green=Present, Red=Absent, Yellow=Late)
- Export to CSV/PDF with formatted headers
- Attendance percentages and summaries

### **Security & Access Control**
- Row-level security policies
- Role-based UI and routing
- Environment variable protection
- Activity logging for accountability

## Technical Implementation

### **Frontend (React + Tailwind)**
- Responsive design for mobile/desktop
- Role-based sidebar navigation
- Searchable/sortable tables with pagination
- Real-time dashboard updates

### **Backend (Supabase)**
- PostgreSQL database with proper indexing
- Real-time subscriptions
- Row-level security policies
- Foreign key constraints for data integrity

### **Scalability Features**
- Optimized for thousands of students
- Efficient bulk operations
- Database indexing for fast queries
- Export optimization for large datasets

## School-Specific Features

### **Somali Context**
- Uses "Fasalka" terminology instead of "Grade"
- Supports the specific section structure (A/B sections)
- Designed for Somali educational system

### **Year-End Operations**
- Student promotion system
- Teacher reassignment
- Class structure updates
- Data archiving and migration

## Why This Design?

This system is specifically tailored for:
1. **Somali schools** using their traditional grade system
2. **Role-based management** ensuring proper hierarchy
3. **Bulk operations** for efficient student management
4. **Audit trails** for accountability
5. **Scalability** for growing schools
6. **Security** with proper access controls

The prompt essentially provides a complete blueprint for building a production-ready attendance management system that can handle the specific needs of Somali educational institutions while maintaining security, scalability, and ease of use.