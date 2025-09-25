#!/usr/bin/env tsx

import * as fs from 'fs/promises';
import * as path from 'path';
import * as mammoth from 'mammoth';

/**
 * Simple DOCX Template Validator using Mammoth
 * 
 * This script analyzes DOCX templates by extracting text content
 * and identifying placeholder fields.
 */

interface ExtractedPlaceholder {
  key: string;
  path: string[];
  type: 'string' | 'number' | 'boolean' | 'array' | 'object';
  required: boolean;
  description?: string;
  occurrences: number;
  contexts: string[];
}

interface TemplateAnalysis {
  filename: string;
  placeholders: ExtractedPlaceholder[];
  totalPlaceholders: number;
  uniquePlaceholders: number;
  validationErrors: string[];
  warnings: string[];
  textContent: string;
}

// Known field mappings from the system
const KNOWN_FIELD_MAPPINGS = {
  // Core proposal fields
  'title': { type: 'string', required: true, description: 'Proposal title' },
  'overview': { type: 'string', required: true, description: 'Executive summary' },
  'scope': { type: 'string', required: true, description: 'Project scope' },
  'timeline': { type: 'string', required: true, description: 'Project timeline' },
  'pricing': { type: 'string', required: true, description: 'Cost proposal' },
  'compliance': { type: 'string', required: true, description: 'Compliance requirements' },
  
  // Client fields
  'client.name': { type: 'string', required: true, description: 'Client name' },
  'client.email': { type: 'string', required: true, description: 'Client email' },
  'client.phone': { type: 'string', required: false, description: 'Client phone' },
  'client.address': { type: 'string', required: false, description: 'Client address' },
  'client.organization': { type: 'string', required: false, description: 'Client organization' },
  
  // Company IDs
  'companyIds.duns': { type: 'string', required: true, description: 'DUNS number' },
  'companyIds.cage': { type: 'string', required: true, description: 'CAGE code' },
  'companyIds.naics': { type: 'string', required: true, description: 'NAICS code' },
  'companyIds.sam': { type: 'string', required: true, description: 'SAM registration' },
  
  // Submission fields
  'submission.deadline': { type: 'string', required: true, description: 'Submission deadline' },
  'submission.method': { type: 'string', required: false, description: 'Submission method' },
  'submission.requirements': { type: 'string', required: false, description: 'Submission requirements' },
  
  // Signer fields
  'signer.name': { type: 'string', required: true, description: 'Signer name' },
  'signer.title': { type: 'string', required: true, description: 'Signer title' },
  'signer.signature': { type: 'string', required: false, description: 'Digital signature' },
  
  // Array fields
  'objectives[]': { type: 'array', required: true, description: 'Project objectives' },
  'deliverables[]': { type: 'array', required: true, description: 'Project deliverables' },
  'pastPerformance[]': { type: 'array', required: true, description: 'Past performance' }
};

/**
 * Extract placeholders from text content
 */
function extractPlaceholders(content: string): ExtractedPlaceholder[] {
  const placeholderRegex = /\{\{([^}]+)\}\}/g;
  const placeholders: Map<string, ExtractedPlaceholder> = new Map();
  
  let match;
  while ((match = placeholderRegex.exec(content)) !== null) {
    const key = match[1].trim();
    const context = content.substring(Math.max(0, match.index - 50), match.index + match[0].length + 50);
    
    if (!placeholders.has(key)) {
      const knownField = KNOWN_FIELD_MAPPINGS[key as keyof typeof KNOWN_FIELD_MAPPINGS];
      
      placeholders.set(key, {
        key,
        path: key.split('.'),
        type: knownField?.type || 'string',
        required: knownField?.required || false,
        description: knownField?.description,
        occurrences: 0,
        contexts: []
      });
    }
    
    const placeholder = placeholders.get(key)!;
    placeholder.occurrences++;
    placeholder.contexts.push(context.trim());
  }
  
  return Array.from(placeholders.values());
}

/**
 * Analyze DOCX template file using mammoth
 */
async function analyzeTemplate(filePath: string): Promise<TemplateAnalysis> {
  try {
    // Read the DOCX file
    const buffer = await fs.readFile(filePath);
    
    // Extract text content using mammoth
    const result = await mammoth.extractRawText({ buffer });
    const content = result.value;
    
    // Extract placeholders
    const placeholders = extractPlaceholders(content);
    
    // Analyze and validate
    const validationErrors: string[] = [];
    const warnings: string[] = [];
    
    // Check for unknown placeholders
    placeholders.forEach(placeholder => {
      if (!KNOWN_FIELD_MAPPINGS[placeholder.key as keyof typeof KNOWN_FIELD_MAPPINGS]) {
        if (placeholder.key.startsWith('customFields.')) {
          warnings.push(`Custom field '${placeholder.key}' - ensure it's provided in proposal data`);
        } else {
          validationErrors.push(`Unknown placeholder '${placeholder.key}' - not recognized by system`);
        }
      }
    });
    
    // Check for required fields
    const requiredFields = Object.entries(KNOWN_FIELD_MAPPINGS)
      .filter(([_, config]) => config.required)
      .map(([key, _]) => key);
    
    const foundRequiredFields = placeholders.map(p => p.key);
    const missingRequiredFields = requiredFields.filter(field => !foundRequiredFields.includes(field));
    
    if (missingRequiredFields.length > 0) {
      warnings.push(`Missing recommended required fields: ${missingRequiredFields.join(', ')}`);
    }
    
    return {
      filename: path.basename(filePath),
      placeholders,
      totalPlaceholders: placeholders.reduce((sum, p) => sum + p.occurrences, 0),
      uniquePlaceholders: placeholders.length,
      validationErrors,
      warnings,
      textContent: content
    };
    
  } catch (error) {
    throw new Error(`Failed to analyze template ${filePath}: ${error}`);
  }
}

/**
 * Generate validation report
 */
function generateReport(analyses: TemplateAnalysis[]): string {
  let report = '# DOCX Template Validation Report\n\n';
  report += `Generated on: ${new Date().toISOString()}\n\n`;
  
  analyses.forEach(analysis => {
    report += `## ${analysis.filename}\n\n`;
    
    report += `**Summary:**\n`;
    report += `- Total placeholder occurrences: ${analysis.totalPlaceholders}\n`;
    report += `- Unique placeholders: ${analysis.uniquePlaceholders}\n`;
    report += `- Validation errors: ${analysis.validationErrors.length}\n`;
    report += `- Warnings: ${analysis.warnings.length}\n\n`;
    
    if (analysis.validationErrors.length > 0) {
      report += `**❌ Validation Errors:**\n`;
      analysis.validationErrors.forEach(error => {
        report += `- ${error}\n`;
      });
      report += '\n';
    }
    
    if (analysis.warnings.length > 0) {
      report += `**⚠️ Warnings:**\n`;
      analysis.warnings.forEach(warning => {
        report += `- ${warning}\n`;
      });
      report += '\n';
    }
    
    report += `**📋 Extracted Placeholders:**\n`;
    analysis.placeholders.forEach(placeholder => {
      const status = placeholder.required ? 'Required' : 'Optional';
      const known = KNOWN_FIELD_MAPPINGS[placeholder.key as keyof typeof KNOWN_FIELD_MAPPINGS] ? '✅' : '❓';
      
      report += `- **{{${placeholder.key}}}** (${status}) ${known}\n`;
      if (placeholder.description) {
        report += `  - Description: ${placeholder.description}\n`;
      }
      report += `  - Occurrences: ${placeholder.occurrences}\n`;
      report += `  - Type: ${placeholder.type}\n`;
      report += '\n';
    });
    
    report += `**📄 Text Content Preview:**\n`;
    report += '```\n';
    report += analysis.textContent.substring(0, 500) + (analysis.textContent.length > 500 ? '...' : '');
    report += '\n```\n\n';
    
    report += '---\n\n';
  });
  
  // Summary section
  report += '## Summary\n\n';
  
  const allPlaceholders = new Set<string>();
  const allErrors: string[] = [];
  const allWarnings: string[] = [];
  
  analyses.forEach(analysis => {
    analysis.placeholders.forEach(p => allPlaceholders.add(p.key));
    allErrors.push(...analysis.validationErrors);
    allWarnings.push(...analysis.warnings);
  });
  
  report += `- **Total templates analyzed:** ${analyses.length}\n`;
  report += `- **Total unique placeholders found:** ${allPlaceholders.size}\n`;
  report += `- **Total validation errors:** ${allErrors.length}\n`;
  report += `- **Total warnings:** ${allWarnings.length}\n\n`;
  
  if (allErrors.length === 0 && allWarnings.length === 0) {
    report += '🎉 **All templates passed validation!**\n';
  } else if (allErrors.length === 0) {
    report += '✅ **Templates are valid with minor warnings.**\n';
  } else {
    report += '❌ **Templates have validation errors that need attention.**\n';
  }
  
  return report;
}

/**
 * Main execution function
 */
async function main(): Promise<void> {
  try {
    const args = process.argv.slice(2);
    
    if (args.includes('--help') || args.includes('-h')) {
      console.log(`
Simple DOCX Template Validator for AI Business Proposal Tool

Usage: tsx validate-template-simple.ts [options] <file1> [file2] ...

Options:
  --help, -h           Show this help message
  --output, -o <file>  Output report to file (default: validation-report.md)
  --verbose, -v        Show detailed output

Examples:
  tsx validate-template-simple.ts template.docx
  tsx validate-template-simple.ts *.docx
  tsx validate-template-simple.ts --output report.md template1.docx template2.docx
      `);
      return;
    }
    
    // Parse arguments
    const outputIndex = args.indexOf('--output');
    const outputFile = outputIndex !== -1 && args[outputIndex + 1] 
      ? args[outputIndex + 1] 
      : 'validation-report.md';
    
    const verbose = args.includes('--verbose') || args.includes('-v');
    
    // Get file arguments (exclude options)
    const files = args.filter(arg => 
      !arg.startsWith('--') && 
      arg !== '--output' && 
      arg !== '--verbose' && 
      arg !== '-o' && 
      arg !== '-v' &&
      arg !== '-h' &&
      arg !== '--help'
    );
    
    if (files.length === 0) {
      console.error('❌ No template files specified');
      console.log('Use --help for usage information');
      process.exit(1);
    }
    
    console.log('🔍 Analyzing DOCX templates...\n');
    
    const analyses: TemplateAnalysis[] = [];
    
    for (const file of files) {
      if (verbose) {
        console.log(`📄 Analyzing: ${file}`);
      }
      
      try {
        const analysis = await analyzeTemplate(file);
        analyses.push(analysis);
        
        if (verbose) {
          console.log(`✅ Analyzed: ${analysis.uniquePlaceholders} unique placeholders, ${analysis.validationErrors.length} errors, ${analysis.warnings.length} warnings`);
        }
      } catch (error) {
        console.error(`❌ Failed to analyze ${file}: ${error}`);
      }
    }
    
    if (analyses.length === 0) {
      console.error('❌ No templates could be analyzed');
      process.exit(1);
    }
    
    // Generate report
    const report = generateReport(analyses);
    
    // Write report
    await fs.writeFile(outputFile, report);
    
    console.log(`\n📊 Validation complete!`);
    console.log(`📁 Report saved to: ${outputFile}`);
    console.log(`📋 Analyzed ${analyses.length} template(s)`);
    
    const totalErrors = analyses.reduce((sum, a) => sum + a.validationErrors.length, 0);
    const totalWarnings = analyses.reduce((sum, a) => sum + a.warnings.length, 0);
    
    if (totalErrors === 0 && totalWarnings === 0) {
      console.log('🎉 All templates passed validation!');
    } else if (totalErrors === 0) {
      console.log(`⚠️  ${totalWarnings} warning(s) found - check report for details`);
    } else {
      console.log(`❌ ${totalErrors} error(s) and ${totalWarnings} warning(s) found - check report for details`);
    }
    
  } catch (error) {
    console.error('❌ Error during validation:', error);
    process.exit(1);
  }
}

// Run the script
main();

export { analyzeTemplate, extractPlaceholders, generateReport };
