'use client'

import React, { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  AlertTriangle, 
  Info, 
  CheckCircle, 
  XCircle, 
  ChevronDown, 
  ChevronRight,
  Shield,
  FileText
} from 'lucide-react'

interface GuardrailViolation {
  type: 'error' | 'warning' | 'suggestion'
  rule: string
  message: string
  position?: {
    start: number
    end: number
    line?: number
  }
  originalText?: string
  suggestedText?: string
  severity: 'low' | 'medium' | 'high' | 'critical'
}

interface GuardrailsReport {
  violations: GuardrailViolation[]
  summary: {
    total: number
    errors: number
    warnings: number
    suggestions: number
    critical: number
    high: number
    medium: number
    low: number
  }
  correctedContent: string
  appliedCorrections: number
  timestamp: Date
}

interface GuardrailsReportDisplayProps {
  report: GuardrailsReport
  className?: string
}

export function GuardrailsReportDisplay({ report, className }: GuardrailsReportDisplayProps) {
  const [expandedViolations, setExpandedViolations] = useState<Set<string>>(new Set())
  const [showCorrectedContent, setShowCorrectedContent] = useState(false)

  const toggleViolation = (violationId: string) => {
    const newExpanded = new Set(expandedViolations)
    if (newExpanded.has(violationId)) {
      newExpanded.delete(violationId)
    } else {
      newExpanded.add(violationId)
    }
    setExpandedViolations(newExpanded)
  }

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical': return <XCircle className="h-4 w-4 text-red-500" />
      case 'high': return <AlertTriangle className="h-4 w-4 text-orange-500" />
      case 'medium': return <Info className="h-4 w-4 text-yellow-500" />
      case 'low': return <CheckCircle className="h-4 w-4 text-blue-500" />
      default: return <Info className="h-4 w-4 text-gray-500" />
    }
  }

  const getSeverityBadgeVariant = (severity: string) => {
    switch (severity) {
      case 'critical': return 'destructive'
      case 'high': return 'destructive'
      case 'medium': return 'secondary'
      case 'low': return 'outline'
      default: return 'outline'
    }
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'error': return <XCircle className="h-4 w-4 text-red-500" />
      case 'warning': return <AlertTriangle className="h-4 w-4 text-yellow-500" />
      case 'suggestion': return <Info className="h-4 w-4 text-blue-500" />
      default: return <Info className="h-4 w-4 text-gray-500" />
    }
  }

  if (report.summary.total === 0) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-green-500" />
            Guardrails Report
          </CardTitle>
          <CardDescription>
            All guardrails passed successfully
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2 text-green-600">
            <CheckCircle className="h-5 w-5" />
            <span className="font-medium">No violations detected</span>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-blue-500" />
          Guardrails Report
        </CardTitle>
        <CardDescription>
          {report.summary.total} violations found • {report.appliedCorrections} corrections applied
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-red-500">{report.summary.errors}</div>
            <div className="text-sm text-muted-foreground">Errors</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-yellow-500">{report.summary.warnings}</div>
            <div className="text-sm text-muted-foreground">Warnings</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-500">{report.summary.suggestions}</div>
            <div className="text-sm text-muted-foreground">Suggestions</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-500">{report.appliedCorrections}</div>
            <div className="text-sm text-muted-foreground">Fixed</div>
          </div>
        </div>

        {/* Severity breakdown */}
        <div className="flex gap-2 flex-wrap">
          <Badge variant="destructive">Critical: {report.summary.critical}</Badge>
          <Badge variant="destructive">High: {report.summary.high}</Badge>
          <Badge variant="secondary">Medium: {report.summary.medium}</Badge>
          <Badge variant="outline">Low: {report.summary.low}</Badge>
        </div>

        {/* Show corrected content toggle */}
        {report.appliedCorrections > 0 && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowCorrectedContent(!showCorrectedContent)}
            >
              <FileText className="h-4 w-4 mr-2" />
              {showCorrectedContent ? 'Hide' : 'Show'} Corrected Content
            </Button>
          </div>
        )}

        {/* Corrected content */}
        {showCorrectedContent && report.appliedCorrections > 0 && (
          <div className="space-y-2">
            <h4 className="font-medium">Corrected Content</h4>
            <div className="p-4 bg-muted rounded-lg">
              <pre className="whitespace-pre-wrap text-sm">{report.correctedContent}</pre>
            </div>
          </div>
        )}

        {/* Violations list */}
        <div className="space-y-2">
          <h4 className="font-medium">Violations</h4>
          {report.violations.map((violation, index) => {
            const violationId = `${violation.rule}-${index}`
            const isExpanded = expandedViolations.has(violationId)
            
            return (
              <div key={violationId} className="border rounded-lg">
                <div 
                  className="p-3 cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => toggleViolation(violationId)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {isExpanded ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                      {getTypeIcon(violation.type)}
                      <span className="font-medium">{violation.rule}</span>
                      <Badge variant={getSeverityBadgeVariant(violation.severity)}>
                        {violation.severity}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      {violation.position && (
                        <span className="text-sm text-muted-foreground">
                          Position: {violation.position.start}-{violation.position.end}
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    {violation.message}
                  </p>
                </div>
                
                {isExpanded && (
                  <div className="px-3 pb-3 border-t bg-muted/25">
                    <div className="space-y-2 pt-2">
                      {violation.originalText && (
                        <div>
                          <span className="text-sm font-medium">Original:</span>
                          <div className="p-2 bg-red-50 dark:bg-red-900/20 rounded text-sm font-mono">
                            {violation.originalText}
                          </div>
                        </div>
                      )}
                      {violation.suggestedText && (
                        <div>
                          <span className="text-sm font-medium">Suggested:</span>
                          <div className="p-2 bg-green-50 dark:bg-green-900/20 rounded text-sm font-mono">
                            {violation.suggestedText}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Timestamp */}
        <div className="text-xs text-muted-foreground text-center">
          Report generated: {report.timestamp.toLocaleString()}
        </div>
      </CardContent>
    </Card>
  )
}
