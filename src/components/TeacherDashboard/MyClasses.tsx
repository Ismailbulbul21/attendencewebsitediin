import React, { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import { Database } from '../../types/database.types'
import { GraduationCap, Users, Calendar, BookOpen } from 'lucide-react'

type Class = Database['public']['Tables']['classes']['Row']
type Student = Database['public']['Tables']['students']['Row']

interface ClassWithDetails extends Class {
  student_count: number
  students: Student[]
}

export default function MyClasses() {
  const { user } = useAuth()
  const [classes, setClasses] = useState<ClassWithDetails[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (user) {
      fetchMyClasses()
    }
  }, [user])

  const fetchMyClasses = async () => {
    try {
      setLoading(true)
      setError(null)

      // First, get the teacher record
      const { data: teacherData, error: teacherError } = await supabase
        .from('teachers')
        .select('id')
        .eq('user_id', user?.id)
        .single()

      if (teacherError) throw teacherError
      if (!teacherData) {
        setError('Teacher profile not found')
        return
      }

      // Get assigned classes for this teacher
      const { data: classAssignments, error: classError } = await supabase
        .from('teacher_classes')
        .select(`
          class_id,
          classes (*)
        `)
        .eq('teacher_id', teacherData.id)

      if (classError) throw classError

      // Get student count for each class
      const classesWithDetails = await Promise.all(
        (classAssignments || []).map(async (assignment) => {
          const { data: students, error: studentsError } = await supabase
            .from('students')
            .select('*')
            .eq('class_id', assignment.class_id)

          if (studentsError) throw studentsError

          return {
            ...assignment.classes,
            student_count: students?.length || 0,
            students: students || []
          } as ClassWithDetails
        })
      )

      setClasses(classesWithDetails)
    } catch (error) {
      console.error('Error fetching classes:', error)
      setError('Failed to load your classes')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-white shadow rounded-lg p-6">
        <div className="text-center">
          <div className="text-red-500 mb-4">
            <GraduationCap className="w-16 h-16 mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Classes</h3>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={fetchMyClasses}
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">My Classes</h2>
        <p className="text-gray-600">View and manage your assigned classes</p>
      </div>

      {/* Classes Grid */}
      {classes.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {classes.map((classItem) => (
            <div key={classItem.id} className="bg-white rounded-lg shadow-sm border hover:shadow-md transition-shadow">
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center">
                    <div className="flex-shrink-0 h-12 w-12">
                      <div className="h-12 w-12 rounded-full bg-blue-500 flex items-center justify-center">
                        <GraduationCap className="h-6 w-6 text-white" />
                      </div>
                    </div>
                    <div className="ml-4">
                      <h3 className="text-lg font-semibold text-gray-900">{classItem.name}</h3>
                      <p className="text-sm text-gray-600">Section {classItem.section}</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center text-sm text-gray-600">
                    <Users className="w-4 h-4 mr-2" />
                    <span>{classItem.student_count} students enrolled</span>
                  </div>
                  <div className="flex items-center text-sm text-gray-600">
                    <Calendar className="w-4 h-4 mr-2" />
                    <span>Created: {new Date(classItem.created_at || '').toLocaleDateString()}</span>
                  </div>
                </div>

                {/* Students List */}
                {classItem.students.length > 0 && (
                  <div className="mt-4 pt-4 border-t">
                    <h4 className="text-sm font-medium text-gray-900 mb-2">Students:</h4>
                    <div className="space-y-1 max-h-32 overflow-y-auto">
                      {classItem.students.map((student) => (
                        <div
                          key={student.id}
                          className="flex items-center justify-between text-sm"
                        >
                          <span className="text-gray-700">{student.full_name}</span>
                          <span className="text-gray-500 text-xs">ID: {student.student_id}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-4 pt-4 border-t">
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>Class ID: {classItem.id.slice(0, 8)}...</span>
                    <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full">
                      Active
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">
            <BookOpen className="w-16 h-16 mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Classes Assigned</h3>
          <p className="text-gray-600 mb-4">
            You haven't been assigned to any classes yet. Contact your administrator to get assigned to classes.
          </p>
        </div>
      )}
    </div>
  )
}












