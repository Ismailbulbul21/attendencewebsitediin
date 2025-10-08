import React, { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { Database } from '../../types/database.types'
import { X, Save, User } from 'lucide-react'

type Class = Database['public']['Tables']['classes']['Row']
type User = Database['public']['Tables']['users']['Row']

interface ClassFormProps {
  classData?: Class | null
  onSave: (classData: Partial<Class>) => void
  onCancel: () => void
  isOpen: boolean
}

export default function ClassForm({ classData, onSave, onCancel, isOpen }: ClassFormProps) {
  const [formData, setFormData] = useState({
    name: '',
    section: ''
  })
  const [teachers, setTeachers] = useState<User[]>([])
  const [selectedTeacher, setSelectedTeacher] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [classNames, setClassNames] = useState<string[]>([])
  const [sections, setSections] = useState<string[]>([])

  useEffect(() => {
    if (isOpen) {
      fetchTeachers()
      fetchClassNames()
      fetchSections()
      if (classData) {
        setFormData({
          name: classData.name,
          section: classData.section
        })
        // Fetch current teacher assignment
        fetchCurrentTeacher(classData.id)
      } else {
        setFormData({ name: '', section: '' })
        setSelectedTeacher('')
      }
      setErrors({})
    }
  }, [isOpen, classData])

  const fetchTeachers = async () => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('id, full_name, email')
        .eq('role', 'teacher')
        .order('full_name')

      if (error) throw error
      setTeachers(data || [])
    } catch (error) {
      console.error('Error fetching teachers:', error)
    }
  }

  const fetchClassNames = async () => {
    try {
      const { data, error } = await supabase
        .from('classes')
        .select('name')
        .order('name')

      if (error) throw error
      
      // Get unique class names and sort them
      const uniqueNames = [...new Set(data?.map(item => item.name) || [])]
      setClassNames(uniqueNames)
    } catch (error) {
      console.error('Error fetching class names:', error)
    }
  }

  const fetchSections = async () => {
    try {
      const { data, error } = await supabase
        .from('classes')
        .select('section')
        .order('section')

      if (error) throw error
      
      // Get unique sections and sort them
      const uniqueSections = [...new Set(data?.map(item => item.section) || [])]
      setSections(uniqueSections)
    } catch (error) {
      console.error('Error fetching sections:', error)
    }
  }

  const fetchCurrentTeacher = async (classId: string) => {
    try {
      const { data, error } = await supabase
        .from('teacher_classes')
        .select('teacher_id')
        .eq('class_id', classId)
        .single()

      if (error && error.code !== 'PGRST116') throw error
      setSelectedTeacher(data?.teacher_id || '')
    } catch (error) {
      console.error('Error fetching current teacher:', error)
    }
  }

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!formData.name.trim()) {
      newErrors.name = 'Class name is required'
    } else if (formData.name.trim().length < 2) {
      newErrors.name = 'Class name must be at least 2 characters'
    }

    if (!formData.section.trim()) {
      newErrors.section = 'Section is required'
    } else if (formData.section.trim().length < 1) {
      newErrors.section = 'Section must be at least 1 character'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) return

    setLoading(true)
    try {
      const classDataToSave = {
        name: formData.name.trim(),
        section: formData.section.trim()
      }

      let classId: string

      if (classData) {
        // Update existing class
        const { data, error } = await supabase
          .from('classes')
          .update(classDataToSave)
          .eq('id', classData.id)
          .select()
          .single()

        if (error) throw error
        classId = data.id
      } else {
        // Create new class
        const { data, error } = await supabase
          .from('classes')
          .insert(classDataToSave)
          .select()
          .single()

        if (error) throw error
        classId = data.id
      }

      // Handle teacher assignment
      if (selectedTeacher) {
        // Remove existing teacher assignment
        await supabase
          .from('teacher_classes')
          .delete()
          .eq('class_id', classId)

        // Add new teacher assignment
        await supabase
          .from('teacher_classes')
          .insert({
            class_id: classId,
            teacher_id: selectedTeacher
          })
      }

      onSave(classDataToSave)
    } catch (error: any) {
      console.error('Error saving class:', error)
      
      // Handle specific error cases
      if (error?.code === '23505' || error?.message?.includes('duplicate key')) {
        setErrors({ submit: 'A class with this name and section already exists. Please choose different values.' })
      } else if (error?.code === 'PGRST301' || error?.message?.includes('row-level security')) {
        setErrors({ submit: 'You do not have permission to create classes. Please contact your administrator.' })
      } else {
        setErrors({ submit: 'Failed to save class. Please try again.' })
      }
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
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b">
          <h3 className="text-lg font-semibold text-gray-900">
            {classData ? 'Edit Class' : 'Create New Class'}
          </h3>
          <button
            onClick={onCancel}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Class Name *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => handleInputChange('name', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                errors.name ? 'border-red-300' : 'border-gray-300'
              }`}
              placeholder="Enter class name (e.g., Fasalka 1aad)"
              list="class-names"
            />
            <datalist id="class-names">
              {classNames.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
            {errors.name && (
              <p className="mt-1 text-sm text-red-600">{errors.name}</p>
            )}
            <p className="mt-1 text-sm text-gray-500">
              Enter a new class name or select from suggestions
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Section *
            </label>
            <input
              type="text"
              value={formData.section}
              onChange={(e) => handleInputChange('section', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                errors.section ? 'border-red-300' : 'border-gray-300'
              }`}
              placeholder="Enter section (e.g., A, B, C)"
              list="sections"
            />
            <datalist id="sections">
              {sections.map((section) => (
                <option key={section} value={section} />
              ))}
            </datalist>
            {errors.section && (
              <p className="mt-1 text-sm text-red-600">{errors.section}</p>
            )}
            <p className="mt-1 text-sm text-gray-500">
              Enter a new section or select from suggestions
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Assign Teacher
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <select
                value={selectedTeacher}
                onChange={(e) => setSelectedTeacher(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Select a teacher (optional)</option>
                {teachers.map(teacher => (
                  <option key={teacher.id} value={teacher.id}>
                    {teacher.full_name} ({teacher.email})
                  </option>
                ))}
              </select>
            </div>
            <p className="mt-1 text-sm text-gray-500">
              You can assign a teacher later if needed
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
                  {classData ? 'Update Class' : 'Create Class'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}


