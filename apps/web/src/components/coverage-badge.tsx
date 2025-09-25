import React from 'react'
import { Badge } from '@/components/ui/badge'

interface CoverageBadgeProps {
  filled: number
  total: number
  className?: string
}

export function CoverageBadge({ filled, total, className }: CoverageBadgeProps) {
  const percentage = total > 0 ? Math.round((filled / total) * 100) : 0
  const variant = percentage === 100 ? 'success' : percentage >= 75 ? 'default' : percentage >= 50 ? 'secondary' : 'destructive'

  return (
    <Badge variant={variant} className={className} data-testid="coverage-meter">
      {filled}/{total} ({percentage}%)
    </Badge>
  )
}
