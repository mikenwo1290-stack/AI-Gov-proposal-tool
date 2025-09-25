import { Guardrail, GuardrailViolation, GuardrailsReport } from '../types/guardrails'

export class GuardrailsPostProcessor {
  private guardrails: Guardrail[]

  constructor(guardrails: Guardrail[]) {
    this.guardrails = guardrails
  }

  /**
   * Process content through all guardrails and generate a report
   */
  async processContent(content: string): Promise<GuardrailsReport> {
    const violations: GuardrailViolation[] = []
    let correctedContent = content
    let appliedCorrections = 0

    // Process each guardrail
    for (const guardrail of this.guardrails) {
      const guardrailViolations = await this.checkGuardrail(guardrail, correctedContent)
      violations.push(...guardrailViolations)

      // Apply automatic corrections for simple violations
      const correctionResult = await this.applyCorrections(guardrail, correctedContent, guardrailViolations)
      correctedContent = correctionResult.content
      appliedCorrections += correctionResult.correctionsApplied
    }

    // Generate summary
    const summary = this.generateSummary(violations)

    return {
      violations,
      summary,
      correctedContent,
      appliedCorrections,
      timestamp: new Date()
    }
  }

  /**
   * Check a specific guardrail against content
   */
  private async checkGuardrail(guardrail: Guardrail, content: string): Promise<GuardrailViolation[]> {
    const violations: GuardrailViolation[] = []

    // Check PII leakage
    if (guardrail.forbidPIILeakage) {
      violations.push(...this.checkPIILeakage(content, guardrail))
    }

    // Check active voice enforcement
    if (guardrail.enforceActiveVoice) {
      violations.push(...this.checkActiveVoice(content, guardrail))
    }

    // Check claims beyond performance history
    if (guardrail.enforceNoClaimsBeyondPerformanceHistory) {
      violations.push(...this.checkClaimsBeyondPerformance(content, guardrail))
    }

    // Check FAR and DFARS tone
    if (guardrail.enforceFARAndDFARSTone) {
      violations.push(...this.checkFARAndDFARSTone(content, guardrail))
    }

    // Check custom patterns
    if (guardrail.patterns) {
      violations.push(...this.checkCustomPatterns(content, guardrail))
    }

    return violations
  }

  /**
   * Check for PII leakage patterns
   */
  private checkPIILeakage(content: string, guardrail: Guardrail): GuardrailViolation[] {
    const violations: GuardrailViolation[] = []
    
    // Common PII patterns
    const piiPatterns = [
      {
        pattern: /\b\d{3}-\d{2}-\d{4}\b/g, // SSN
        message: 'Potential SSN detected'
      },
      {
        pattern: /\b\d{4}\s?\d{4}\s?\d{4}\s?\d{4}\b/g, // Credit card
        message: 'Potential credit card number detected'
      },
      {
        pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, // Email
        message: 'Email address detected - ensure this is appropriate'
      },
      {
        pattern: /\b\d{3}-\d{3}-\d{4}\b/g, // Phone number
        message: 'Phone number detected - ensure this is appropriate'
      },
      {
        pattern: /\b\d{1,5}\s[A-Za-z\s]+(?:Street|St|Avenue|Ave|Road|Rd|Drive|Dr|Lane|Ln|Boulevard|Blvd)\b/g, // Address
        message: 'Physical address detected - ensure this is appropriate'
      }
    ]

    for (const piiPattern of piiPatterns) {
      let match
      while ((match = piiPattern.pattern.exec(content)) !== null) {
        violations.push({
          type: 'error',
          rule: guardrail.name,
          message: `${piiPattern.message}: "${match[0]}"`,
          position: {
            start: match.index,
            end: match.index + match[0].length
          },
          originalText: match[0],
          severity: 'critical'
        })
      }
    }

    return violations
  }

  /**
   * Check for passive voice usage
   */
  private checkActiveVoice(content: string, guardrail: Guardrail): GuardrailViolation[] {
    const violations: GuardrailViolation[] = []
    
    // Common passive voice patterns
    const passivePatterns = [
      {
        pattern: /\b(was|were|is|are|been|being)\s+\w+ed\b/g,
        message: 'Passive voice detected - consider using active voice'
      },
      {
        pattern: /\b(was|were|is|are|been|being)\s+\w+\s+by\b/g,
        message: 'Passive voice with "by" detected - consider using active voice'
      },
      {
        pattern: /\b(it|this|that)\s+(was|is)\s+\w+ed\b/g,
        message: 'Passive voice with "it/this/that" detected - consider using active voice'
      }
    ]

    for (const passivePattern of passivePatterns) {
      let match
      while ((match = passivePattern.pattern.exec(content)) !== null) {
        violations.push({
          type: 'warning',
          rule: guardrail.name,
          message: `${passivePattern.message}: "${match[0]}"`,
          position: {
            start: match.index,
            end: match.index + match[0].length
          },
          originalText: match[0],
          severity: 'medium'
        })
      }
    }

    return violations
  }

  /**
   * Check for claims beyond performance history
   */
  private checkClaimsBeyondPerformance(content: string, guardrail: Guardrail): GuardrailViolation[] {
    const violations: GuardrailViolation[] = []
    
    // Patterns that suggest claims beyond performance history
    const claimPatterns = [
      {
        pattern: /\b(guarantee|guaranteed|promise|promised|ensure|ensured|will definitely|will certainly)\b/g,
        message: 'Absolute guarantee language detected - ensure this is based on performance history'
      },
      {
        pattern: /\b(never|always|all|every|none|no one)\b/g,
        message: 'Absolute language detected - ensure this is based on performance history'
      },
      {
        pattern: /\b(proven|demonstrated|established)\s+(?:track record|history|experience)\b/g,
        message: 'Performance claims detected - verify these are substantiated'
      },
      {
        pattern: /\b(100%|perfect|flawless|error-free)\b/g,
        message: 'Perfect performance claims detected - ensure these are accurate'
      }
    ]

    for (const claimPattern of claimPatterns) {
      let match
      while ((match = claimPattern.pattern.exec(content)) !== null) {
        violations.push({
          type: 'warning',
          rule: guardrail.name,
          message: `${claimPattern.message}: "${match[0]}"`,
          position: {
            start: match.index,
            end: match.index + match[0].length
          },
          originalText: match[0],
          severity: 'high'
        })
      }
    }

    return violations
  }

  /**
   * Check for FAR and DFARS compliance tone
   */
  private checkFARAndDFARSTone(content: string, guardrail: Guardrail): GuardrailViolation[] {
    const violations: GuardrailViolation[] = []
    
    // FAR/DFARS compliance patterns
    const compliancePatterns = [
      {
        pattern: /\b(shall|must|will)\s+(?:comply|adhere|follow|implement)\b/g,
        message: 'Compliance language detected - ensure this follows FAR/DFARS requirements'
      },
      {
        pattern: /\b(contract|contractor|government|federal|acquisition)\b/g,
        message: 'Government contracting terminology detected - verify accuracy'
      },
      {
        pattern: /\b(security|classified|confidential|sensitive)\b/g,
        message: 'Security-related terminology detected - ensure proper handling'
      },
      {
        pattern: /\b(cost|pricing|budget|funding)\b/g,
        message: 'Financial terminology detected - ensure compliance with cost principles'
      }
    ]

    for (const compliancePattern of compliancePatterns) {
      let match
      while ((match = compliancePattern.pattern.exec(content)) !== null) {
        violations.push({
          type: 'suggestion',
          rule: guardrail.name,
          message: `${compliancePattern.message}: "${match[0]}"`,
          position: {
            start: match.index,
            end: match.index + match[0].length
          },
          originalText: match[0],
          severity: 'medium'
        })
      }
    }

    return violations
  }

  /**
   * Check custom patterns defined in guardrails
   */
  private checkCustomPatterns(content: string, guardrail: Guardrail): GuardrailViolation[] {
    const violations: GuardrailViolation[] = []
    
    if (!guardrail.patterns) return violations

    // Check forbidden patterns
    if (guardrail.patterns.forbidden) {
      for (const pattern of guardrail.patterns.forbidden) {
        try {
          const regex = new RegExp(pattern, 'g')
          let match
          while ((match = regex.exec(content)) !== null) {
            violations.push({
              type: 'error',
              rule: guardrail.name,
              message: `Forbidden pattern detected: "${match[0]}"`,
              position: {
                start: match.index,
                end: match.index + match[0].length
              },
              originalText: match[0],
              severity: 'high'
            })
          }
        } catch (error) {
          console.warn(`Invalid regex pattern in guardrail ${guardrail.name}: ${pattern}`)
        }
      }
    }

    // Check required patterns
    if (guardrail.patterns.required) {
      for (const pattern of guardrail.patterns.required) {
        try {
          const regex = new RegExp(pattern, 'g')
          if (!regex.test(content)) {
            violations.push({
              type: 'warning',
              rule: guardrail.name,
              message: `Required pattern not found: ${pattern}`,
              severity: 'medium'
            })
          }
        } catch (error) {
          console.warn(`Invalid regex pattern in guardrail ${guardrail.name}: ${pattern}`)
        }
      }
    }

    return violations
  }

  /**
   * Apply automatic corrections for simple violations
   */
  private async applyCorrections(
    guardrail: Guardrail, 
    content: string, 
    violations: GuardrailViolation[]
  ): Promise<{ content: string; correctionsApplied: number }> {
    let correctedContent = content
    let correctionsApplied = 0

    // Apply corrections in reverse order to maintain positions
    const sortedViolations = violations
      .filter(v => v.suggestedText && v.position)
      .sort((a, b) => (b.position?.start || 0) - (a.position?.start || 0))

    for (const violation of sortedViolations) {
      if (violation.position && violation.suggestedText && violation.originalText) {
        try {
          correctedContent = 
            correctedContent.substring(0, violation.position.start) +
            violation.suggestedText +
            correctedContent.substring(violation.position.end)
          correctionsApplied++
        } catch (error) {
          console.warn(`Failed to apply correction for violation: ${violation.message}`)
        }
      }
    }

    return { content: correctedContent, correctionsApplied }
  }

  /**
   * Generate summary statistics
   */
  private generateSummary(violations: GuardrailViolation[]) {
    const summary = {
      total: violations.length,
      errors: violations.filter(v => v.type === 'error').length,
      warnings: violations.filter(v => v.type === 'warning').length,
      suggestions: violations.filter(v => v.type === 'suggestion').length,
      critical: violations.filter(v => v.severity === 'critical').length,
      high: violations.filter(v => v.severity === 'high').length,
      medium: violations.filter(v => v.severity === 'medium').length,
      low: violations.filter(v => v.severity === 'low').length
    }

    return summary
  }

  /**
   * Suggest corrections for violations
   */
  suggestCorrections(violation: GuardrailViolation): string[] {
    const suggestions: string[] = []

    switch (violation.rule) {
      case 'PII Leakage Prevention':
        suggestions.push('Remove or redact the sensitive information')
        suggestions.push('Replace with generic placeholder (e.g., "[REDACTED]")')
        break
      
      case 'Active Voice Enforcement':
        if (violation.originalText) {
          // Simple passive to active voice conversions
          const passiveToActive: Record<string, string> = {
            'was completed': 'completed',
            'were delivered': 'delivered',
            'is implemented': 'implements',
            'are provided': 'provides'
          }
          
          for (const [passive, active] of Object.entries(passiveToActive)) {
            if (violation.originalText?.toLowerCase().includes(passive)) {
              suggestions.push(`Consider: "${violation.originalText.replace(new RegExp(passive, 'gi'), active)}"`)
            }
          }
        }
        break
      
      case 'Claims Beyond Performance History':
        suggestions.push('Add qualifiers like "based on our experience" or "in similar projects"')
        suggestions.push('Replace absolute terms with relative terms')
        break
      
      case 'FAR and DFARS Tone':
        suggestions.push('Ensure compliance with Federal Acquisition Regulation')
        suggestions.push('Verify terminology accuracy with contracting officer')
        break
    }

    return suggestions
  }
}
