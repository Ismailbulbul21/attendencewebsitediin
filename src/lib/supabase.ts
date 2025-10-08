import { createClient } from '@supabase/supabase-js'
import { Database } from '../types/database.types'

// Get credentials from environment variables
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Validate that required environment variables are present
if (!supabaseUrl) {
  throw new Error('Missing VITE_SUPABASE_URL environment variable')
}

if (!supabaseAnonKey) {
  throw new Error('Missing VITE_SUPABASE_ANON_KEY environment variable')
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
    flowType: 'pkce'
  },
  global: {
    headers: {
      'X-Client-Info': 'attendance-system'
    }
  }
})

// Helper function to get current user
export const getCurrentUser = async () => {
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error) throw error
  return user
}

// Helper function to get user profile with role
export const getUserProfile = async (userId: string) => {
  try {
    console.log('Fetching profile for user:', userId)
    
    // Add timeout to prevent hanging
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Profile fetch timeout')), 5000)
    )
    
    const profilePromise = supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single()
    
    const { data, error } = await Promise.race([profilePromise, timeoutPromise]) as any
    
    if (error) {
      console.error('Error fetching user profile:', error)
      throw error
    }
    
    console.log('Profile fetched successfully:', data)
    return data
  } catch (error) {
    console.error('Error in getUserProfile:', error)
    throw error
  }
}

// Helper function to log activity
export const logActivity = async (action: string, details?: any) => {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  const { error } = await supabase
    .from('activity_logs')
    .insert({
      user_id: user.id,
      action,
      details
    })

  if (error) console.error('Failed to log activity:', error)
}
