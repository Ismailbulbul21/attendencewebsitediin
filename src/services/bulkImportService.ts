import { supabase } from '../lib/supabase'
import { Database } from '../types/database.types'
import { StudentImportData, ValidationResult, ClassMapping, CSVProcessor } from '../utils/csvProcessor'

type Class = Database['public']['Tables']['classes']['Row']

export interface ImportProgress {
  current: number
  total: number
  percentage: number
  status: 'preparing' | 'validating' | 'importing' | 'completed' | 'error'
  message: string
}

export interface ImportResult {
  success: boolean
  importedCount: number
  errorCount: number
  errors: Array<{
    row: number
    message: string
    data?: any
  }>
  duration: number
}

export class BulkImportService {
  private onProgress?: (progress: ImportProgress) => void
  
  constructor(onProgress?: (progress: ImportProgress) => void) {
    this.onProgress = onProgress
  }
  
  /**
   * Get all classes and create mapping for validation
   */
  async getClassMapping(): Promise<ClassMapping> {
    try {
      const { data: classes, error } = await supabase
        .from('classes')
        .select('id, name, section')
        .order('name', { ascending: true })
      
      if (error) throw error
      
      const mapping: ClassMapping = {}
      classes?.forEach(cls => {
        const key = `${cls.name}-${cls.section.toUpperCase()}`
        mapping[key] = cls.id
      })
      
      return mapping
    } catch (error) {
      console.error('Error fetching classes:', error)
      throw new Error('Failed to fetch classes for validation')
    }
  }
  
  /**
   * Import students in batches
   */
  async importStudents(
    students: StudentImportData[],
    classMapping: ClassMapping
  ): Promise<ImportResult> {
    const startTime = Date.now()
    const batchSize = 50 // Process 50 students at a time
    let importedCount = 0
    let errorCount = 0
    const errors: Array<{ row: number; message: string; data?: any }> = []
    
    try {
      this.updateProgress(0, students.length, 'preparing', 'Preparing import...')
      
      // Process students in batches
      for (let i = 0; i < students.length; i += batchSize) {
        const batch = students.slice(i, i + batchSize)
        const batchNumber = Math.floor(i / batchSize) + 1
        const totalBatches = Math.ceil(students.length / batchSize)
        
        this.updateProgress(
          i, 
          students.length, 
          'importing', 
          `Importing batch ${batchNumber} of ${totalBatches}...`
        )
        
        try {
          // Prepare batch data for database
          const batchData = batch.map(student => ({
            full_name: student.full_name.trim(),
            student_id: student.student_id.trim(),
            class_id: student.class_id!
          }))
          
          // Insert batch
          const { data, error } = await supabase
            .from('students')
            .insert(batchData)
            .select()
          
          if (error) {
            // Handle batch error - try individual inserts
            for (let j = 0; j < batch.length; j++) {
              try {
                const { error: individualError } = await supabase
                  .from('students')
                  .insert({
                    full_name: batch[j].full_name.trim(),
                    student_id: batch[j].student_id.trim(),
                    class_id: batch[j].class_id!
                  })
                
                if (individualError) {
                  errorCount++
                  errors.push({
                    row: i + j + 2, // +2 for header and 1-based indexing
                    message: individualError.message,
                    data: batch[j]
                  })
                } else {
                  importedCount++
                }
              } catch (individualError: any) {
                errorCount++
                errors.push({
                  row: i + j + 2,
                  message: individualError.message || 'Unknown error',
                  data: batch[j]
                })
              }
            }
          } else {
            importedCount += batch.length
          }
          
        } catch (batchError: any) {
          errorCount += batch.length
          errors.push({
            row: i + 2,
            message: batchError.message || 'Batch processing error',
            data: batch
          })
        }
      }
      
      const duration = Date.now() - startTime
      this.updateProgress(students.length, students.length, 'completed', 'Import completed!')
      
      return {
        success: errorCount === 0,
        importedCount,
        errorCount,
        errors,
        duration
      }
      
    } catch (error: any) {
      this.updateProgress(0, students.length, 'error', `Import failed: ${error.message}`)
      throw error
    }
  }
  
  /**
   * Validate students data before import
   */
  async validateStudents(students: StudentImportData[]): Promise<ValidationResult> {
    this.updateProgress(0, students.length, 'validating', 'Validating data...')
    
    try {
      const classMapping = await this.getClassMapping()
      
      // Use the imported CSVProcessor
      const result = CSVProcessor.validateData(students, classMapping)
      
      this.updateProgress(students.length, students.length, 'validating', 'Validation completed!')
      
      return result
    } catch (error: any) {
      this.updateProgress(0, students.length, 'error', `Validation failed: ${error.message}`)
      throw error
    }
  }
  
  /**
   * Complete import process with validation
   */
  async processImport(students: StudentImportData[]): Promise<ImportResult> {
    try {
      // Step 1: Validate data
      const validation = await this.validateStudents(students)
      
      if (!validation.isValid) {
        throw new Error(`Validation failed with ${validation.errors.length} errors`)
      }
      
      // Step 2: Import valid data
      const classMapping = await this.getClassMapping()
      const result = await this.importStudents(validation.validData, classMapping)
      
      return result
    } catch (error: any) {
      console.error('Import process failed:', error)
      throw error
    }
  }
  
  /**
   * Update progress callback
   */
  private updateProgress(
    current: number, 
    total: number, 
    status: ImportProgress['status'], 
    message: string
  ) {
    if (this.onProgress) {
      this.onProgress({
        current,
        total,
        percentage: total > 0 ? Math.round((current / total) * 100) : 0,
        status,
        message
      })
    }
  }
  
  /**
   * Check for duplicate student IDs
   */
  async checkDuplicates(studentIds: string[]): Promise<string[]> {
    try {
      const { data, error } = await supabase
        .from('students')
        .select('student_id')
        .in('student_id', studentIds)
      
      if (error) throw error
      
      return data?.map(s => s.student_id) || []
    } catch (error) {
      console.error('Error checking duplicates:', error)
      return []
    }
  }
}
