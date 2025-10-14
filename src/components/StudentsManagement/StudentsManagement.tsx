import React, { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { Database } from '../../types/database.types'
import StudentForm from './StudentForm'
import BulkImportModal from './BulkImportModal'
import StudentSearchBar from './StudentSearchBar'
import StudentCard from './StudentCard'
import IndividualStudentView from './IndividualStudentView'
import { Plus, Search, Edit, Trash2, User, Mail, Calendar, GraduationCap, Upload, Grid, List } from 'lucide-react'

type Student = Database['public']['Tables']['students']['Row']
type Class = Database['public']['Tables']['classes']['Row']

interface StudentsManagementProps {
  onEditStudent?: (student: Student) => void
  onDeleteStudent?: (studentId: string) => void
  onCreateStudent?: () => void
}

export default function StudentsManagement({ onEditStudent, onDeleteStudent, onCreateStudent }: StudentsManagementProps) {
  const [students, setStudents] = useState<Student[]>([])
  const [classes, setClasses] = useState<Class[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterClass, setFilterClass] = useState('')
  const [showStudentForm, setShowStudentForm] = useState(false)
  const [showBulkImport, setShowBulkImport] = useState(false)
  const [editingStudent, setEditingStudent] = useState<Student | null>(null)
  const [notification, setNotification] = useState<{
    type: 'success' | 'error'
    message: string
  } | null>(null)
  const [deletingStudentId, setDeletingStudentId] = useState<string | null>(null)
  const [searchResults, setSearchResults] = useState<Student[]>([])
  const [isSearchMode, setIsSearchMode] = useState(false)
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')

  useEffect(() => {
    fetchStudents()
    fetchClasses()
  }, [])

  const fetchStudents = async () => {
    try {
      console.log('Fetching students from database...')
      const { data, error } = await supabase
        .from('students')
        .select(`
          *,
          classes (
            name,
            section
          )
        `)
        .order('created_at', { ascending: false })

      console.log('Students fetch result:', { data, error })

      if (error) throw error
      setStudents(data || [])
      console.log('Students updated in state:', data?.length || 0, 'students')
    } catch (error) {
      console.error('Error fetching students:', error)
      showNotification('error', 'Failed to fetch students')
    } finally {
      setLoading(false)
    }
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

  const handleCreateStudent = () => {
    setEditingStudent(null)
    setShowStudentForm(true)
    if (onCreateStudent) onCreateStudent()
  }

  const handleEditStudent = (student: Student) => {
    setEditingStudent(student)
    setShowStudentForm(true)
    if (onEditStudent) onEditStudent(student)
  }

  const handleDeleteStudent = async (studentId: string) => {
    if (!window.confirm('Are you sure you want to delete this student? This action cannot be undone.')) return

    setDeletingStudentId(studentId)
    
    try {
      console.log('Attempting to delete student:', studentId)
      
      // First try the database function approach
      const { data: functionResult, error: functionError } = await supabase
        .rpc('delete_student_safely', { student_uuid: studentId })

      console.log('Function delete result:', { data: functionResult, error: functionError })

      if (functionError) {
        console.log('Function approach failed, trying direct deletion...')
        
        // Fallback to direct deletion if function fails
        // First delete attendance records
        const { error: attendanceError } = await supabase
          .from('attendance')
          .delete()
          .eq('student_id', studentId)

        if (attendanceError) {
          console.warn('Could not delete attendance records:', attendanceError)
        }

        // Then delete the student
        const { error: studentError } = await supabase
          .from('students')
          .delete()
          .eq('id', studentId)

        if (studentError) {
          console.error('Direct deletion error:', studentError)
          throw studentError
        }
      } else if (!functionResult) {
        throw new Error('Student not found or could not be deleted')
      }

      console.log('Student deleted successfully, refreshing list...')
      
      // Refresh the student list from database
      await fetchStudents()
      showNotification('success', 'Student deleted successfully!')
      
      if (onDeleteStudent) onDeleteStudent(studentId)
    } catch (error) {
      console.error('Error deleting student:', error)
      showNotification('error', `Failed to delete student: ${error.message}`)
    } finally {
      setDeletingStudentId(null)
    }
  }

  const handleSaveStudent = () => {
    setShowStudentForm(false)
    setEditingStudent(null)
    fetchStudents()
    showNotification('success', editingStudent ? 'Student updated successfully!' : 'Student created successfully!')
  }

  const handleCancelStudentForm = () => {
    setShowStudentForm(false)
    setEditingStudent(null)
  }

  const handleBulkImport = () => {
    setShowBulkImport(true)
  }

  const handleBulkImportSuccess = (count: number) => {
    setShowBulkImport(false)
    fetchStudents() // Refresh the student list
    showNotification('success', `Successfully imported ${count} students!`)
  }

  const handleSearchResults = (results: Student[]) => {
    setSearchResults(results)
    setIsSearchMode(true)
  }

  const handleClearSearch = () => {
    setSearchResults([])
    setIsSearchMode(false)
  }

  const handleViewStudentDetails = (student: Student) => {
    setSelectedStudent(student)
  }

  const handleBackToList = () => {
    setSelectedStudent(null)
  }

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message })
    setTimeout(() => setNotification(null), 5000)
  }

  const filteredStudents = isSearchMode ? searchResults : students.filter(student => {
    const matchesSearch = student.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         student.student_id?.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesClass = !filterClass || student.class_id === filterClass

    return matchesSearch && matchesClass
  })

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  // Show individual student view if selected
  if (selectedStudent) {
    return (
      <IndividualStudentView
        student={selectedStudent}
        onBack={handleBackToList}
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white">Students Management</h2>
          <p className="text-purple-200">Manage all students in the system</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleBulkImport}
            className="inline-flex items-center px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
          >
            <Upload className="w-5 h-5 mr-2" />
            Bulk Import
          </button>
          <button
            onClick={handleCreateStudent}
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-5 h-5 mr-2" />
            Add New Student
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <StudentSearchBar
        onSearchResults={handleSearchResults}
        onClearSearch={handleClearSearch}
        isLoading={loading}
      />

      {/* Notification */}
      {notification && (
        <div className={`p-4 rounded-lg ${
          notification.type === 'success' 
            ? 'bg-green-50 border border-green-200 text-green-800' 
            : 'bg-red-50 border border-red-200 text-red-800'
        }`}>
          {notification.message}
        </div>
      )}

      {/* Filters */}
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Search Students
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search by name or student ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Filter by Class
            </label>
            <select
              value={filterClass}
              onChange={(e) => setFilterClass(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">All Classes</option>
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name} - {cls.section}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Students Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredStudents.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <GraduationCap className="w-16 h-16 text-purple-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-white mb-2">No students found</h3>
            <p className="text-purple-200 mb-4">
              {isSearchMode 
                ? 'Try adjusting your search criteria'
                : 'Get started by adding your first student'
              }
            </p>
            {!isSearchMode && (
              <button
                onClick={handleCreateStudent}
                className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg hover:from-purple-700 hover:to-pink-700 transition-all duration-200"
              >
                <Plus className="w-5 h-5 mr-2" />
                Add First Student
              </button>
            )}
          </div>
        ) : (
          filteredStudents.map((student) => (
            <StudentCard
              key={student.id}
              student={student}
              onViewDetails={handleViewStudentDetails}
              onEdit={handleEditStudent}
              onDelete={handleDeleteStudent}
              isDeleting={deletingStudentId === student.id}
            />
          ))
        )}
      </div>

      {/* Student Form Modal */}
      <StudentForm
        studentData={editingStudent}
        onSave={handleSaveStudent}
        onCancel={handleCancelStudentForm}
        isOpen={showStudentForm}
      />

      {/* Bulk Import Modal */}
      <BulkImportModal
        isOpen={showBulkImport}
        onClose={() => setShowBulkImport(false)}
        onSuccess={handleBulkImportSuccess}
      />
    </div>
  )
}
