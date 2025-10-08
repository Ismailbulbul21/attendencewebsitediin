import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { User } from '@supabase/supabase-js'
import { supabase, getUserProfile, logActivity } from '../lib/supabase'

interface UserProfile {
  id: string
  email: string
  full_name: string
  role: 'super_admin' | 'admin' | 'teacher'
  created_at: string
  updated_at: string
}

interface AuthContextType {
  user: User | null
  profile: UserProfile | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, fullName: string, role: string) => Promise<void>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)

  const refreshProfile = useCallback(async (userId: string) => {
    try {
      console.log('Starting profile refresh for user:', userId)
      const userProfile = await getUserProfile(userId)
      console.log('Profile refresh successful:', userProfile)
      setProfile(userProfile)
    } catch (error) {
      console.error('Error fetching user profile:', error)
      setProfile(null)
    }
  }, [])

  useEffect(() => {
    let isMounted = true
    let timeoutId: NodeJS.Timeout

    // Set a timeout to prevent infinite loading
    timeoutId = setTimeout(() => {
      if (isMounted) {
        console.log('Auth loading timeout - setting loading to false')
        setLoading(false)
      }
    }, 3000) // 3 second timeout for faster loading

    // Get initial session
    const getInitialSession = async () => {
      try {
        console.log('Getting initial session...')
        const { data: { session }, error } = await supabase.auth.getSession()
        
        if (error) {
          console.error('Error getting session:', error)
          if (isMounted) {
            setLoading(false)
          }
          return
        }

        console.log('Session data:', session)
        
        if (isMounted) {
          setUser(session?.user ?? null)
          
          if (session?.user) {
            console.log('User found, fetching profile...')
            await refreshProfile(session.user.id)
          } else {
            console.log('No user in session')
          }
          
          setLoading(false)
        }
      } catch (error) {
        console.error('Error in getInitialSession:', error)
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    getInitialSession()

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state change:', event, session?.user?.email)
        if (!isMounted) return

        try {
          setUser(session?.user ?? null)
          
          if (session?.user) {
            console.log('User authenticated, fetching profile...')
            await refreshProfile(session.user.id)
          } else {
            console.log('User signed out')
            setProfile(null)
          }
          
          setLoading(false)
        } catch (error) {
          console.error('Error in auth state change:', error)
          setLoading(false)
        }
      }
    )

    return () => {
      isMounted = false
      clearTimeout(timeoutId)
      subscription.unsubscribe()
    }
  }, [refreshProfile])

  const signIn = async (email: string, password: string) => {
    try {
      console.log('Attempting to sign in with:', email)
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      })
      
      if (error) {
        console.error('Sign in error:', error)
        throw error
      }
      
      console.log('Sign in successful:', data)
      
      // The onAuthStateChange listener will handle setting user and profile
      // No need to manually set them here to avoid race conditions
      await logActivity('user_login', { email })
    } catch (error) {
      console.error('Sign in failed:', error)
      throw error
    }
  }

  const signUp = async (email: string, password: string, fullName: string, role: string) => {
    try {
      // First create the auth user
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password
      })
      
      if (authError) throw authError
      if (!authData.user) throw new Error('No user returned from signup')

      // Then create the user profile
      const { error: profileError } = await supabase
        .from('users')
        .insert({
          id: authData.user.id,
          email,
          full_name: fullName,
          role: role as 'super_admin' | 'admin' | 'teacher'
        })

      if (profileError) throw profileError

      // If it's a teacher, create teacher profile
      if (role === 'teacher') {
        const { error: teacherError } = await supabase
          .from('teachers')
          .insert({
            user_id: authData.user.id,
            full_name: fullName
          })

        if (teacherError) throw teacherError
      }

      // The onAuthStateChange listener will handle setting user and profile
      await logActivity('user_signup', { email, role })
    } catch (error) {
      throw error
    }
  }

  const signOut = async () => {
    try {
      await logActivity('user_logout')
      await supabase.auth.signOut()
    } catch (error) {
      console.error('Error signing out:', error)
    }
  }

  const value = {
    user,
    profile,
    loading,
    signIn,
    signUp,
    signOut,
    refreshProfile
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}
