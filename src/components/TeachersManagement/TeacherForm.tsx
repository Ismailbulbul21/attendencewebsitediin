import React, { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { Database } from '../../types/database.types'
import { X, Save, User, Mail, GraduationCap } from 'lucide-react'

type Teacher = Database['public']['Tables']['teachers']['Row']
type User = Database['public']['Tables']['users']['Row']
type Class = Database['public']['Tables']['classes']['Row']

interface TeacherWithDetails extends Teacher {
  user: User
  classes: Class[]
}

interface TeacherFormProps {
  teacherData?: TeacherWithDetails | null
  onSave: () => void
  onCancel: () => void
  isOpen: boolean
}

export default function TeacherForm({ teacherData, onSave, onCancel, isOpen }: TeacherFormProps) {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    classes: [] as string[]
  })
  const [availableClasses, setAvailableClasses] = useState<Class[]>([])
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (isOpen) {
      fetchClasses()
      if (teacherData) {
        // Populate form with existing teacher data for editing
        setFormData({
          fullName: teacherData.full_name,
          email: teacherData.user.email,
          password: '', // Don't show password for editing
          classes: teacherData.classes.map(c => c.id)
        })
      } else {
        setFormData({
          fullName: '',
          email: '',
          password: '',
          classes: []
        })
      }
      setErrors({})
    }
  }, [isOpen, teacherData])

  const fetchClasses = async () => {
    try {
      const { data, error } = await supabase
        .from('classes')
        .select('*')
        .order('name', { ascending: true })

      if (error) throw error
      setAvailableClasses(data || [])
    } catch (error) {
      console.error('Error fetching classes:', error)
    }
  }

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Full name is required'
    } else if (formData.fullName.trim().length < 2) {
      newErrors.fullName = 'Full name must be at least 2 characters'
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address'
    }

    if (!teacherData && !formData.password.trim()) {
      newErrors.password = 'Password is required for new teachers'
    } else if (!teacherData && formData.password.trim().length < 6) {
      newErrors.password = 'Password must be at least 6 characters'
    }

    // For editing, check if email is being changed to an existing one
    if (teacherData && formData.email !== teacherData.user.email) {
      // We'll validate this in the backend, but we can add client-side validation if needed
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) return

    setLoading(true)
    try {
      if (teacherData) {
        // Update existing teacher
        // Update user profile
        const { error: userError } = await supabase
          .from('users')
          .update({
            full_name: formData.fullName,
            email: formData.email
          })
          .eq('id', teacherData.user_id)

        if (userError) throw userError

        // Update teacher profile
        const { error: teacherError } = await supabase
          .from('teachers')
          .update({
            full_name: formData.fullName
          })
          .eq('id', teacherData.id)

        if (teacherError) throw teacherError

        // Update class assignments
        // First, remove all existing assignments
        const { error: deleteError } = await supabase
          .from('teacher_classes')
          .delete()
          .eq('teacher_id', teacherData.id)

        if (deleteError) throw deleteError

        // Then, add new assignments if any are selected
        if (formData.classes.length > 0) {
          const teacherClassAssignments = formData.classes.map(classId => ({
            teacher_id: teacherData.id,
            class_id: classId
          }))

          const { error: assignmentError } = await supabase
            .from('teacher_classes')
            .insert(teacherClassAssignments)

          if (assignmentError) throw assignmentError
        }
      } else {
        // Create new teacher
        // First create the user account
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email: formData.email,
          password: formData.password
        })
        
        if (authError) throw authError
        if (!authData.user) throw new Error('No user returned from signup')

        // Create user profile
        const { error: userError } = await supabase
          .from('users')
          .insert({
            id: authData.user.id,
            email: formData.email,
            full_name: formData.fullName,
            role: 'teacher'
          })

        if (userError) throw userError

        // Create teacher profile
        const { data: teacherData, error: teacherError } = await supabase
          .from('teachers')
          .insert({
            user_id: authData.user.id,
            full_name: formData.fullName
          })
          .select()
          .single()

        if (teacherError) throw teacherError

        // Assign classes if any are selected
        if (formData.classes.length > 0) {
          const teacherClassAssignments = formData.classes.map(classId => ({
            teacher_id: teacherData.id,
            class_id: classId
          }))

          const { error: assignmentError } = await supabase
            .from('teacher_classes')
            .insert(teacherClassAssignments)

          if (assignmentError) throw assignmentError
        }
      }

      onSave()
    } catch (error: any) {
      console.error('Error saving teacher:', error)
      setErrors({ submit: error.message || 'Failed to save teacher. Please try again.' })
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (field: string, value: string | string[]) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }))
    }
  }

  const handleClassToggle = (classId: string) => {
    setFormData(prev => ({
      ...prev,
      classes: prev.classes.includes(classId)
        ? prev.classes.filter(id => id !== classId)
        : [...prev.classes, classId]
    }))
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b">
          <h3 className="text-lg font-semibold text-gray-900">
            {teacherData ? 'Edit Teacher' : 'Create New Teacher'}
          </h3>
          <button
            onClick={onCancel}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Full Name *
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => handleInputChange('fullName', e.target.value)}
                  className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    errors.fullName ? 'border-red-300' : 'border-gray-300'
                  }`}
                  placeholder="Enter full name"
                />
              </div>
              {errors.fullName && (
                <p className="mt-1 text-sm text-red-600">{errors.fullName}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email Address *
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    errors.email ? 'border-red-300' : 'border-gray-300'
                  }`}
                  placeholder="Enter email address"
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-sm text-red-600">{errors.email}</p>
              )}
            </div>
          </div>

          {!teacherData ? (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Password *
              </label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => handleInputChange('password', e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  errors.password ? 'border-red-300' : 'border-gray-300'
                }`}
                placeholder="Enter password (min 6 characters)"
              />
              {errors.password && (
                <p className="mt-1 text-sm text-red-600">{errors.password}</p>
              )}
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <div className="px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-500">
                Password cannot be changed here. Contact administrator if needed.
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Assign Classes (Optional)
            </label>
            <div className="border border-gray-300 rounded-lg p-4 max-h-40 overflow-y-auto">
              {availableClasses.length === 0 ? (
                <p className="text-gray-500 text-sm">No classes available</p>
              ) : (
                <div className="space-y-2">
                  {availableClasses.map((classItem) => (
                    <label key={classItem.id} className="flex items-center">
                      <input
                        type="checkbox"
                        checked={formData.classes.includes(classItem.id)}
                        onChange={() => handleClassToggle(classItem.id)}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                      <span className="ml-2 text-sm text-gray-700">
                        {classItem.name} - {classItem.section}
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>
            <p className="mt-1 text-sm text-gray-500">
              Select classes to assign to this teacher
            </p>
          </div>

          {errors.submit && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{errors.submit}</p>
            </div>
          )}

          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  {teacherData ? 'Update Teacher' : 'Create Teacher'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
