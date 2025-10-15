import React, { useState, useRef } from 'react'
import { X, Upload, Download, CheckCircle, AlertTriangle, FileText, Users, Clock } from 'lucide-react'
import { CSVProcessor, StudentImportData, ValidationResult } from '../../utils/csvProcessor'
import { BulkImportService, ImportProgress, ImportResult } from '../../services/bulkImportService'

interface BulkImportModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: (count: number) => void
}

export default function BulkImportModal({ isOpen, onClose, onSuccess }: BulkImportModalProps) {
  const [step, setStep] = useState<'upload' | 'preview' | 'importing' | 'completed'>('upload')
  const [file, setFile] = useState<File | null>(null)
  const [students, setStudents] = useState<StudentImportData[]>([])
  const [validation, setValidation] = useState<ValidationResult | null>(null)
  const [progress, setProgress] = useState<ImportProgress | null>(null)
  const [importResult, setImportResult] = useState<ImportResult | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const bulkImportService = new BulkImportService(setProgress)

  const handleFileSelect = async (selectedFile: File) => {
    if (!selectedFile) return
    
    // Validate file type
    if (!selectedFile.name.toLowerCase().endsWith('.csv')) {
      alert('Please select a CSV file')
      return
    }
    
    setFile(selectedFile)
    setIsProcessing(true)
    
    try {
      // Parse CSV
      const parsedStudents = await CSVProcessor.parseCSV(selectedFile)
      setStudents(parsedStudents)
      
      // Validate data
      const validationResult = await bulkImportService.validateStudents(parsedStudents)
      setValidation(validationResult)
      
      setStep('preview')
    } catch (error: any) {
      alert(`Error processing file: ${error.message}`)
    } finally {
      setIsProcessing(false)
    }
  }

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const files = e.dataTransfer.files
    if (files.length > 0) {
      handleFileSelect(files[0])
    }
  }

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      handleFileSelect(files[0])
    }
  }

  const handleStartImport = async () => {
    if (!validation || !validation.isValid) return
    
    setStep('importing')
    setIsProcessing(true)
    
    try {
      const result = await bulkImportService.processImport(validation.validData)
      setImportResult(result)
      setStep('completed')
      
      if (result.success) {
        onSuccess(result.importedCount)
      }
    } catch (error: any) {
      alert(`Import failed: ${error.message}`)
      setStep('preview')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleDownloadTemplate = () => {
    CSVProcessor.downloadTemplate()
  }

  const handleClose = () => {
    setStep('upload')
    setFile(null)
    setStudents([])
    setValidation(null)
    setProgress(null)
    setImportResult(null)
    setIsProcessing(false)
    onClose()
  }

  const handleRetry = () => {
    setStep('upload')
    setFile(null)
    setStudents([])
    setValidation(null)
    setProgress(null)
    setImportResult(null)
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg w-full max-w-4xl mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <h3 className="text-xl font-semibold text-gray-900">Bulk Import Students</h3>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Step 1: Upload */}
          {step === 'upload' && (
            <div className="space-y-6">
              <div className="text-center">
                <Upload className="w-16 h-16 text-blue-500 mx-auto mb-4" />
                <h4 className="text-lg font-medium text-gray-900 mb-2">Upload CSV File</h4>
                <p className="text-gray-600 mb-6">
                  Select a CSV file containing student data to import
                </p>
              </div>

              {/* File Upload Area */}
              <div
                className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors cursor-pointer"
                onDrop={handleFileDrop}
                onDragOver={(e) => e.preventDefault()}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv"
                  onChange={handleFileInputChange}
                  className="hidden"
                />
                <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-lg font-medium text-gray-900 mb-2">
                  {file ? file.name : 'Click to select CSV file or drag and drop'}
                </p>
                <p className="text-sm text-gray-500">
                  CSV files only, maximum 10MB
                </p>
              </div>

              {/* Template Download */}
              <div className="text-center">
                <button
                  onClick={handleDownloadTemplate}
                  className="inline-flex items-center px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download CSV Template
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Preview */}
          {step === 'preview' && validation && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h4 className="text-lg font-medium text-gray-900">Data Preview</h4>
                <div className="flex items-center space-x-4">
                  <span className="text-sm text-gray-500">
                    {students.length} total rows
                  </span>
                  <button
                    onClick={handleRetry}
                    className="text-blue-600 hover:text-blue-800 text-sm"
                  >
                    Upload Different File
                  </button>
                </div>
              </div>

              {/* Validation Summary */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-green-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <CheckCircle className="w-5 h-5 text-green-500 mr-2" />
                    <div>
                      <div className="text-lg font-semibold text-green-800">
                        {validation.validData.length}
                      </div>
                      <div className="text-sm text-green-600">Valid Records</div>
                    </div>
                  </div>
                </div>
                <div className="bg-red-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <AlertTriangle className="w-5 h-5 text-red-500 mr-2" />
                    <div>
                      <div className="text-lg font-semibold text-red-800">
                        {validation.errors.length}
                      </div>
                      <div className="text-sm text-red-600">Errors</div>
                    </div>
                  </div>
                </div>
                <div className="bg-blue-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <Users className="w-5 h-5 text-blue-500 mr-2" />
                    <div>
                      <div className="text-lg font-semibold text-blue-800">
                        {students.length}
                      </div>
                      <div className="text-sm text-blue-600">Total Records</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Errors Display */}
              {validation.errors.length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <h5 className="font-medium text-red-800 mb-2">Validation Errors:</h5>
                  <div className="max-h-40 overflow-y-auto">
                    {validation.errors.map((error, index) => (
                      <div key={index} className="text-sm text-red-700 mb-1">
                        Row {error.row}: {error.field} - {error.message}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Preview Table */}
              <div className="bg-white border rounded-lg overflow-hidden">
                <div className="px-4 py-3 bg-gray-50 border-b">
                  <h5 className="font-medium text-gray-900">Data Preview (First 10 rows)</h5>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Full Name</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Student ID</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Class</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Section</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {students.slice(0, 10).map((student, index) => (
                        <tr key={index} className="hover:bg-gray-50">
                          <td 
                            className="px-4 py-2 text-sm text-gray-900"
                            dir="auto"
                            style={{ textAlign: 'start' }}
                          >
                            {student.full_name}
                          </td>
                          <td className="px-4 py-2 text-sm text-gray-900">{student.student_id}</td>
                          <td className="px-4 py-2 text-sm text-gray-900">{student.class_name}</td>
                          <td className="px-4 py-2 text-sm text-gray-900">{student.class_section}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-end space-x-3">
                <button
                  onClick={handleRetry}
                  className="px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleStartImport}
                  disabled={!validation.isValid || isProcessing}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center"
                >
                  {isProcessing ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  ) : null}
                  Import {validation.validData.length} Students
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Importing */}
          {step === 'importing' && progress && (
            <div className="space-y-6">
              <div className="text-center">
                <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
                <h4 className="text-lg font-medium text-gray-900 mb-2">Importing Students</h4>
                <p className="text-gray-600">{progress.message}</p>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${progress.percentage}%` }}
                ></div>
              </div>

              <div className="text-center text-sm text-gray-500">
                {progress.current} of {progress.total} students processed ({progress.percentage}%)
              </div>
            </div>
          )}

          {/* Step 4: Completed */}
          {step === 'completed' && importResult && (
            <div className="space-y-6">
              <div className="text-center">
                <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                <h4 className="text-lg font-medium text-gray-900 mb-2">
                  {importResult.success ? 'Import Completed Successfully!' : 'Import Completed with Errors'}
                </h4>
                <p className="text-gray-600">
                  {importResult.importedCount} students imported successfully
                  {importResult.errorCount > 0 && `, ${importResult.errorCount} errors occurred`}
                </p>
              </div>

              {/* Results Summary */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-green-50 p-4 rounded-lg text-center">
                  <div className="text-2xl font-bold text-green-600">{importResult.importedCount}</div>
                  <div className="text-sm text-green-600">Imported</div>
                </div>
                <div className="bg-red-50 p-4 rounded-lg text-center">
                  <div className="text-2xl font-bold text-red-600">{importResult.errorCount}</div>
                  <div className="text-sm text-red-600">Errors</div>
                </div>
                <div className="bg-blue-50 p-4 rounded-lg text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {Math.round(importResult.duration / 1000)}s
                  </div>
                  <div className="text-sm text-blue-600">Duration</div>
                </div>
              </div>

              {/* Error Details */}
              {importResult.errors.length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <h5 className="font-medium text-red-800 mb-2">Import Errors:</h5>
                  <div className="max-h-40 overflow-y-auto">
                    {importResult.errors.map((error, index) => (
                      <div key={index} className="text-sm text-red-700 mb-1">
                        Row {error.row}: {error.message}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex justify-end space-x-3">
                <button
                  onClick={handleRetry}
                  className="px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  Import More
                </button>
                <button
                  onClick={handleClose}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}



