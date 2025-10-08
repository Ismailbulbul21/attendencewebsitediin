import React, { useState } from 'react'
import DashboardLayout from '../components/DashboardLayout'
import AttendanceMarking from '../components/Attendance/AttendanceMarking'
import MyClasses from '../components/TeacherDashboard/MyClasses'
import { 
  GraduationCap, 
  CheckSquare,
  BarChart3
} from 'lucide-react'

const Attendance = () => <AttendanceMarking />

const TeacherDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState('classes')

  const sidebarItems = [
    {
      name: 'My Classes',
      href: '/teacher/classes',
      icon: GraduationCap,
      key: 'classes'
    },
    {
      name: 'Attendance',
      href: '/teacher/attendance',
      icon: CheckSquare,
      key: 'attendance'
    },
  ]

  const renderContent = () => {
    switch (activeTab) {
      case 'classes':
        return <MyClasses />
      case 'attendance':
        return <Attendance />
      default:
        return <MyClasses />
    }
  }

  return (
    <DashboardLayout 
      sidebarItems={sidebarItems} 
      title="Teacher Dashboard"
      onTabChange={setActiveTab}
      activeTab={activeTab}
    >
      {renderContent()}
    </DashboardLayout>
  )
}

export default TeacherDashboard
