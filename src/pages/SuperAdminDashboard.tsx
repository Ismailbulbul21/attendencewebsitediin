import React, { useState } from 'react'
import DashboardLayout from '../components/DashboardLayout'
import ClassManagement from '../components/ClassManagement/ClassManagement'
import UsersManagement from '../components/UsersManagement/UsersManagement'
import Reports from '../components/Reports/Reports'
import { 
  Users, 
  GraduationCap, 
  BarChart3, 
  Settings,
  UserPlus,
  FileText
} from 'lucide-react'

const ClassesManagement = () => <ClassManagement />

const SettingsPage = () => (
  <div className="bg-white shadow rounded-lg p-6">
    <h2 className="text-xl font-semibold text-gray-900 mb-4">Settings</h2>
    <p className="text-gray-600">System configuration and settings</p>
  </div>
)

const SuperAdminDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState('users')

  const sidebarItems = [
    {
      name: 'Users',
      href: '/super-admin/users',
      icon: Users,
      key: 'users',
      gradient: 'from-red-500 to-pink-500'
    },
    {
      name: 'Classes',
      href: '/super-admin/classes',
      icon: GraduationCap,
      key: 'classes',
      gradient: 'from-blue-500 to-cyan-500'
    },
    {
      name: 'Reports',
      href: '/super-admin/reports',
      icon: BarChart3,
      key: 'reports',
      gradient: 'from-orange-500 to-red-500'
    },
    // Settings removed - hidden from sidebar
    // {
    //   name: 'Settings',
    //   href: '/super-admin/settings',
    //   icon: Settings,
    //   key: 'settings',
    //   gradient: 'from-gray-500 to-slate-500'
    // },
  ]

  const handleCreateUser = () => {
    // This will be handled by the UsersManagement component
    console.log('Create user clicked')
  }

  const handleCreateClass = () => {
    // This will be handled by the ClassManagement component
    console.log('Create class clicked')
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'users':
        return <UsersManagement onCreateUser={handleCreateUser} />
      case 'classes':
        return <ClassesManagement onCreateClass={handleCreateClass} />
      case 'reports':
        return <Reports />
      // Settings case removed - no longer accessible
      default:
        return <UsersManagement onCreateUser={handleCreateUser} />
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-red-900 to-gray-900">
      <DashboardLayout 
        sidebarItems={sidebarItems} 
        title="Super Admin Dashboard"
        onTabChange={setActiveTab}
        activeTab={activeTab}
      >
        {renderContent()}
      </DashboardLayout>
    </div>
  )
}

export default SuperAdminDashboard
