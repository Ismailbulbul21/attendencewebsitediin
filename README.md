# Somalia Attendance Management System

A comprehensive attendance management system designed specifically for Somali schools using the "Fasalka" (grade) system. Built with React, TypeScript, Tailwind CSS, and Supabase.

## Features

- **Role-based Access Control**: Super Admin, Admin, and Teacher roles
- **Somali Educational System**: Supports Fasalka 1aad through 12aad with A/B sections
- **Attendance Management**: Daily attendance marking with Present/Absent/Late status
- **Bulk Import**: CSV import for student enrollment
- **Real-time Updates**: Live data synchronization
- **Comprehensive Reporting**: Attendance analytics and export capabilities
- **Mobile Responsive**: Works on all devices

## Tech Stack

- **Frontend**: React 19 + TypeScript + Tailwind CSS + Vite
- **Backend**: Supabase (PostgreSQL + Auth + Real-time)
- **Icons**: Lucide React
- **Routing**: React Router DOM

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Supabase account

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd attendencediin
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   # Copy the example environment file
   cp env.example .env
   
   # Edit .env with your Supabase credentials
   VITE_SUPABASE_URL=your_supabase_project_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```
   
   **⚠️ Security Note**: Never commit your `.env` file to version control. The `.env` file is already included in `.gitignore`.

4. **Set up Supabase database**
   - Create a new Supabase project
   - Run the database migrations (see Database Setup section)
   - Configure Row Level Security policies

5. **Start the development server**
   ```bash
   npm run dev
   ```

6. **Open your browser**
   Navigate to `http://localhost:5173`

## Database Setup

### Required Tables

The system uses the following Supabase tables:

- `users` - User authentication and roles
- `classes` - School classes (Fasalka system)
- `students` - Student profiles
- `teachers` - Teacher profiles
- `teacher_classes` - Teacher-class assignments
- `attendance` - Daily attendance records
- `activity_logs` - System audit trail

### Database Functions

- `bulk_insert_students()` - Batch student insertion
- `get_class_mapping()` - Class validation helper
- `check_duplicate_student_ids()` - Duplicate detection

## User Roles

### Super Admin
- Full system access
- Create and manage all users
- Manage all data and settings
- Access to all reports

### Admin
- Manage teachers and students
- Enroll students in classes
- Generate reports and analytics
- Cannot create other admins

### Teacher
- Mark attendance for assigned classes
- View class reports
- Cannot manage other users

## Bulk Import

The system supports CSV import for student enrollment:

### CSV Format (Simple)
```csv
full_name,class_name,class_section
Ahmed Hassan Ali,Fasalka 1aad,A
Fatima Mohamed,Fasalka 1aad,B
```

### CSV Format (With Custom IDs)
```csv
full_name,student_id,class_name,class_section
Ahmed Hassan Ali,STU123456,Fasalka 1aad,A
Fatima Mohamed,STU123457,Fasalka 1aad,B
```

## Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

### Project Structure

```
src/
├── components/          # React components
│   ├── Attendance/     # Attendance management
│   ├── ClassManagement/ # Class management
│   ├── StudentsManagement/ # Student management
│   └── ...
├── contexts/           # React contexts
├── lib/               # Utilities and configurations
├── pages/             # Page components
├── services/          # Business logic services
├── types/             # TypeScript type definitions
└── utils/             # Helper utilities
```

## Security

- **Row Level Security**: Database-level access control
- **Role-based UI**: Interface adapts based on user role
- **Environment Variables**: Sensitive data stored securely
- **Activity Logging**: All actions are logged for audit

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support and questions, please contact the development team.

---

**Note**: This system is specifically designed for Somali educational institutions using the traditional "Fasalka" grade system.