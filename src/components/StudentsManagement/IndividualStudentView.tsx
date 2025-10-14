import React, { useState, useEffect } from 'react'
import { 
  User, 
  GraduationCap, 
  Calendar, 
  ArrowLeft, 
  Download, 
  Clock, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  TrendingUp,
  BarChart3,
  RefreshCw
} from 'lucide-react'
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

interface AttendanceRecord {
  id: string
  date: string
  status: 'present' | 'absent' | 'late'
  marked_by: string
  marked_by_name: string
  created_at: string
}

interface AttendanceSummary {
  total_days: number
  present_days: number
  absent_days: number
  late_days: number
  attendance_percentage: number
}

interface IndividualStudentViewProps {
  student: Student
  onBack: () => void
}

const IndividualStudentView: React.FC<IndividualStudentViewProps> = ({
  student,
  onBack
}) => {
  const [attendanceSummary, setAttendanceSummary] = useState<AttendanceSummary | null>(null)
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [dateRange, setDateRange] = useState({
    start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 30 days ago
    end: new Date().toISOString().split('T')[0] // today
  })

  useEffect(() => {
    fetchStudentData()
  }, [student.id, dateRange])

  // Add real-time subscription for attendance changes
  useEffect(() => {
    const channel = supabase
      .channel('attendance_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'attendance',
          filter: `student_id=eq.${student.id}`
        },
        (payload) => {
          console.log('Attendance change detected:', payload)
          // Refresh data when attendance changes
          fetchStudentData()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [student.id])

  const fetchStudentData = async () => {
    try {
      setLoading(true)
      
      // Fetch attendance summary
      const { data: summaryData, error: summaryError } = await supabase
        .rpc('get_student_attendance_summary', {
          student_uuid: student.id,
          start_date: dateRange.start,
          end_date: dateRange.end
        })

      if (summaryError) throw summaryError
      setAttendanceSummary(summaryData?.[0] || null)

      // Fetch attendance records
      const { data: recordsData, error: recordsError } = await supabase
        .rpc('get_student_attendance_records', {
          student_uuid: student.id,
          start_date: dateRange.start,
          end_date: dateRange.end,
          limit_count: 100
        })

      if (recordsError) throw recordsError
      setAttendanceRecords(recordsData || [])
    } catch (error) {
      console.error('Error fetching student data:', error)
    } finally {
      setLoading(false)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'present':
        return <CheckCircle className="w-5 h-5 text-green-400" />
      case 'absent':
        return <XCircle className="w-5 h-5 text-red-400" />
      case 'late':
        return <AlertCircle className="w-5 h-5 text-yellow-400" />
      default:
        return <Clock className="w-5 h-5 text-gray-400" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'present':
        return 'bg-green-500/20 text-green-300 border-green-400/30'
      case 'absent':
        return 'bg-red-500/20 text-red-300 border-red-400/30'
      case 'late':
        return 'bg-yellow-500/20 text-yellow-300 border-yellow-400/30'
      default:
        return 'bg-gray-500/20 text-gray-300 border-gray-400/30'
    }
  }

  const handleExportReport = () => {
    // TODO: Implement PDF/Excel export
    console.log('Export report for student:', student.id)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-2 border-purple-400 border-t-transparent"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex items-center text-purple-300 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back to Students
        </button>
        <div className="flex gap-3">
          <button
            onClick={fetchStudentData}
            disabled={loading}
            className="flex items-center px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-lg hover:from-blue-700 hover:to-cyan-700 disabled:opacity-50 transition-all duration-200"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh Data
          </button>
          <button
            onClick={handleExportReport}
            className="flex items-center px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg hover:from-purple-700 hover:to-pink-700 transition-all duration-200"
          >
            <Download className="w-4 h-4 mr-2" />
            Export Report
          </button>
        </div>
      </div>

      {/* Student Profile */}
      <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
        <div className="flex items-start space-x-6">
          <div className="flex-shrink-0 h-20 w-20">
            <div className="h-20 w-20 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center">
              <User className="h-10 w-10 text-white" />
            </div>
          </div>
          <div className="flex-1">
            <h1 
              className="text-3xl font-bold text-white mb-2"
              dir="auto"
              style={{ textAlign: 'start' }}
            >
              {student.full_name}
            </h1>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-purple-200">
              <div className="flex items-center">
                <GraduationCap className="w-5 h-5 mr-2" />
                <span>{student.class_name} - {student.class_section}</span>
              </div>
              <div className="flex items-center">
                <Calendar className="w-5 h-5 mr-2" />
                <span>ID: {student.student_id}</span>
              </div>
              <div className="flex items-center">
                <Clock className="w-5 h-5 mr-2" />
                <span>Joined: {new Date(student.created_at).toLocaleDateString()}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Date Range Filter */}
      <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
        <h2 className="text-xl font-semibold text-white mb-4">Date Range Filter</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-white mb-2">Start Date</label>
            <input
              type="date"
              value={dateRange.start}
              onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
              className="w-full px-3 py-2 bg-white/20 border border-white/30 rounded-lg text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-white mb-2">End Date</label>
            <input
              type="date"
              value={dateRange.end}
              onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
              className="w-full px-3 py-2 bg-white/20 border border-white/30 rounded-lg text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
          </div>
          <div className="flex items-end">
            <button
              onClick={fetchStudentData}
              className="w-full px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg hover:from-purple-700 hover:to-pink-700 transition-all duration-200"
            >
              Update Data
            </button>
          </div>
        </div>
      </div>

      {/* Attendance Summary */}
      {attendanceSummary && (
        <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
          <h2 className="text-xl font-semibold text-white mb-4">Attendance Summary</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-white mb-2">{attendanceSummary.attendance_percentage}%</div>
              <div className="text-purple-200">Overall Attendance</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-green-400 mb-2">{attendanceSummary.present_days}</div>
              <div className="text-purple-200">Present Days</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-red-400 mb-2">{attendanceSummary.absent_days}</div>
              <div className="text-purple-200">Absent Days</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-yellow-400 mb-2">{attendanceSummary.late_days}</div>
              <div className="text-purple-200">Late Days</div>
            </div>
          </div>
        </div>
      )}

      {/* Attendance Records */}
      <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
        <h2 className="text-xl font-semibold text-white mb-4">Attendance Records</h2>
        {attendanceRecords.length === 0 ? (
          <div className="text-center py-8">
            <BarChart3 className="w-12 h-12 text-purple-300 mx-auto mb-4" />
            <p className="text-purple-200">No attendance records found for the selected date range</p>
          </div>
        ) : (
          <div className="space-y-3">
            {attendanceRecords.map((record) => (
              <div
                key={record.id}
                className={`flex items-center justify-between p-4 rounded-lg border ${getStatusColor(record.status)}`}
              >
                <div className="flex items-center space-x-4">
                  {getStatusIcon(record.status)}
                  <div>
                    <div className="font-medium text-white">
                      {new Date(record.date).toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </div>
                    <div className="text-sm opacity-75">
                      Marked by: {record.marked_by_name}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-semibold capitalize">{record.status}</div>
                  <div className="text-sm opacity-75">
                    {new Date(record.created_at).toLocaleTimeString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default IndividualStudentView
