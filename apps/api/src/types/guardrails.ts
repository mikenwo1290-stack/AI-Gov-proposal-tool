export interface Guardrail {
  id: string
  name: string
  description: string
  type: 'content' | 'format' | 'compliance'
  rules: string[]
  // New compliance-specific fields
  forbidPIILeakage?: boolean
  enforceActiveVoice?: boolean
  enforceNoClaimsBeyondPerformanceHistory?: boolean
  enforceFARAndDFARSTone?: boolean
  patterns?: {
    forbidden?: string[]  // Regex patterns to detect violations
    required?: string[]  // Regex patterns that must be present
    suggestions?: string[] // Suggested replacements
  }
}

export interface GuardrailViolation {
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

export interface GuardrailsReport {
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
