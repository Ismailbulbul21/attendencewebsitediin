import React, { useState } from 'react'
import DashboardLayout from '../components/DashboardLayout'
import ClassManagement from '../components/ClassManagement/ClassManagement'
import TeachersManagement from '../components/TeachersManagement/TeachersManagement'
import StudentsManagement from '../components/StudentsManagement/StudentsManagement'
import Reports from '../components/Reports/Reports'
import { 
  GraduationCap, 
  Users, 
  UserCheck, 
  BarChart3,
  FileText,
  Upload
} from 'lucide-react'

const ClassesManagement = () => <ClassManagement />

const AdminDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState('classes')

  const sidebarItems = [
    {
      name: 'Classes',
      href: '/admin/classes',
      icon: GraduationCap,
      key: 'classes'
    },
    {
      name: 'Teachers',
      href: '/admin/teachers',
      icon: Users,
      key: 'teachers'
    },
    {
      name: 'Students',
      href: '/admin/students',
      icon: UserCheck,
      key: 'students'
    },
    {
      name: 'Reports',
      href: '/admin/reports',
      icon: BarChart3,
      key: 'reports'
    },
  ]

  const renderContent = () => {
    switch (activeTab) {
      case 'classes':
        return <ClassesManagement />
      case 'teachers':
        return <TeachersManagement />
      case 'students':
        return <StudentsManagement />
      case 'reports':
        return <Reports />
      default:
        return <ClassesManagement />
    }
  }

  return (
    <DashboardLayout 
      sidebarItems={sidebarItems} 
      title="Admin Dashboard"
      onTabChange={setActiveTab}
      activeTab={activeTab}
    >
      {renderContent()}
    </DashboardLayout>
  )
}

export default AdminDashboard
