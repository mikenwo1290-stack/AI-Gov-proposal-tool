import React from 'react'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

interface FormRowProps {
  label: string
  description?: string
  required?: boolean
  error?: string
  children: React.ReactNode
  className?: string
}

export function FormRow({ label, description, required, error, children, className }: FormRowProps) {
  return (
    <div className={cn("grid grid-cols-1 lg:grid-cols-12 gap-4", className)}>
      <div className="lg:col-span-3">
        <Label className="text-sm font-medium">
          {label}
          {required && <span className="text-danger ml-1">*</span>}
        </Label>
        {description && (
          <p className="text-xs text-muted-foreground mt-1">{description}</p>
        )}
      </div>
      <div className="lg:col-span-9">
        {children}
        {error && (
          <p className="text-xs text-danger mt-1" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  )
}
