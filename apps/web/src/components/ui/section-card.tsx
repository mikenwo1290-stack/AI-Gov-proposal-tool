import React from 'react'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface SectionCardProps {
  title?: string
  subtitle?: string
  children: React.ReactNode
  className?: string
  headerActions?: React.ReactNode
}

export function SectionCard({ title, subtitle, children, className, headerActions }: SectionCardProps) {
  return (
    <Card className={cn("rounded-2xl shadow-sm hover:shadow-md transition-shadow", className)}>
      {(title || subtitle || headerActions) && (
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              {title && <h3 className="h3">{title}</h3>}
              {subtitle && <p className="muted">{subtitle}</p>}
            </div>
            {headerActions && (
              <div className="flex items-center space-x-2">
                {headerActions}
              </div>
            )}
          </div>
        </CardHeader>
      )}
      <CardContent className="p-6 lg:p-8">
        {children}
      </CardContent>
    </Card>
  )
}
