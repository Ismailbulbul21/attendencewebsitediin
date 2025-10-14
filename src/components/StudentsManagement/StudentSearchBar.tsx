import React, { useState, useEffect } from 'react'
import { Search, Filter, Calendar, X, Clock, CalendarDays } from 'lucide-react'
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

interface Class {
  id: string
  name: string
  section: string
}

interface StudentSearchBarProps {
  onSearchResults: (students: Student[]) => void
  onClearSearch: () => void
  isLoading?: boolean
}

const StudentSearchBar: React.FC<StudentSearchBarProps> = ({
  onSearchResults,
  onClearSearch,
  isLoading = false
}) => {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedClass, setSelectedClass] = useState('')
  const [dateRange, setDateRange] = useState({
    start: '',
    end: ''
  })
  const [classes, setClasses] = useState<Class[]>([])
  const [showFilters, setShowFilters] = useState(false)
  const [isSearching, setIsSearching] = useState(false)

  useEffect(() => {
    fetchClasses()
  }, [])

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

  const handleSearch = async () => {
    if (!searchTerm.trim() && !selectedClass && !dateRange.start && !dateRange.end) {
      onClearSearch()
      return
    }

    setIsSearching(true)
    try {
      const { data, error } = await supabase
        .rpc('search_students', {
          search_term: searchTerm,
          class_filter: selectedClass || null,
          limit_count: 100
        })

      if (error) throw error
      onSearchResults(data || [])
    } catch (error) {
      console.error('Error searching students:', error)
    } finally {
      setIsSearching(false)
    }
  }

  const handleClearSearch = () => {
    setSearchTerm('')
    setSelectedClass('')
    setDateRange({ start: '', end: '' })
    setShowFilters(false)
    onClearSearch()
  }

  const handleQuickFilter = (filter: string) => {
    const today = new Date()
    let start = ''
    let end = ''

    switch (filter) {
      case 'today':
        start = end = today.toISOString().split('T')[0]
        break
      case 'this_week':
        const startOfWeek = new Date(today)
        startOfWeek.setDate(today.getDate() - today.getDay())
        start = startOfWeek.toISOString().split('T')[0]
        end = today.toISOString().split('T')[0]
        break
      case 'this_month':
        start = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0]
        end = today.toISOString().split('T')[0]
        break
      case 'last_month':
        const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1)
        start = lastMonth.toISOString().split('T')[0]
        end = new Date(today.getFullYear(), today.getMonth(), 0).toISOString().split('T')[0]
        break
    }

    setDateRange({ start, end })
    handleSearch()
  }

  return (
    <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20 mb-6">
      <div className="flex flex-col lg:flex-row gap-4">
        {/* Search Input */}
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-purple-300 w-5 h-5" />
            <input
              type="text"
              placeholder="Search by student name or ID... (ابحث بالاسم أو الرقم...)"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              className="w-full pl-10 pr-4 py-3 bg-white/20 border border-white/30 rounded-xl text-white placeholder-purple-200 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
              dir="auto"
              style={{ textAlign: 'start' }}
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-purple-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Class Filter */}
        <div className="lg:w-64">
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="w-full px-3 py-3 bg-white/20 border border-white/30 rounded-xl text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
          >
            <option value="" className="bg-gray-800 text-white">All Classes</option>
            {classes.map((cls) => (
              <option key={cls.id} value={cls.id} className="bg-gray-800 text-white">
                {cls.name} - {cls.section}
              </option>
            ))}
          </select>
        </div>

        {/* Search Button */}
        <button
          onClick={handleSearch}
          disabled={isSearching || isLoading}
          className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl hover:from-purple-700 hover:to-pink-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105"
        >
          {isSearching ? (
            <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
          ) : (
            <>
              <Search className="w-5 h-5 mr-2 inline" />
              Search
            </>
          )}
        </button>

        {/* Filters Toggle */}
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`px-4 py-3 rounded-xl transition-all duration-200 ${
            showFilters
              ? 'bg-purple-600 text-white'
              : 'bg-white/20 text-purple-200 hover:bg-white/30'
          }`}
        >
          <Filter className="w-5 h-5" />
        </button>
      </div>

      {/* Advanced Filters */}
      {showFilters && (
        <div className="mt-4 pt-4 border-t border-white/20">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Date Range */}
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

            {/* Quick Filters */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-white mb-2">Quick Filters</label>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => handleQuickFilter('today')}
                  className="px-3 py-1 bg-blue-500/20 text-blue-300 rounded-lg hover:bg-blue-500/30 transition-colors text-sm"
                >
                  <Clock className="w-4 h-4 inline mr-1" />
                  Today
                </button>
                <button
                  onClick={() => handleQuickFilter('this_week')}
                  className="px-3 py-1 bg-green-500/20 text-green-300 rounded-lg hover:bg-green-500/30 transition-colors text-sm"
                >
                  <Calendar className="w-4 h-4 inline mr-1" />
                  This Week
                </button>
                <button
                  onClick={() => handleQuickFilter('this_month')}
                  className="px-3 py-1 bg-purple-500/20 text-purple-300 rounded-lg hover:bg-purple-500/30 transition-colors text-sm"
                >
                  <CalendarDays className="w-4 h-4 inline mr-1" />
                  This Month
                </button>
                <button
                  onClick={() => handleQuickFilter('last_month')}
                  className="px-3 py-1 bg-orange-500/20 text-orange-300 rounded-lg hover:bg-orange-500/30 transition-colors text-sm"
                >
                  Last Month
                </button>
              </div>
            </div>
          </div>

          {/* Clear Filters */}
          <div className="mt-4 flex justify-end">
            <button
              onClick={handleClearSearch}
              className="px-4 py-2 text-red-300 hover:text-red-200 hover:bg-red-500/20 rounded-lg transition-colors"
            >
              Clear All Filters
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default StudentSearchBar
