'use client'

import { useSession } from 'next-auth/react'
import { useEffect, useState } from 'react'

export function useAuthToken() {
  const { data: session, status } = useSession()
  const [token, setToken] = useState<string | null>(null)

  useEffect(() => {
    if (session?.user) {
      // Generate a JWT token for API calls
      // In a real app, you'd get this from your auth provider
      const generateApiToken = async () => {
        try {
          const response = await fetch('/api/auth/token', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              email: session.user?.email,
              role: session.user?.role || 'viewer',
            }),
          })
          
          if (response.ok) {
            const data = await response.json()
            setToken(data.token)
          }
        } catch (error) {
          console.error('Failed to generate API token:', error)
        }
      }

      generateApiToken()
    } else {
      setToken(null)
    }
  }, [session])

  return {
    token,
    isLoading: status === 'loading',
    isAuthenticated: !!session,
    user: session?.user,
  }
}
