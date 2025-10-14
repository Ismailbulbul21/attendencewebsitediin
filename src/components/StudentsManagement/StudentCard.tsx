import React, { useState, useEffect } from 'react'
import { User, GraduationCap, Calendar, Eye, Edit, Trash2, TrendingUp, Clock } from 'lucide-react'
import { supabase } from '../../lib/supabase'

interface Student {
  id: string
  student_id: string
  full_name: string
  class_id: string
  class_name: string
  class_section: string
  created_at: string
}

interface AttendanceSummary {
  total_days: number
  present_days: number
  absent_days: number
  late_days: number
  attendance_percentage: number
}

interface StudentCardProps {
  student: Student
  onViewDetails: (student: Student) => void
  onEdit: (student: Student) => void
  onDelete: (studentId: string) => void
  isDeleting?: boolean
}

const StudentCard: React.FC<StudentCardProps> = ({
  student,
  onViewDetails,
  onEdit,
  onDelete,
  isDeleting = false
}) => {
  const [attendanceSummary, setAttendanceSummary] = useState<AttendanceSummary | null>(null)
  const [loadingSummary, setLoadingSummary] = useState(true)

  useEffect(() => {
    fetchAttendanceSummary()
  }, [student.id])

  const fetchAttendanceSummary = async () => {
    try {
      setLoadingSummary(true)
      const { data, error } = await supabase
        .rpc('get_student_attendance_summary', {
          student_uuid: student.id,
          start_date: null, // Last 30 days
          end_date: null
        })

      if (error) throw error
      setAttendanceSummary(data?.[0] || null)
    } catch (error) {
      console.error('Error fetching attendance summary:', error)
    } finally {
      setLoadingSummary(false)
    }
  }

  const getAttendanceColor = (percentage: number) => {
    if (percentage >= 90) return 'text-green-400'
    if (percentage >= 80) return 'text-yellow-400'
    return 'text-red-400'
  }

  const getAttendanceBgColor = (percentage: number) => {
    if (percentage >= 90) return 'bg-green-500/20 border-green-400/30'
    if (percentage >= 80) return 'bg-yellow-500/20 border-yellow-400/30'
    return 'bg-red-500/20 border-red-400/30'
  }

  return (
    <div className="bg-white/10 backdrop-blur-lg rounded-lg p-4 border border-white/20 hover:shadow-xl hover:scale-105 transition-all duration-300">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center space-x-3">
          <div className="flex-shrink-0 h-8 w-8">
            <div className="h-8 w-8 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center">
              <User className="h-4 w-4 text-white" />
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <h3 
              className="text-sm font-semibold text-white truncate"
              dir="auto"
              style={{ textAlign: 'start' }}
            >
              {student.full_name}
            </h3>
            <p className="text-purple-200 text-xs">ID: {student.student_id}</p>
            <div className="flex items-center text-purple-300 text-xs mt-1">
              <GraduationCap className="w-3 h-3 mr-1" />
              <span className="truncate">{student.class_name} - {student.class_section}</span>
            </div>
          </div>
        </div>

        <div className="flex space-x-1">
          <button
            onClick={() => onViewDetails(student)}
            className="p-1.5 text-purple-300 hover:text-white hover:bg-purple-500/20 rounded transition-all duration-200"
            title="View Details"
          >
            <Eye className="w-3 h-3" />
          </button>
          <button
            onClick={() => onEdit(student)}
            className="p-1.5 text-purple-300 hover:text-white hover:bg-purple-500/20 rounded transition-all duration-200"
            title="Edit Student"
          >
            <Edit className="w-3 h-3" />
          </button>
          <button
            onClick={() => onDelete(student.id)}
            disabled={isDeleting}
            className={`p-1.5 rounded transition-all duration-200 ${
              isDeleting
                ? 'text-gray-400 cursor-not-allowed'
                : 'text-purple-300 hover:text-red-400 hover:bg-red-500/20'
            }`}
            title={isDeleting ? 'Deleting...' : 'Delete Student'}
          >
            {isDeleting ? (
              <div className="animate-spin rounded-full h-3 w-3 border-2 border-gray-400 border-t-transparent"></div>
            ) : (
              <Trash2 className="w-3 h-3" />
            )}
          </button>
        </div>
      </div>

      {/* Attendance Summary */}
      <div className="mb-3">
        {loadingSummary ? (
          <div className="flex items-center justify-center py-2">
            <div className="animate-spin rounded-full h-4 w-4 border-2 border-purple-400 border-t-transparent"></div>
          </div>
        ) : attendanceSummary ? (
          <div className={`p-3 rounded-lg border ${getAttendanceBgColor(attendanceSummary.attendance_percentage)}`}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-white">Attendance (30d)</span>
              <span className={`text-sm font-bold ${getAttendanceColor(attendanceSummary.attendance_percentage)}`}>
                {attendanceSummary.attendance_percentage}%
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="text-center">
                <div className="text-green-400 font-semibold">{attendanceSummary.present_days}</div>
                <div className="text-purple-200">Present</div>
              </div>
              <div className="text-center">
                <div className="text-red-400 font-semibold">{attendanceSummary.absent_days}</div>
                <div className="text-purple-200">Absent</div>
              </div>
              <div className="text-center">
                <div className="text-yellow-400 font-semibold">{attendanceSummary.late_days}</div>
                <div className="text-purple-200">Late</div>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-3 rounded-lg bg-gray-500/20 border border-gray-400/30">
            <p className="text-gray-300 text-xs text-center">No attendance records</p>
          </div>
        )}
      </div>

      {/* Student Info */}
      <div className="flex items-center justify-between text-xs text-purple-200">
        <div className="flex items-center">
          <Calendar className="w-3 h-3 mr-1" />
          <span>{new Date(student.created_at).toLocaleDateString()}</span>
        </div>
        <div className="flex items-center">
          <TrendingUp className="w-3 h-3 mr-1" />
          <span>Active</span>
        </div>
      </div>
    </div>
  )
}

export default StudentCard
