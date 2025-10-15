import React, { useState, useEffect } from 'react'
import DashboardLayout from '../components/DashboardLayout'
import ClassManagement from '../components/ClassManagement/ClassManagement'
import TeachersManagement from '../components/TeachersManagement/TeachersManagement'
import StudentsManagement from '../components/StudentsManagement/StudentsManagement'
import Reports from '../components/Reports/Reports'
import { supabase } from '../lib/supabase'
import { 
  GraduationCap, 
  Users, 
  UserCheck, 
  BarChart3,
  FileText,
  Upload,
  TrendingUp,
  Activity,
  Clock,
  CheckCircle
} from 'lucide-react'

const ClassesManagement = () => <ClassManagement />

// Dashboard Overview Component
const DashboardOverview = () => {
  const [stats, setStats] = useState([
    {
      name: 'Total Classes',
      value: '0',
      change: '+0%',
      changeType: 'positive',
      icon: GraduationCap,
      color: 'from-blue-500 to-cyan-500'
    },
    {
      name: 'Active Teachers',
      value: '0',
      change: '+0%',
      changeType: 'positive',
      icon: Users,
      color: 'from-purple-500 to-pink-500'
    },
    {
      name: 'Total Students',
      value: '0',
      change: '+0%',
      changeType: 'positive',
      icon: UserCheck,
      color: 'from-green-500 to-emerald-500'
    },
    {
      name: 'Attendance Rate',
      value: '0%',
      change: '+0%',
      changeType: 'positive',
      icon: CheckCircle,
      color: 'from-orange-500 to-red-500'
    }
  ])

  const [recentActivities, setRecentActivities] = useState<Array<{
    id: string
    action: string
    details: any
    created_at: string
    user_name: string
  }>>([])

  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      setLoading(true)
      
      // Fetch dashboard statistics
      const { data: statsData, error: statsError } = await supabase
        .rpc('get_dashboard_stats')

      if (statsError) throw statsError

      if (statsData && statsData.length > 0) {
        const statsResult = statsData[0]
        setStats([
          {
            name: 'Total Classes',
            value: statsResult.total_classes.toString(),
            change: '+0%', // TODO: Calculate change from previous period
            changeType: 'positive',
            icon: GraduationCap,
            color: 'from-blue-500 to-cyan-500'
          },
          {
            name: 'Active Teachers',
            value: statsResult.active_teachers.toString(),
            change: '+0%', // TODO: Calculate change from previous period
            changeType: 'positive',
            icon: Users,
            color: 'from-purple-500 to-pink-500'
          },
          {
            name: 'Total Students',
            value: statsResult.total_students.toString(),
            change: '+0%', // TODO: Calculate change from previous period
            changeType: 'positive',
            icon: UserCheck,
            color: 'from-green-500 to-emerald-500'
          },
          {
            name: 'Attendance Rate',
            value: `${statsResult.attendance_rate}%`,
            change: '+0%', // TODO: Calculate change from previous period
            changeType: 'positive',
            icon: CheckCircle,
            color: 'from-orange-500 to-red-500'
          }
        ])
      }

      // Fetch recent activities
      const { data: activitiesData, error: activitiesError } = await supabase
        .rpc('get_recent_activities', { limit_count: 4 })

      if (activitiesError) throw activitiesError

      if (activitiesData) {
        setRecentActivities(activitiesData)
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const getActivityIcon = (action: string) => {
    if (action.includes('student') || action.includes('enroll')) return UserCheck
    if (action.includes('attendance')) return Clock
    if (action.includes('teacher') || action.includes('assign')) return Users
    if (action.includes('report')) return BarChart3
    return Activity
  }

  const getActivityType = (action: string) => {
    if (action.includes('student') || action.includes('enroll')) return 'enrollment'
    if (action.includes('attendance')) return 'attendance'
    if (action.includes('teacher') || action.includes('assign')) return 'assignment'
    if (action.includes('report')) return 'report'
    return 'other'
  }

  const formatTimeAgo = (dateString: string) => {
    const now = new Date()
    const date = new Date(dateString)
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60))
    
    if (diffInMinutes < 1) return 'Just now'
    if (diffInMinutes < 60) return `${diffInMinutes} minute${diffInMinutes > 1 ? 's' : ''} ago`
    
    const diffInHours = Math.floor(diffInMinutes / 60)
    if (diffInHours < 24) return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`
    
    const diffInDays = Math.floor(diffInHours / 24)
    return `${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`
  }

  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-8 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Welcome back, Admin!</h1>
            <p className="text-blue-100 text-lg">Here's what's happening with your school today.</p>
          </div>
          <div className="hidden md:block">
            <div className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center">
              <Activity className="w-12 h-12 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => (
          <div key={stat.name} className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20 hover:scale-105 transition-all duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-200 text-sm font-medium">{stat.name}</p>
                {loading ? (
                  <div className="flex items-center mt-2">
                    <div className="animate-pulse bg-white/20 rounded h-8 w-16"></div>
                  </div>
                ) : (
                  <p className="text-3xl font-bold text-white mt-2">{stat.value}</p>
                )}
                <div className="flex items-center mt-2">
                  <TrendingUp className="w-4 h-4 text-green-400 mr-1" />
                  <span className="text-green-400 text-sm font-medium">{stat.change}</span>
                  <span className="text-purple-300 text-sm ml-1">from last month</span>
                </div>
              </div>
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-r ${stat.color} flex items-center justify-center`}>
                <stat.icon className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Recent Activity */}
      <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-white">Recent Activity</h2>
          <button className="text-purple-300 hover:text-white transition-colors text-sm font-medium">
            View all
          </button>
        </div>
        <div className="space-y-4">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-2 border-purple-400 border-t-transparent"></div>
            </div>
          ) : recentActivities.length === 0 ? (
            <div className="text-center py-8">
              <Activity className="w-12 h-12 text-purple-300 mx-auto mb-4" />
              <p className="text-purple-200">No recent activities</p>
            </div>
          ) : (
            recentActivities.map((activity) => {
              const activityType = getActivityType(activity.action)
              const ActivityIcon = getActivityIcon(activity.action)
              return (
                <div key={activity.id} className="flex items-center space-x-4 p-4 bg-white/5 rounded-lg hover:bg-white/10 transition-colors">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    activityType === 'enrollment' ? 'bg-green-500/20' :
                    activityType === 'attendance' ? 'bg-blue-500/20' :
                    activityType === 'assignment' ? 'bg-purple-500/20' :
                    'bg-orange-500/20'
                  }`}>
                    <ActivityIcon className={`w-5 h-5 ${
                      activityType === 'enrollment' ? 'text-green-400' :
                      activityType === 'attendance' ? 'text-blue-400' :
                      activityType === 'assignment' ? 'text-purple-400' :
                      'text-orange-400'
                    }`} />
                  </div>
                  <div className="flex-1">
                    <p className="text-white font-medium">{activity.action}</p>
                    <p className="text-purple-200 text-sm">by {activity.user_name}</p>
                  </div>
                  <div className="text-purple-300 text-sm">{formatTimeAgo(activity.created_at)}</div>
                </div>
              )
            })
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-r from-blue-500/20 to-cyan-500/20 backdrop-blur-lg rounded-xl p-6 border border-blue-400/30 hover:scale-105 transition-all duration-300">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-white font-semibold">Manage Classes</h3>
              <p className="text-blue-200 text-sm">Add or edit class information</p>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 backdrop-blur-lg rounded-xl p-6 border border-purple-400/30 hover:scale-105 transition-all duration-300">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-purple-500 rounded-xl flex items-center justify-center">
              <Users className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-white font-semibold">Manage Teachers</h3>
              <p className="text-purple-200 text-sm">Add or edit teacher profiles</p>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-green-500/20 to-emerald-500/20 backdrop-blur-lg rounded-xl p-6 border border-green-400/30 hover:scale-105 transition-all duration-300">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-green-500 rounded-xl flex items-center justify-center">
              <UserCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-white font-semibold">Manage Students</h3>
              <p className="text-green-200 text-sm">Add or edit student records</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

const AdminDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState('overview')

  const sidebarItems = [
    {
      name: 'Overview',
      href: '/admin/overview',
      icon: Activity,
      key: 'overview',
      gradient: 'from-indigo-500 to-purple-500'
    },
    // Classes removed - hidden from sidebar
    // {
    //   name: 'Classes',
    //   href: '/admin/classes',
    //   icon: GraduationCap,
    //   key: 'classes',
    //   gradient: 'from-blue-500 to-cyan-500'
    // },
    {
      name: 'Teachers',
      href: '/admin/teachers',
      icon: Users,
      key: 'teachers',
      gradient: 'from-purple-500 to-pink-500'
    },
    {
      name: 'Students',
      href: '/admin/students',
      icon: UserCheck,
      key: 'students',
      gradient: 'from-green-500 to-emerald-500'
    },
    {
      name: 'Reports',
      href: '/admin/reports',
      icon: BarChart3,
      key: 'reports',
      gradient: 'from-orange-500 to-red-500'
    },
  ]

  const renderContent = () => {
    switch (activeTab) {
      case 'overview':
        return <DashboardOverview />
      // Classes case removed - no longer accessible
      // case 'classes':
      //   return <ClassesManagement />
      case 'teachers':
        return <TeachersManagement />
      case 'students':
        return <StudentsManagement />
      case 'reports':
        return <Reports />
      default:
        return <DashboardOverview />
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <DashboardLayout 
        sidebarItems={sidebarItems} 
        title="Admin Dashboard"
        onTabChange={setActiveTab}
        activeTab={activeTab}
      >
        {renderContent()}
      </DashboardLayout>
    </div>
  )
}

export default AdminDashboard
