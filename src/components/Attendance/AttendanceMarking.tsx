import React, { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { Database } from '../../types/database.types'
import { useAuth } from '../../contexts/AuthContext'
import { CheckSquare, X, Clock, Users, Calendar, Save, RefreshCw } from 'lucide-react'

type Student = Database['public']['Tables']['students']['Row']
type Class = Database['public']['Tables']['classes']['Row']
type Attendance = Database['public']['Tables']['attendance']['Row']

interface StudentWithAttendance extends Student {
  class: Class
  attendance?: Attendance
}

interface AttendanceMarkingProps {
  classId?: string
}

export default function AttendanceMarking({ classId }: AttendanceMarkingProps) {
  const { profile } = useAuth()
  const [classes, setClasses] = useState<Class[]>([])
  const [selectedClass, setSelectedClass] = useState<string>(classId || '')
  const [students, setStudents] = useState<StudentWithAttendance[]>([])
  const [attendanceData, setAttendanceData] = useState<Record<string, string>>({})
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [notification, setNotification] = useState<{
    type: 'success' | 'error'
    message: string
  } | null>(null)

  useEffect(() => {
    fetchTeacherClasses()
  }, [profile])

  useEffect(() => {
    if (selectedClass) {
      fetchStudentsForClass()
    }
  }, [selectedClass])

  useEffect(() => {
    if (selectedClass && selectedDate) {
      fetchExistingAttendance()
    }
  }, [selectedClass, selectedDate])

  const fetchTeacherClasses = async () => {
    if (!profile || profile.role !== 'teacher') return

    try {
      setLoading(true)
      
      // Get teacher ID from teachers table
      const { data: teacherData, error: teacherError } = await supabase
        .from('teachers')
        .select('id')
        .eq('user_id', profile.id)
        .single()

      if (teacherError) throw teacherError

      // Get assigned classes
      const { data: classData, error: classError } = await supabase
        .from('teacher_classes')
        .select(`
          class_id,
          classes (*)
        `)
        .eq('teacher_id', teacherData.id)

      if (classError) throw classError

      const teacherClasses = classData?.map(tc => tc.classes).filter(Boolean) as Class[] || []
      setClasses(teacherClasses)

      // Auto-select first class if only one
      if (teacherClasses.length === 1) {
        setSelectedClass(teacherClasses[0].id)
      }
    } catch (error) {
      console.error('Error fetching teacher classes:', error)
      showNotification('error', 'Failed to fetch your classes')
    } finally {
      setLoading(false)
    }
  }

  const fetchStudentsForClass = async () => {
    if (!selectedClass) return

    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('students')
        .select(`
          *,
          class:classes!students_class_id_fkey (*)
        `)
        .eq('class_id', selectedClass)
        .order('full_name')

      if (error) throw error
      setStudents(data || [])
    } catch (error) {
      console.error('Error fetching students:', error)
      showNotification('error', 'Failed to fetch students')
    } finally {
      setLoading(false)
    }
  }

  const fetchExistingAttendance = async () => {
    if (!selectedClass || !selectedDate) return

    try {
      const { data, error } = await supabase
        .from('attendance')
        .select('*')
        .eq('class_id', selectedClass)
        .eq('date', selectedDate)

      if (error) throw error

      // Create attendance data object
      const attendanceMap: Record<string, string> = {}
      data?.forEach(att => {
        attendanceMap[att.student_id] = att.status
      })

      setAttendanceData(attendanceMap)
    } catch (error) {
      console.error('Error fetching existing attendance:', error)
    }
  }

  const handleAttendanceChange = (studentId: string, status: string) => {
    setAttendanceData(prev => ({
      ...prev,
      [studentId]: status
    }))
  }

  const handleSaveAttendance = async () => {
    if (!selectedClass || !selectedDate || !profile) return

    try {
      setSaving(true)
      console.log('Saving attendance with:', {
        selectedClass,
        selectedDate,
        profileId: profile.id,
        attendanceData
      })

      // Delete existing attendance for this date and class
      const { error: deleteError } = await supabase
        .from('attendance')
        .delete()
        .eq('class_id', selectedClass)
        .eq('date', selectedDate)

      if (deleteError) {
        console.error('Error deleting existing attendance:', deleteError)
        throw deleteError
      }

      // Insert new attendance records
      const attendanceRecords = Object.entries(attendanceData).map(([studentId, status]) => ({
        student_id: studentId,
        class_id: selectedClass,
        date: selectedDate,
        status,
        marked_by: profile.id
      }))

      console.log('Attendance records to insert:', attendanceRecords)

      if (attendanceRecords.length > 0) {
        const { data, error } = await supabase
          .from('attendance')
          .insert(attendanceRecords)
          .select()

        if (error) {
          console.error('Error inserting attendance records:', error)
          throw error
        }

        console.log('Successfully inserted attendance records:', data)
      }

      showNotification('success', 'Attendance saved successfully!')
    } catch (error) {
      console.error('Error saving attendance:', error)
      showNotification('error', `Failed to save attendance: ${error.message}`)
    } finally {
      setSaving(false)
    }
  }

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message })
    setTimeout(() => setNotification(null), 5000)
  }

  const getAttendanceStats = () => {
    const total = students.length
    const present = Object.values(attendanceData).filter(status => status === 'present').length
    const absent = Object.values(attendanceData).filter(status => status === 'absent').length
    const late = Object.values(attendanceData).filter(status => status === 'late').length
    const unmarked = total - (present + absent + late)

    return { total, present, absent, late, unmarked }
  }

  const stats = getAttendanceStats()

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Notification */}
      {notification && (
        <div className={`fixed top-4 right-4 z-50 max-w-sm w-full bg-white rounded-lg shadow-lg border-l-4 ${
          notification.type === 'success' ? 'border-green-400' : 'border-red-400'
        }`}>
          <div className="p-4">
            <div className="flex items-start">
              <div className="flex-shrink-0">
                {notification.type === 'success' ? (
                  <div className="w-5 h-5 text-green-400">✓</div>
                ) : (
                  <div className="w-5 h-5 text-red-400">✗</div>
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
          <h2 className="text-2xl font-bold text-gray-900">Mark Attendance</h2>
          <p className="text-gray-600">Mark daily attendance for your classes</p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={fetchExistingAttendance}
            className="inline-flex items-center px-3 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </button>
          <button
            onClick={handleSaveAttendance}
            disabled={saving || students.length === 0}
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {saving ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
            ) : (
              <Save className="w-4 h-4 mr-2" />
            )}
            Save Attendance
          </button>
        </div>
      </div>

      {/* Class and Date Selection */}
      <div className="bg-white p-4 rounded-lg shadow-sm border">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Class
            </label>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Choose a class...</option>
              {classes.map(classItem => (
                <option key={classItem.id} value={classItem.id}>
                  {classItem.name} - {classItem.section}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Date
            </label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Attendance Stats */}
      {selectedClass && students.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-white p-4 rounded-lg shadow-sm border text-center">
            <div className="text-2xl font-bold text-gray-900">{stats.total}</div>
            <div className="text-sm text-gray-600">Total Students</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm border text-center">
            <div className="text-2xl font-bold text-green-600">{stats.present}</div>
            <div className="text-sm text-gray-600">Present</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm border text-center">
            <div className="text-2xl font-bold text-red-600">{stats.absent}</div>
            <div className="text-sm text-gray-600">Absent</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm border text-center">
            <div className="text-2xl font-bold text-yellow-600">{stats.late}</div>
            <div className="text-sm text-gray-600">Late</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm border text-center">
            <div className="text-2xl font-bold text-gray-600">{stats.unmarked}</div>
            <div className="text-sm text-gray-600">Unmarked</div>
          </div>
        </div>
      )}

      {/* Students List */}
      {selectedClass && students.length > 0 && (
        <div className="bg-white shadow-sm rounded-lg border overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">
              Students ({students.length})
            </h3>
          </div>
          <div className="divide-y divide-gray-200">
            {students.map((student) => (
              <div key={student.id} className="px-6 py-4 flex items-center justify-between">
                <div className="flex items-center">
                  <div className="flex-shrink-0 h-10 w-10">
                    <div className="h-10 w-10 rounded-full bg-green-500 flex items-center justify-center">
                      <Users className="h-6 w-6 text-white" />
                    </div>
                  </div>
                  <div className="ml-4">
                    <div className="text-sm font-medium text-gray-900">
                      {student.full_name}
                    </div>
                    <div className="text-sm text-gray-500">
                      ID: {student.student_id}
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleAttendanceChange(student.id, 'present')}
                    className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                      attendanceData[student.id] === 'present'
                        ? 'bg-green-100 text-green-800 border-2 border-green-300'
                        : 'bg-gray-100 text-gray-700 hover:bg-green-50'
                    }`}
                  >
                    <CheckSquare className="w-4 h-4 inline mr-1" />
                    Present
                  </button>
                  <button
                    onClick={() => handleAttendanceChange(student.id, 'late')}
                    className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                      attendanceData[student.id] === 'late'
                        ? 'bg-yellow-100 text-yellow-800 border-2 border-yellow-300'
                        : 'bg-gray-100 text-gray-700 hover:bg-yellow-50'
                    }`}
                  >
                    <Clock className="w-4 h-4 inline mr-1" />
                    Late
                  </button>
                  <button
                    onClick={() => handleAttendanceChange(student.id, 'absent')}
                    className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                      attendanceData[student.id] === 'absent'
                        ? 'bg-red-100 text-red-800 border-2 border-red-300'
                        : 'bg-gray-100 text-gray-700 hover:bg-red-50'
                    }`}
                  >
                    <X className="w-4 h-4 inline mr-1" />
                    Absent
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {selectedClass && students.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">
            <Users className="w-16 h-16 mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No students in this class</h3>
          <p className="text-gray-600">This class doesn't have any students enrolled yet.</p>
        </div>
      )}

      {!selectedClass && (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">
            <CheckSquare className="w-16 h-16 mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Select a class to mark attendance</h3>
          <p className="text-gray-600">Choose a class from the dropdown above to start marking attendance.</p>
        </div>
      )}
    </div>
  )
}














