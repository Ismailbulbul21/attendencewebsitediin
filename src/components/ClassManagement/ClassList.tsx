import React, { useState, useEffect, forwardRef, useImperativeHandle } from 'react'
import { supabase } from '../../lib/supabase'
import { Database } from '../../types/database.types'
import { Plus, Search, Edit, Trash2, Users, Calendar } from 'lucide-react'

type Class = Database['public']['Tables']['classes']['Row']
type TeacherClass = Database['public']['Tables']['teacher_classes']['Row']

interface ClassWithTeacher extends Class {
  teacher_name?: string
  student_count?: number
}

interface ClassListProps {
  onEditClass: (classData: Class) => void
  onDeleteClass: (classId: string) => void
  onCreateClass: () => void
}

export interface ClassListRef {
  refreshClasses: () => void
}

const ClassList = forwardRef<ClassListRef, ClassListProps>(({ onEditClass, onDeleteClass, onCreateClass }, ref) => {
  const [classes, setClasses] = useState<ClassWithTeacher[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterSection, setFilterSection] = useState('')

  useEffect(() => {
    fetchClasses()
  }, [])

  // Expose refreshClasses function to parent component
  useImperativeHandle(ref, () => ({
    refreshClasses: fetchClasses
  }))

  const fetchClasses = async () => {
    try {
      setLoading(true)
      
      // Fetch classes with teacher information
      const { data: classesData, error: classesError } = await supabase
        .from('classes')
        .select(`
          *,
          teacher_classes (
            teacher_id,
            users!teacher_classes_teacher_id_fkey (
              full_name
            )
          )
        `)
        .order('name', { ascending: true })

      if (classesError) throw classesError

      // Fetch student counts for each class
      const classesWithCounts = await Promise.all(
        classesData.map(async (classItem) => {
          const { count: studentCount } = await supabase
            .from('student_classes')
            .select('*', { count: 'exact', head: true })
            .eq('class_id', classItem.id)

          const teacherName = classItem.teacher_classes?.[0]?.users?.full_name || 'Unassigned'

          return {
            ...classItem,
            teacher_name: teacherName,
            student_count: studentCount || 0
          }
        })
      )

      setClasses(classesWithCounts)
    } catch (error) {
      console.error('Error fetching classes:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredClasses = classes.filter(classItem => {
    const matchesSearch = classItem.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         classItem.section.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         classItem.teacher_name?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesSection = !filterSection || classItem.section === filterSection
    return matchesSearch && matchesSection
  })

  const uniqueSections = [...new Set(classes.map(c => c.section))]

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Class Management</h2>
          <p className="text-gray-600">Manage classes, sections, and teacher assignments</p>
        </div>
        <button
          onClick={onCreateClass}
          className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-5 h-5 mr-2" />
          Create New Class
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow-sm border">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Search Classes
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search by name, section, or teacher..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Filter by Section
            </label>
            <select
              value={filterSection}
              onChange={(e) => setFilterSection(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">All Sections</option>
              {uniqueSections.map(section => (
                <option key={section} value={section}>{section}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Classes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredClasses.map((classItem) => (
          <div key={classItem.id} className="bg-white rounded-lg shadow-sm border hover:shadow-md transition-shadow">
            <div className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{classItem.name}</h3>
                  <p className="text-sm text-gray-600">Section: {classItem.section}</p>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => onEditClass(classItem)}
                    className="p-2 text-gray-400 hover:text-blue-600 transition-colors"
                    title="Edit Class"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onDeleteClass(classItem.id)}
                    className="p-2 text-gray-400 hover:text-red-600 transition-colors"
                    title="Delete Class"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center text-sm text-gray-600">
                  <Users className="w-4 h-4 mr-2" />
                  <span>{classItem.student_count} students</span>
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <Calendar className="w-4 h-4 mr-2" />
                  <span>Teacher: {classItem.teacher_name}</span>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t">
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>Created: {new Date(classItem.created_at || '').toLocaleDateString()}</span>
                  <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full">
                    Active
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredClasses.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">
            <Users className="w-16 h-16 mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No classes found</h3>
          <p className="text-gray-600 mb-4">
            {searchTerm || filterSection 
              ? 'Try adjusting your search or filter criteria'
              : 'Get started by creating your first class'
            }
          </p>
          {!searchTerm && !filterSection && (
            <button
              onClick={onCreateClass}
              className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-5 h-5 mr-2" />
              Create First Class
            </button>
          )}
        </div>
      )}
    </div>
  )
})

ClassList.displayName = 'ClassList'

export default ClassList


