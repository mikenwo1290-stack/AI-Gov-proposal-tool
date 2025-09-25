'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSession, signOut } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { 
  Home, 
  Upload, 
  FileDown, 
  Settings, 
  Plus,
  Menu,
  X,
  LogIn,
  LogOut,
  User,
  Users,
  Search,
  Moon,
  Sun
} from 'lucide-react'
import { Input } from '@/components/ui/input'

const navigation = [
  { name: 'Home', href: '/', icon: Home },
  { name: 'New Proposal', href: '/new', icon: Plus },
  { name: 'Upload', href: '/upload', icon: Upload },
  { name: 'Templates', href: '/templates', icon: FileDown },
  { name: 'Instructions', href: '/instructions', icon: Settings },
]

const adminNavigation = [
  { name: 'Users', href: '/admin/users', icon: Users },
]

export default function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const { data: session, status } = useSession()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [darkMode, setDarkMode] = useState(false)

  const handleSignOut = () => {
    signOut({ callbackUrl: '/' })
  }

  const toggleDarkMode = () => {
    setDarkMode(!darkMode)
    document.documentElement.classList.toggle('dark')
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Skip to content link */}
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>

      {/* Sidebar */}
      <div className={`fixed inset-y-0 left-0 z-50 w-70 bg-card border-r border-border transform transition-transform duration-200 ease-in-out lg:translate-x-0 ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        <div className="flex flex-col h-full">
          {/* Sidebar header */}
          <div className="flex items-center justify-between p-6 border-b border-border">
            <Link href="/" className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <span className="text-primary-fg font-bold text-sm">GP</span>
              </div>
              <span className="font-bold text-lg">Gov Proposal AI</span>
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon
              const isActive = pathname === item.href
              
              return (
                <Link key={item.name} href={item.href}>
                  <Button
                    variant={isActive ? 'default' : 'ghost'}
                    className="w-full justify-start flex items-center space-x-3 h-11"
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.name}</span>
                  </Button>
                </Link>
              )
            })}
            
            {/* Admin navigation */}
            {session?.user?.role === 'admin' && (
              <>
                <div className="w-full h-px bg-border my-4" />
                {adminNavigation.map((item) => {
                  const Icon = item.icon
                  const isActive = pathname === item.href
                  
                  return (
                    <Link key={item.name} href={item.href}>
                      <Button
                        variant={isActive ? 'default' : 'ghost'}
                        className="w-full justify-start flex items-center space-x-3 h-11"
                        aria-current={isActive ? 'page' : undefined}
                      >
                        <Icon className="h-4 w-4" />
                        <span>{item.name}</span>
                      </Button>
                    </Link>
                  )
                })}
              </>
            )}
          </nav>

          {/* User section */}
          <div className="p-4 border-t border-border">
            {status === 'loading' ? (
              <div className="w-full h-12 bg-muted rounded animate-pulse" />
            ) : session ? (
              <div className="space-y-3">
                <div className="flex items-center space-x-3 text-sm">
                  <User className="h-4 w-4" />
                  <span className="font-medium truncate">{session.user?.email}</span>
                  {session.user?.role && (
                    <span className="px-2 py-1 bg-primary/10 text-primary text-xs rounded-full">
                      {session.user.role}
                    </span>
                  )}
                </div>
                <div className="flex space-x-2">
                  <Button variant="ghost" size="sm" onClick={toggleDarkMode}>
                    {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={handleSignOut} className="flex-1">
                    <LogOut className="h-4 w-4 mr-2" />
                    Sign Out
                  </Button>
                </div>
              </div>
            ) : (
              <Link href="/auth/signin">
                <Button variant="outline" className="w-full">
                  <LogIn className="h-4 w-4 mr-2" />
                  Sign In
                </Button>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="lg:pl-70">
        {/* Top bar */}
        <header className="sticky top-0 z-40 bg-card border-b border-border">
          <div className="flex items-center justify-between h-16 px-6">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </Button>
              
              {/* Breadcrumb placeholder - will be implemented per page */}
              <nav className="hidden md:flex items-center space-x-2 text-sm text-muted-foreground">
                <span>Gov Proposal AI</span>
                <span>/</span>
                <span className="text-foreground">Current Page</span>
              </nav>
            </div>

            {/* Global search */}
            <div className="flex-1 max-w-md mx-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search proposals, templates..."
                  className="pl-10"
                />
              </div>
            </div>

            {/* User menu for desktop */}
            <div className="hidden lg:flex items-center space-x-2">
              {status === 'loading' ? (
                <div className="w-8 h-8 bg-muted rounded-full animate-pulse" />
              ) : session ? (
                <div className="flex items-center space-x-2">
                  <div className="flex items-center space-x-2 text-sm">
                    <User className="h-4 w-4" />
                    <span className="font-medium">{session.user?.email}</span>
                    {session.user?.role && (
                      <span className="px-2 py-1 bg-primary/10 text-primary text-xs rounded-full">
                        {session.user.role}
                      </span>
                    )}
                  </div>
                  <Button variant="ghost" size="sm" onClick={toggleDarkMode}>
                    {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={handleSignOut}>
                    <LogOut className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <Link href="/auth/signin">
                  <Button variant="outline" size="sm">
                    <LogIn className="h-4 w-4 mr-2" />
                    Sign In
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main id="main-content" className="max-w-7xl mx-auto px-6 py-6 lg:py-8">
          {children}
        </main>
      </div>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  )
}
