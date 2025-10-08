import React, { useState, useRef } from 'react'
import { supabase } from '../../lib/supabase'
import { Database } from '../../types/database.types'
import ClassList from './ClassList'
import ClassForm from './ClassForm'
import { AlertTriangle, CheckCircle } from 'lucide-react'

type Class = Database['public']['Tables']['classes']['Row']

export default function ClassManagement() {
  const [showForm, setShowForm] = useState(false)
  const [editingClass, setEditingClass] = useState<Class | null>(null)
  const [notification, setNotification] = useState<{
    type: 'success' | 'error'
    message: string
  } | null>(null)
  const classListRef = useRef<{ refreshClasses: () => void }>(null)

  const handleCreateClass = () => {
    setEditingClass(null)
    setShowForm(true)
  }

  const handleEditClass = (classData: Class) => {
    setEditingClass(classData)
    setShowForm(true)
  }

  const handleSaveClass = (classData: Partial<Class>) => {
    setShowForm(false)
    setEditingClass(null)
    showNotification('success', editingClass ? 'Class updated successfully!' : 'Class created successfully!')
    
    // Refresh the class list to show the new/updated class
    if (classListRef.current) {
      classListRef.current.refreshClasses()
    }
  }

  const handleCancelForm = () => {
    setShowForm(false)
    setEditingClass(null)
  }

  const handleDeleteClass = async (classId: string) => {
    if (!window.confirm('Are you sure you want to delete this class? This action cannot be undone.')) {
      return
    }

    try {
      // First, delete teacher assignments
      await supabase
        .from('teacher_classes')
        .delete()
        .eq('class_id', classId)

      // Then delete student assignments
      await supabase
        .from('student_classes')
        .delete()
        .eq('class_id', classId)

      // Finally, delete the class
      const { error } = await supabase
        .from('classes')
        .delete()
        .eq('id', classId)

      if (error) throw error

      showNotification('success', 'Class deleted successfully!')
      
      // Refresh the class list to remove the deleted class
      if (classListRef.current) {
        classListRef.current.refreshClasses()
      }
    } catch (error) {
      console.error('Error deleting class:', error)
      showNotification('error', 'Failed to delete class. Please try again.')
    }
  }

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message })
    setTimeout(() => setNotification(null), 5000)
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
                  <CheckCircle className="w-5 h-5 text-green-400" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-red-400" />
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

      {/* Class List */}
      <ClassList
        ref={classListRef}
        onEditClass={handleEditClass}
        onDeleteClass={handleDeleteClass}
        onCreateClass={handleCreateClass}
      />

      {/* Class Form Modal */}
      <ClassForm
        classData={editingClass}
        onSave={handleSaveClass}
        onCancel={handleCancelForm}
        isOpen={showForm}
      />
    </div>
  )
}


