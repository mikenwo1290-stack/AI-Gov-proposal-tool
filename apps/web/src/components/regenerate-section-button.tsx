import React from 'react'
import { Button } from '@/components/ui/button'
import { RefreshCw } from 'lucide-react'

interface RegenerateSectionButtonProps {
  onRegenerate: () => void
  isLoading?: boolean
  className?: string
}

export function RegenerateSectionButton({ 
  onRegenerate, 
  isLoading = false, 
  className 
}: RegenerateSectionButtonProps) {
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={onRegenerate}
      disabled={isLoading}
      className={className}
    >
      <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
      Regenerate Section
    </Button>
  )
}
