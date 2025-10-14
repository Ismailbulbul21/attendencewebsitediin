import React, { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { Database } from '../../types/database.types'
import TeacherForm from './TeacherForm'
import { Plus, Search, Edit, Trash2, User, Mail, GraduationCap, Calendar, Users } from 'lucide-react'

type Teacher = Database['public']['Tables']['teachers']['Row']
type User = Database['public']['Tables']['users']['Row']
type Class = Database['public']['Tables']['classes']['Row']

interface TeacherWithDetails extends Teacher {
  user: User
  classes: Class[]
  class_count: number
}

interface TeachersManagementProps {
  onEditTeacher?: (teacher: TeacherWithDetails) => void
  onDeleteTeacher?: (teacherId: string) => void
  onCreateTeacher?: () => void
}

export default function TeachersManagement({ onEditTeacher, onDeleteTeacher, onCreateTeacher }: TeachersManagementProps) {
  const [teachers, setTeachers] = useState<TeacherWithDetails[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [showTeacherForm, setShowTeacherForm] = useState(false)
  const [editingTeacher, setEditingTeacher] = useState<TeacherWithDetails | null>(null)
  const [notification, setNotification] = useState<{
    type: 'success' | 'error'
    message: string
  } | null>(null)

  useEffect(() => {
    fetchTeachers()
  }, [])

  const fetchTeachers = async () => {
    try {
      setLoading(true)
      
      // Fetch teachers with user details and class assignments
      const { data: teachersData, error: teachersError } = await supabase
        .from('teachers')
        .select(`
          *,
          user:users!teachers_user_id_fkey (*)
        `)
        .order('created_at', { ascending: false })

      if (teachersError) throw teachersError

      // Fetch class assignments for each teacher
      const teachersWithClasses = await Promise.all(
        teachersData.map(async (teacher) => {
          const { data: classData, error: classError } = await supabase
            .from('teacher_classes')
            .select(`
              class_id,
              classes (*)
            `)
            .eq('teacher_id', teacher.id)

          if (classError) throw classError

          const classes = classData?.map(tc => tc.classes).filter(Boolean) as Class[] || []

          return {
            ...teacher,
            user: teacher.user,
            classes,
            class_count: classes.length
          }
        })
      )

      setTeachers(teachersWithClasses)
    } catch (error) {
      console.error('Error fetching teachers:', error)
      showNotification('error', 'Failed to fetch teachers')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteTeacher = async (teacherId: string, teacherName: string) => {
    if (!window.confirm(`Are you sure you want to delete teacher "${teacherName}"? This action cannot be undone.`)) {
      return
    }

    try {
      // First delete teacher class assignments
      await supabase
        .from('teacher_classes')
        .delete()
        .eq('teacher_id', teacherId)

      // Delete teacher record
      await supabase
        .from('teachers')
        .delete()
        .eq('id', teacherId)

      showNotification('success', 'Teacher deleted successfully!')
      fetchTeachers()
    } catch (error) {
      console.error('Error deleting teacher:', error)
      showNotification('error', 'Failed to delete teacher. Please try again.')
    }
  }

  const handleCreateTeacher = () => {
    setEditingTeacher(null)
    setShowTeacherForm(true)
    if (onCreateTeacher) onCreateTeacher()
  }

  const handleEditTeacher = (teacher: TeacherWithDetails) => {
    setEditingTeacher(teacher)
    setShowTeacherForm(true)
    if (onEditTeacher) onEditTeacher(teacher)
  }

  const handleSaveTeacher = () => {
    setShowTeacherForm(false)
    setEditingTeacher(null)
    fetchTeachers()
    showNotification('success', editingTeacher ? 'Teacher updated successfully!' : 'Teacher created successfully!')
  }

  const handleCancelTeacherForm = () => {
    setShowTeacherForm(false)
    setEditingTeacher(null)
  }

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message })
    setTimeout(() => setNotification(null), 5000)
  }

  const filteredTeachers = teachers.filter(teacher => {
    const searchLower = searchTerm.toLowerCase()
    const matchesSearch = teacher.full_name.toLowerCase().includes(searchLower) ||
                         teacher.full_name.includes(searchTerm) || // Support Arabic text
                         teacher.user.email.toLowerCase().includes(searchLower) ||
                         teacher.classes.some(c => c.name.toLowerCase().includes(searchLower))
    return matchesSearch
  })

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6 p-6">
      {/* Notification */}
      {notification && (
        <div className={`fixed top-4 right-4 z-50 max-w-sm w-full bg-white/95 backdrop-blur-sm rounded-xl shadow-2xl border-l-4 ${
          notification.type === 'success' ? 'border-green-400' : 'border-red-400'
        }`}>
          <div className="p-4">
            <div className="flex items-start">
              <div className="flex-shrink-0">
                {notification.type === 'success' ? (
                  <div className="w-5 h-5 text-green-500">✓</div>
                ) : (
                  <div className="w-5 h-5 text-red-500">✗</div>
                )}
              </div>
              <div className="ml-3">
                <p className={`text-sm font-medium ${
                  notification.type === 'success' ? 'text-green-800' : 'text-red-800'
                }`}>
                  {notification.message}
                </p>
              </div>
              <div className="ml-auto pl-3">
                <button
                  onClick={() => setNotification(null)}
                  className={`inline-flex rounded-md p-1.5 ${
                    notification.type === 'success' 
                      ? 'text-green-500 hover:bg-green-100' 
                      : 'text-red-500 hover:bg-red-100'
                  }`}
                >
                  <span className="sr-only">Dismiss</span>
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white">Teachers Management</h2>
          <p className="text-purple-200">Manage teachers and their class assignments</p>
        </div>
        <button
          onClick={handleCreateTeacher}
          className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl hover:from-purple-700 hover:to-pink-700 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105"
        >
          <Plus className="w-5 h-5 mr-2" />
          Create New Teacher
        </button>
      </div>

      {/* Search */}
      <div className="bg-white/10 backdrop-blur-lg p-6 rounded-xl shadow-lg border border-white/20">
        <div className="max-w-md">
          <label className="block text-sm font-semibold text-white mb-2">
            Search Teachers
          </label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-purple-300 w-5 h-5" />
            <input
              type="text"
              placeholder="Search by name, email, or class... (ابحث بالاسم أو البريد الإلكتروني...)"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-white/20 border border-white/30 rounded-xl text-white placeholder-purple-200 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
              dir="auto"
              style={{ textAlign: 'start' }}
            />
          </div>
        </div>
      </div>

      {/* Teachers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredTeachers.map((teacher) => (
          <div key={teacher.id} className="bg-white/10 backdrop-blur-lg rounded-lg shadow-lg border border-white/20 hover:shadow-xl hover:scale-105 transition-all duration-300">
            <div className="p-4">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center">
                  <div className="flex-shrink-0 h-8 w-8">
                    <div className="h-8 w-8 rounded-full bg-green-500 flex items-center justify-center">
                      <User className="h-4 w-4 text-white" />
                    </div>
                  </div>
                  <div className="ml-3 min-w-0 flex-1">
                    <h3 
                      className="text-sm font-semibold text-white truncate"
                      dir="auto"
                      style={{ textAlign: 'start' }}
                    >
                      {teacher.full_name}
                    </h3>
                    <p className="text-xs text-purple-200">Teacher</p>
                  </div>
                </div>
                <div className="flex space-x-1">
                  <button
                    onClick={() => handleEditTeacher(teacher)}
                    className="p-1.5 text-purple-300 hover:text-white hover:bg-purple-500/20 rounded transition-all duration-200"
                    title="Edit Teacher"
                  >
                    <Edit className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => handleDeleteTeacher(teacher.id, teacher.full_name)}
                    className="p-1.5 text-purple-300 hover:text-red-400 hover:bg-red-500/20 rounded transition-all duration-200"
                    title="Delete Teacher"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center text-xs text-purple-200">
                  <Mail className="w-3 h-3 mr-2" />
                  <span className="truncate">{teacher.user.email}</span>
                </div>
                <div className="flex items-center text-xs text-purple-200">
                  <GraduationCap className="w-3 h-3 mr-2" />
                  <span>{teacher.class_count} assigned classes</span>
                </div>
                <div className="flex items-center text-xs text-purple-200">
                  <Calendar className="w-3 h-3 mr-2" />
                  <span>{new Date(teacher.created_at || '').toLocaleDateString()}</span>
                </div>
              </div>

              {/* Assigned Classes */}
              {teacher.classes.length > 0 && (
                <div className="mt-3 pt-3 border-t border-white/20">
                  <h4 className="text-xs font-medium text-white mb-2">Assigned Classes:</h4>
                  <div className="flex flex-wrap gap-1">
                    {teacher.classes.map((classItem) => (
                      <span
                        key={classItem.id}
                        className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gradient-to-r from-purple-500/20 to-pink-500/20 text-white border border-purple-400/30"
                      >
                        {classItem.name} {classItem.section}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-3 pt-3 border-t border-white/20">
                <div className="flex items-center justify-between text-xs text-purple-300">
                  <span>ID: {teacher.id.slice(0, 8)}...</span>
                  <span className="px-2 py-1 bg-green-500/20 text-green-300 rounded-full border border-green-400/30 text-xs">
                    Active
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredTeachers.length === 0 && (
        <div className="text-center py-12">
          <div className="text-purple-300 mb-4">
            <GraduationCap className="w-16 h-16 mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-white mb-2">No teachers found</h3>
          <p className="text-purple-200 mb-4">
            {searchTerm 
              ? 'Try adjusting your search criteria'
              : 'Get started by creating your first teacher'
            }
          </p>
          {!searchTerm && (
            <button
              onClick={handleCreateTeacher}
              className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl hover:from-purple-700 hover:to-pink-700 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105"
            >
              <Plus className="w-5 h-5 mr-2" />
              Create First Teacher
            </button>
          )}
        </div>
      )}

      {/* Teacher Form Modal */}
      <TeacherForm
        teacherData={editingTeacher}
        onSave={handleSaveTeacher}
        onCancel={handleCancelTeacherForm}
        isOpen={showTeacherForm}
      />
    </div>
  )
}



