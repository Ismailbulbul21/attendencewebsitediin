import React, { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { Database } from '../../types/database.types'
import { X, User, Mail, Phone, GraduationCap, Hash } from 'lucide-react'

type Student = Database['public']['Tables']['students']['Row']
type Class = Database['public']['Tables']['classes']['Row']

interface StudentFormProps {
  studentData?: Student | null
  onSave: () => void
  onCancel: () => void
  isOpen: boolean
}

export default function StudentForm({ studentData, onSave, onCancel, isOpen }: StudentFormProps) {
  const [formData, setFormData] = useState({
    fullName: '',
    studentId: '',
    classId: ''
  })
  const [generatedStudentId, setGeneratedStudentId] = useState('')
  const [classes, setClasses] = useState<Class[]>([])
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (isOpen) {
      fetchClasses()
      if (studentData) {
        setFormData({
          fullName: studentData.full_name || '',
          studentId: studentData.student_id || '',
          classId: studentData.class_id || ''
        })
        setGeneratedStudentId(studentData.student_id || '')
      } else {
        // Generate new student ID for new students
        const newStudentId = generateStudentId()
        setFormData({
          fullName: '',
          studentId: newStudentId,
          classId: ''
        })
        setGeneratedStudentId(newStudentId)
      }
      setErrors({})
    }
  }, [isOpen, studentData])

  const generateStudentId = () => {
    // Generate student ID in format: STU + 6 random digits
    const randomDigits = Math.floor(100000 + Math.random() * 900000)
    return `STU${randomDigits}`
  }

  const fetchClasses = async () => {
    try {
      const { data, error } = await supabase
        .from('classes')
        .select('*')
        .order('name', { ascending: true })

      if (error) throw error
      setClasses(data || [])
    } catch (error) {
      console.error('Error fetching classes:', error)
    }
  }

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Full name is required'
    }

    if (!formData.classId) {
      newErrors.classId = 'Class is required'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) return

    setLoading(true)
    try {
      if (studentData) {
        // Update existing student
        const { error } = await supabase
          .from('students')
          .update({
            full_name: formData.fullName.trim(),
            student_id: formData.studentId.trim(),
            class_id: formData.classId,
            updated_at: new Date().toISOString()
          })
          .eq('id', studentData.id)

        if (error) throw error
      } else {
        // Create new student
        const { error } = await supabase
          .from('students')
          .insert({
            full_name: formData.fullName.trim(),
            student_id: formData.studentId.trim(),
            class_id: formData.classId
          })

        if (error) throw error
      }

      onSave()
    } catch (error: any) {
      console.error('Error saving student:', error)
      alert(`Error saving student: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }))
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-semibold text-gray-900">
            {studentData ? 'Edit Student' : 'Add New Student'}
          </h3>
          <button
            onClick={onCancel}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                    errors.fullName ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Enter full name (أدخل الاسم الكامل)"
                  dir="auto"
                  style={{ textAlign: 'start' }}
                />
              </div>
              {errors.fullName && <p className="text-red-500 text-sm mt-1">{errors.fullName}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Student ID (Auto-generated)
              </label>
              <div className="relative">
                <Hash className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  value={generatedStudentId}
                  readOnly
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 cursor-not-allowed"
                  placeholder="Auto-generated student ID"
                />
              </div>
              <p className="text-sm text-gray-500 mt-1">Student ID is automatically generated</p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Class *
            </label>
            <div className="relative">
              <GraduationCap className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <select
                value={formData.classId}
                onChange={(e) => handleInputChange('classId', e.target.value)}
                className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                  errors.classId ? 'border-red-500' : 'border-gray-300'
                }`}
              >
                <option value="">Select a class</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} - {cls.section}
                  </option>
                ))}
              </select>
            </div>
            {errors.classId && <p className="text-red-500 text-sm mt-1">{errors.classId}</p>}
          </div>

          {/* Form Actions */}
          <div className="flex justify-end space-x-3 pt-6 border-t">
            <button
              type="button"
              onClick={onCancel}
              className="px-6 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
            >
              {loading && (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              )}
              {studentData ? 'Update Student' : 'Create Student'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
