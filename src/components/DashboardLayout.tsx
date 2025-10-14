import React, { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { 
  Menu, 
  X, 
  LogOut, 
  User, 
  Bell,
  ChevronDown
} from 'lucide-react'

interface DashboardLayoutProps {
  sidebarItems: Array<{
    name: string
    href: string
    icon: React.ComponentType<{ className?: string }>
    current?: boolean
    key?: string
  }>
  title: string
  children?: React.ReactNode
  onTabChange?: (tabKey: string) => void
  activeTab?: string
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ 
  sidebarItems, 
  title, 
  children, 
  onTabChange, 
  activeTab 
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { profile, signOut } = useAuth()

  const handleSignOut = async () => {
    try {
      await signOut()
    } catch (error) {
      console.error('Error signing out:', error)
    }
  }

  return (
    <div className="h-screen flex overflow-hidden">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 flex z-40 md:hidden">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <div className="relative flex-1 flex flex-col max-w-xs w-full bg-slate-900/95 backdrop-blur-lg">
            <div className="absolute top-0 right-0 -mr-12 pt-2">
              <button
                type="button"
                className="ml-1 flex items-center justify-center h-10 w-10 rounded-full bg-white/10 backdrop-blur-sm text-white hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-white/50"
                onClick={() => setSidebarOpen(false)}
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <SidebarContent items={sidebarItems} onTabChange={onTabChange} activeTab={activeTab} />
          </div>
        </div>
      )}

      {/* Desktop sidebar */}
      <div className="hidden md:flex md:flex-shrink-0">
        <div className="flex flex-col w-64">
          <SidebarContent items={sidebarItems} onTabChange={onTabChange} activeTab={activeTab} />
        </div>
      </div>

      {/* Main content */}
      <div className="flex flex-col w-0 flex-1 overflow-hidden">
        {/* Top navigation */}
        <div className="relative z-10 flex-shrink-0 flex h-16 bg-white/10 backdrop-blur-lg border-b border-white/20">
          <button
            type="button"
            className="px-4 border-r border-white/20 text-white focus:outline-none focus:ring-2 focus:ring-inset focus:ring-purple-500 md:hidden"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-6 w-6" />
          </button>
          
          <div className="flex-1 px-4 flex justify-between">
            <div className="flex-1 flex items-center">
              <h1 className="text-2xl font-bold text-white">{title}</h1>
            </div>
            
            <div className="ml-4 flex items-center md:ml-6">
              {/* Notifications */}
              <button
                type="button"
                className="p-2 rounded-full text-white/70 hover:text-white hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 transition-all duration-200"
              >
                <Bell className="h-6 w-6" />
              </button>

              {/* Profile dropdown */}
              <div className="ml-3 relative">
                <div className="flex items-center space-x-3">
                  <div className="flex-shrink-0">
                    <div className="h-10 w-10 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center">
                      <User className="h-5 w-5 text-white" />
                    </div>
                  </div>
                  <div className="hidden md:block">
                    <div className="text-sm font-medium text-white">{profile?.full_name}</div>
                    <div className="text-xs text-purple-200 capitalize">{profile?.role?.replace('_', ' ')}</div>
                  </div>
                  <button
                    onClick={handleSignOut}
                    className="p-2 rounded-full text-white/70 hover:text-white hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 transition-all duration-200"
                    title="Sign Out"
                  >
                    <LogOut className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Page content */}
        <main className="flex-1 relative overflow-y-auto focus:outline-none">
          <div className="py-6">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}

const SidebarContent: React.FC<{ 
  items: Array<{ 
    name: string; 
    href: string; 
    icon: React.ComponentType<{ className?: string }>; 
    current?: boolean;
    key?: string;
  }>;
  onTabChange?: (tabKey: string) => void;
  activeTab?: string;
}> = ({ items, onTabChange, activeTab }) => {
  const handleItemClick = (item: any) => {
    if (onTabChange && item.key) {
      onTabChange(item.key)
    }
  }

  return (
    <div className="flex flex-col h-0 flex-1 border-r border-white/20 bg-slate-900/95 backdrop-blur-lg">
      <div className="flex-1 flex flex-col pt-5 pb-4 overflow-y-auto">
        <div className="flex items-center flex-shrink-0 px-4">
          <div className="h-10 w-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
            <span className="text-white font-bold text-sm">AS</span>
          </div>
          <div className="ml-3">
            <h2 className="text-lg font-bold text-white">Attendance</h2>
            <p className="text-xs text-purple-200">Somalia System</p>
          </div>
        </div>
        <nav className="mt-8 flex-1 px-3 space-y-2">
          {items.map((item) => {
            const isCurrent = activeTab ? activeTab === item.key : false
            return (
              <button
                key={item.name}
                onClick={() => handleItemClick(item)}
                className={`${
                  isCurrent
                    ? 'bg-gradient-to-r from-purple-500/20 to-pink-500/20 text-white border border-purple-400/30'
                    : 'text-purple-200 hover:bg-white/10 hover:text-white'
                } group flex items-center px-4 py-3 text-sm font-medium rounded-xl w-full text-left transition-all duration-200 hover:scale-105`}
              >
                <item.icon
                  className={`${
                    isCurrent ? 'text-white' : 'text-purple-300 group-hover:text-white'
                  } mr-3 flex-shrink-0 h-5 w-5`}
                />
                {item.name}
              </button>
            )
          })}
        </nav>
      </div>
    </div>
  )
}

export default DashboardLayout
