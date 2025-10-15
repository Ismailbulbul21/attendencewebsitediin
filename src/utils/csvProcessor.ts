export interface StudentImportData {
  full_name: string
  student_id?: string // Optional - will be auto-generated if not provided
  class_name: string
  class_section: string
  class_id?: string // Will be resolved during processing
}

export interface ValidationError {
  row: number
  field: string
  message: string
  value?: string
}

export interface ValidationResult {
  isValid: boolean
  errors: ValidationError[]
  validData: StudentImportData[]
  invalidData: StudentImportData[]
}

export interface ClassMapping {
  [key: string]: string // "Fasalka 1aad-A" -> class_id
}

export class CSVProcessor {
  /**
   * Parse CSV file content into array of student data
   */
  static async parseCSV(file: File): Promise<StudentImportData[]> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      
      reader.onload = (e) => {
        try {
          const csvText = e.target?.result as string
          const lines = csvText.split('\n').filter(line => line.trim())
          
          if (lines.length < 2) {
            throw new Error('CSV file must contain at least a header and one data row')
          }
          
          const headers = lines[0].split(',').map(h => h.trim().toLowerCase())
          const requiredHeaders = ['full_name', 'class_name', 'class_section']
          const optionalHeaders = ['student_id']
          
          // Validate required headers
          const missingHeaders = requiredHeaders.filter(h => !headers.includes(h))
          if (missingHeaders.length > 0) {
            throw new Error(`Missing required headers: ${missingHeaders.join(', ')}`)
          }
          
          const students: StudentImportData[] = []
          
          for (let i = 1; i < lines.length; i++) {
            const values = lines[i].split(',').map(v => v.trim())
            
            if (values.length !== headers.length) {
              throw new Error(`Row ${i + 1}: Invalid number of columns`)
            }
            
            const student: StudentImportData = {
              full_name: values[headers.indexOf('full_name')] || '',
              student_id: headers.includes('student_id') ? (values[headers.indexOf('student_id')] || '') : undefined,
              class_name: values[headers.indexOf('class_name')] || '',
              class_section: values[headers.indexOf('class_section')] || ''
            }
            
            students.push(student)
          }
          
          resolve(students)
        } catch (error) {
          reject(error)
        }
      }
      
      reader.onerror = () => reject(new Error('Failed to read file'))
      reader.readAsText(file, 'UTF-8')
    })
  }
  
  /**
   * Validate student data against business rules
   */
  static validateData(
    students: StudentImportData[], 
    classMapping: ClassMapping
  ): ValidationResult {
    const errors: ValidationError[] = []
    const validData: StudentImportData[] = []
    const invalidData: StudentImportData[] = []
    
    students.forEach((student, index) => {
      const row = index + 2 // +2 because CSV is 1-indexed and we skip header
      const studentErrors: ValidationError[] = []
      
      // Validate full name
      if (!student.full_name || student.full_name.trim().length === 0) {
        studentErrors.push({
          row,
          field: 'full_name',
          message: 'Full name is required',
          value: student.full_name
        })
      } else if (student.full_name.trim().length < 2) {
        studentErrors.push({
          row,
          field: 'full_name',
          message: 'Full name must be at least 2 characters',
          value: student.full_name
        })
      }
      
      // Validate student ID (if provided) or auto-generate
      if (student.student_id && student.student_id.trim().length > 0) {
        if (!/^STU\d{6}$/.test(student.student_id.trim())) {
          studentErrors.push({
            row,
            field: 'student_id',
            message: 'Student ID must be in format STU followed by 6 digits',
            value: student.student_id
          })
        }
      } else {
        // Auto-generate student ID if not provided
        student.student_id = this.generateStudentId()
      }
      
      // Validate class name
      if (!student.class_name || student.class_name.trim().length === 0) {
        studentErrors.push({
          row,
          field: 'class_name',
          message: 'Class name is required',
          value: student.class_name
        })
      }
      
      // Validate class section
      if (!student.class_section || student.class_section.trim().length === 0) {
        studentErrors.push({
          row,
          field: 'class_section',
          message: 'Class section is required',
          value: student.class_section
        })
      } else if (!['A', 'B'].includes(student.class_section.trim().toUpperCase())) {
        studentErrors.push({
          row,
          field: 'class_section',
          message: 'Class section must be A or B',
          value: student.class_section
        })
      }
      
      // Validate class exists
      const classKey = `${student.class_name.trim()}-${student.class_section.trim().toUpperCase()}`
      if (!classMapping[classKey]) {
        studentErrors.push({
          row,
          field: 'class_name',
          message: `Class ${classKey} not found in system`,
          value: classKey
        })
      } else {
        // Add class_id to valid data
        student.class_id = classMapping[classKey]
      }
      
      if (studentErrors.length > 0) {
        errors.push(...studentErrors)
        invalidData.push(student)
      } else {
        validData.push(student)
      }
    })
    
    return {
      isValid: errors.length === 0,
      errors,
      validData,
      invalidData
    }
  }
  
  /**
   * Generate student ID
   */
  static generateStudentId(): string {
    const randomDigits = Math.floor(100000 + Math.random() * 900000)
    return `STU${randomDigits}`
  }

  /**
   * Generate CSV template for download
   */
  static generateTemplate(): string {
    return `full_name,class_name,class_section
أحمد حسن علي,Fasalka 1aad,A
فاطمة محمد إبراهيم,Fasalka 1aad,B
عمر عبدالله أحمد,Fasalka 2aad,A
عائشة محمد حسن,Fasalka 2aad,B
خالد علي محمد,Fasalka 3aad,A`
  }
  
  /**
   * Download CSV template
   */
  static downloadTemplate(): void {
    const template = this.generateTemplate()
    const blob = new Blob([template], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'students_import_template_arabic.csv'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }
}
