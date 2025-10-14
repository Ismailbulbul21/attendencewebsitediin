import React, { useState, useEffect } from 'react'
import DashboardLayout from '../components/DashboardLayout'
import AttendanceMarking from '../components/Attendance/AttendanceMarking'
import MyClasses from '../components/TeacherDashboard/MyClasses'
import { supabase } from '../lib/supabase'
import { 
  GraduationCap, 
  CheckSquare,
  BarChart3,
  Users,
  UserCheck,
  Clock,
  TrendingUp,
  Activity,
  BookOpen,
  Calendar
} from 'lucide-react'

const Attendance = () => <AttendanceMarking />

// Teacher Dashboard Overview Component
const TeacherDashboardOverview = () => {
  const [stats, setStats] = useState([
    {
      name: 'My Classes',
      value: '0',
      change: '+0',
      changeType: 'positive',
      icon: GraduationCap,
      color: 'from-blue-500 to-cyan-500'
    },
    {
      name: 'Total Students',
      value: '0',
      change: '+0',
      changeType: 'positive',
      icon: Users,
      color: 'from-purple-500 to-pink-500'
    },
    {
      name: 'Today\'s Attendance',
      value: '0%',
      change: '+0%',
      changeType: 'positive',
      icon: CheckSquare,
      color: 'from-green-500 to-emerald-500'
    },
    {
      name: 'Total Records',
      value: '0',
      change: '+0',
      changeType: 'positive',
      icon: BarChart3,
      color: 'from-orange-500 to-red-500'
    }
  ])

  const [recentActivities, setRecentActivities] = useState<Array<{
    id: string
    action: string
    details: any
    created_at: string
    class_name: string
  }>>([])

  const [loading, setLoading] = useState(true)
  const [currentUser, setCurrentUser] = useState<any>(null)

  useEffect(() => {
    fetchCurrentUser()
  }, [])

  useEffect(() => {
    if (currentUser) {
      fetchTeacherDashboardData()
    }
  }, [currentUser])

  const fetchCurrentUser = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        setCurrentUser(user)
      }
    } catch (error) {
      console.error('Error fetching current user:', error)
    }
  }

  const fetchTeacherDashboardData = async () => {
    if (!currentUser) return

    try {
      setLoading(true)
      
      // Fetch teacher dashboard statistics
      const { data: statsData, error: statsError } = await supabase
        .rpc('get_teacher_dashboard_stats', { teacher_user_id: currentUser.id })

      if (statsError) throw statsError

      if (statsData && statsData.length > 0) {
        const statsResult = statsData[0]
        setStats([
          {
            name: 'My Classes',
            value: statsResult.assigned_classes.toString(),
            change: '+0', // TODO: Calculate change from previous period
            changeType: 'positive',
            icon: GraduationCap,
            color: 'from-blue-500 to-cyan-500'
          },
          {
            name: 'Total Students',
            value: statsResult.total_students.toString(),
            change: '+0', // TODO: Calculate change from previous period
            changeType: 'positive',
            icon: Users,
            color: 'from-purple-500 to-pink-500'
          },
          {
            name: 'Today\'s Attendance',
            value: `${statsResult.today_attendance_rate}%`,
            change: '+0%', // TODO: Calculate change from previous period
            changeType: 'positive',
            icon: CheckSquare,
            color: 'from-green-500 to-emerald-500'
          },
          {
            name: 'Total Records',
            value: statsResult.total_attendance_records.toString(),
            change: '+0', // TODO: Calculate change from previous period
            changeType: 'positive',
            icon: BarChart3,
            color: 'from-orange-500 to-red-500'
          }
        ])
      }

      // Fetch teacher's recent activities
      const { data: activitiesData, error: activitiesError } = await supabase
        .rpc('get_teacher_recent_activities', { 
          teacher_user_id: currentUser.id, 
          limit_count: 4 
        })

      if (activitiesError) throw activitiesError

      if (activitiesData) {
        setRecentActivities(activitiesData)
      }
    } catch (error) {
      console.error('Error fetching teacher dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const getActivityIcon = (action: string) => {
    if (action.includes('attendance')) return CheckSquare
    if (action.includes('class')) return GraduationCap
    if (action.includes('student')) return Users
    if (action.includes('login')) return Activity
    return Clock
  }

  const getActivityType = (action: string) => {
    if (action.includes('attendance')) return 'attendance'
    if (action.includes('class')) return 'class'
    if (action.includes('student')) return 'student'
    if (action.includes('login')) return 'login'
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
      <div className="bg-gradient-to-r from-emerald-600 to-teal-600 rounded-2xl p-8 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Welcome back, Teacher!</h1>
            <p className="text-emerald-100 text-lg">Here's your teaching overview for today.</p>
          </div>
          <div className="hidden md:block">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center">
              <BookOpen className="w-10 h-10 text-white" />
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
                <p className="text-emerald-200 text-sm font-medium">{stat.name}</p>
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
                  <span className="text-emerald-300 text-sm ml-1">this week</span>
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
          <button className="text-emerald-300 hover:text-white transition-colors text-sm font-medium">
            View all
          </button>
        </div>
        <div className="space-y-4">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-2 border-emerald-400 border-t-transparent"></div>
            </div>
          ) : recentActivities.length === 0 ? (
            <div className="text-center py-8">
              <Activity className="w-12 h-12 text-emerald-300 mx-auto mb-4" />
              <p className="text-emerald-200">No recent activities</p>
            </div>
          ) : (
            recentActivities.map((activity) => {
              const activityType = getActivityType(activity.action)
              const ActivityIcon = getActivityIcon(activity.action)
              return (
                <div key={activity.id} className="flex items-center space-x-4 p-4 bg-white/5 rounded-lg hover:bg-white/10 transition-colors">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    activityType === 'attendance' ? 'bg-green-500/20' :
                    activityType === 'class' ? 'bg-blue-500/20' :
                    activityType === 'student' ? 'bg-purple-500/20' :
                    'bg-orange-500/20'
                  }`}>
                    <ActivityIcon className={`w-5 h-5 ${
                      activityType === 'attendance' ? 'text-green-400' :
                      activityType === 'class' ? 'text-blue-400' :
                      activityType === 'student' ? 'text-purple-400' :
                      'text-orange-400'
                    }`} />
                  </div>
                  <div className="flex-1">
                    <p className="text-white font-medium">{activity.action}</p>
                    <p className="text-emerald-200 text-sm">{activity.class_name || 'System Activity'}</p>
                  </div>
                  <div className="text-emerald-300 text-sm">{formatTimeAgo(activity.created_at)}</div>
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
            <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center">
              <GraduationCap className="w-6 h-6 text-blue-400" />
            </div>
            <div>
              <h3 className="text-white font-semibold">My Classes</h3>
              <p className="text-blue-200 text-sm">View assigned classes</p>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-green-500/20 to-emerald-500/20 backdrop-blur-lg rounded-xl p-6 border border-green-400/30 hover:scale-105 transition-all duration-300">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center">
              <CheckSquare className="w-6 h-6 text-green-400" />
            </div>
            <div>
              <h3 className="text-white font-semibold">Mark Attendance</h3>
              <p className="text-green-200 text-sm">Record student attendance</p>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 backdrop-blur-lg rounded-xl p-6 border border-purple-400/30 hover:scale-105 transition-all duration-300">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center">
              <BarChart3 className="w-6 h-6 text-purple-400" />
            </div>
            <div>
              <h3 className="text-white font-semibold">View Reports</h3>
              <p className="text-purple-200 text-sm">Check attendance reports</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

const TeacherDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState('overview')

  const sidebarItems = [
    {
      name: 'Overview',
      href: '/teacher/overview',
      icon: BarChart3,
      key: 'overview',
      gradient: 'from-emerald-500 to-teal-500'
    },
    {
      name: 'My Classes',
      href: '/teacher/classes',
      icon: GraduationCap,
      key: 'classes',
      gradient: 'from-blue-500 to-cyan-500'
    },
    {
      name: 'Attendance',
      href: '/teacher/attendance',
      icon: CheckSquare,
      key: 'attendance',
      gradient: 'from-green-500 to-emerald-500'
    },
  ]

  const renderContent = () => {
    switch (activeTab) {
      case 'overview':
        return <TeacherDashboardOverview />
      case 'classes':
        return <MyClasses />
      case 'attendance':
        return <Attendance />
      default:
        return <TeacherDashboardOverview />
    }
  }

  return (
    <div className="bg-gradient-to-br from-emerald-900 via-teal-900 to-emerald-900 min-h-screen">
      <DashboardLayout 
        sidebarItems={sidebarItems} 
        title="Teacher Dashboard"
        onTabChange={setActiveTab}
        activeTab={activeTab}
      >
        {renderContent()}
      </DashboardLayout>
    </div>
  )
}

export default TeacherDashboard
