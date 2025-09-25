import { prisma } from '../lib/prisma';
import { PlaceholderKey } from './templateEngine';

// Built-in field mappings for proposal fields to template placeholders
export const BUILT_IN_FIELD_MAPPINGS = {
  // Client fields
  'client.*': 'client',
  'client.name': 'client',
  'client.email': 'client',
  'client.phone': 'client',
  'client.address': 'client',
  'client.organization': 'client',
  
  // Company IDs fields
  'companyIds.*': 'companyIds',
  'companyIds.duns': 'companyIds',
  'companyIds.cage': 'companyIds',
  'companyIds.naics': 'companyIds',
  'companyIds.sam': 'companyIds',
  
  // Submission fields
  'submission.*': 'submission',
  'submission.deadline': 'submission',
  'submission.method': 'submission',
  'submission.requirements': 'submission',
  
  // Signer fields
  'signer.*': 'signer',
  'signer.name': 'signer',
  'signer.title': 'signer',
  'signer.signature': 'signer',
  
  // Core proposal fields
  'title': 'title',
  'overview': 'overview',
  'objectives[]': 'objectives',
  'scope': 'scope',
  'timeline': 'timeline',
  'deliverables[]': 'deliverables',
  'pastPerformance[]': 'pastPerformance',
  'pricing': 'pricing',
  'compliance': 'compliance',
} as const;

export interface ValidationDiff {
  missing: string[];
  filled: string[];
  customFieldsRequired: string[];
  warnings: string[];
}

export interface ProposalValidationResult {
  valid: boolean;
  diff: ValidationDiff;
  auditLogId?: string;
}

export class ProposalFieldValidator {
  /**
   * Validates proposal fields against template placeholders
   * Maps built-in fields and requires custom fields for unmapped placeholders
   */
  async validateProposalFields(
    templateId: string,
    proposalData: any,
    actorId: string
  ): Promise<ProposalValidationResult> {
    try {
      // Get template and its placeholder keys
      const template = await prisma.template.findUnique({
        where: { id: templateId }
      });

      if (!template) {
        throw new Error('Template not found');
      }

      const placeholderKeys = template.placeholderKeys as PlaceholderKey[];
      
      // Generate validation diff
      const diff = this.generateValidationDiff(placeholderKeys, proposalData);
      
      // Determine if validation is valid
      const valid = diff.missing.length === 0 && diff.customFieldsRequired.length === 0;
      
      // Save to audit log
      const auditLogId = await this.saveValidationToAuditLog(
        actorId,
        templateId,
        proposalData.id || 'unknown',
        diff,
        valid
      );

      return {
        valid,
        diff,
        auditLogId
      };
    } catch (error) {
      console.error('Error validating proposal fields:', error);
      throw new Error('Failed to validate proposal fields');
    }
  }

  /**
   * Generates a diff showing missing vs filled keys
   */
  private generateValidationDiff(
    placeholderKeys: PlaceholderKey[],
    proposalData: any
  ): ValidationDiff {
    const missing: string[] = [];
    const filled: string[] = [];
    const customFieldsRequired: string[] = [];
    const warnings: string[] = [];

    // Get custom fields from proposal data
    const customFields = proposalData.customFields || {};

    for (const placeholderKey of placeholderKeys) {
      const key = placeholderKey.key;
      
      // Check if this is a built-in field
      const builtInMapping = this.findBuiltInMapping(key);
      
      if (builtInMapping) {
        // This is a built-in field, check if it exists in proposal data
        const value = this.resolveBuiltInValue(builtInMapping, proposalData);
        
        if (value === undefined || value === null) {
          missing.push(key);
        } else if (typeof value === 'string' && value.trim() === '') {
          warnings.push(`Built-in field '${key}' has empty value`);
          filled.push(key); // Still consider it filled, just with warning
        } else {
          filled.push(key);
        }
      } else {
        // This is not a built-in field, must be in customFields
        if (key.startsWith('customFields.')) {
          const customKey = key.substring('customFields.'.length);
          if (customFields[customKey] !== undefined && customFields[customKey] !== null) {
            filled.push(key);
          } else {
            customFieldsRequired.push(key);
          }
        } else {
          // Placeholder doesn't follow customFields.* pattern
          customFieldsRequired.push(key);
          warnings.push(`Placeholder '${key}' must be provided as customFields.${key}`);
        }
      }
    }

    return {
      missing,
      filled,
      customFieldsRequired,
      warnings
    };
  }

  /**
   * Finds the built-in mapping for a placeholder key
   */
  private findBuiltInMapping(key: string): string | null {
    // Direct match
    if (BUILT_IN_FIELD_MAPPINGS[key as keyof typeof BUILT_IN_FIELD_MAPPINGS]) {
      return BUILT_IN_FIELD_MAPPINGS[key as keyof typeof BUILT_IN_FIELD_MAPPINGS];
    }

    // Check for wildcard matches
    const keyParts = key.split('.');
    if (keyParts.length >= 2) {
      const wildcardKey = `${keyParts[0]}.*`;
      if (BUILT_IN_FIELD_MAPPINGS[wildcardKey as keyof typeof BUILT_IN_FIELD_MAPPINGS]) {
        return BUILT_IN_FIELD_MAPPINGS[wildcardKey as keyof typeof BUILT_IN_FIELD_MAPPINGS];
      }
    }

    return null;
  }

  /**
   * Resolves value for built-in fields from proposal data
   */
  private resolveBuiltInValue(mapping: string, proposalData: any): any {
    // Handle array fields
    if (mapping.endsWith('[]')) {
      const baseField = mapping.slice(0, -2);
      return proposalData[baseField];
    }

    // Handle nested object fields
    if (mapping.includes('.')) {
      return this.getNestedValue(proposalData, mapping.split('.'));
    }

    // Handle direct fields
    return proposalData[mapping];
  }

  /**
   * Gets nested value from object using path array
   */
  private getNestedValue(obj: any, path: string[]): any {
    let current = obj;
    for (const key of path) {
      if (current && typeof current === 'object' && key in current) {
        current = current[key];
      } else {
        return undefined;
      }
    }
    return current;
  }

  /**
   * Saves validation results to audit log
   */
  private async saveValidationToAuditLog(
    actorId: string,
    templateId: string,
    proposalId: string,
    diff: ValidationDiff,
    valid: boolean
  ): Promise<string> {
    try {
      const auditLog = await prisma.auditLog.create({
        data: {
          actorId,
          action: 'VALIDATE_PROPOSAL_FIELDS',
          entity: 'PROPOSAL',
          entityId: proposalId,
          meta: {
            templateId,
            validationResult: {
              valid,
              diff,
              timestamp: new Date().toISOString()
            }
          }
        }
      });

      return auditLog.id;
    } catch (error) {
      console.error('Error saving validation to audit log:', error);
      // Don't throw here, validation should still proceed
      return '';
    }
  }

  /**
   * Gets validation history for a proposal
   */
  async getValidationHistory(proposalId: string): Promise<any[]> {
    try {
      const auditLogs = await prisma.auditLog.findMany({
        where: {
          entity: 'PROPOSAL',
          entityId: proposalId,
          action: 'VALIDATE_PROPOSAL_FIELDS'
        },
        orderBy: {
          createdAt: 'desc'
        },
        take: 10
      });

      return auditLogs.map(log => ({
        id: log.id,
        actorId: log.actorId,
        timestamp: log.createdAt,
        meta: log.meta
      }));
    } catch (error) {
      console.error('Error getting validation history:', error);
      return [];
    }
  }
}

// Export singleton instance
export const proposalFieldValidator = new ProposalFieldValidator();
