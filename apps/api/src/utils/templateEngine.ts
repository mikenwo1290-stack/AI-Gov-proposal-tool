import * as fs from 'fs/promises';
import * as path from 'path';
import * as PizZip from 'pizzip';
import * as Docxtemplater from 'docxtemplater';
import * as mammoth from 'mammoth';
import { chromium } from 'playwright';
import { prisma } from '../lib/prisma';

// Types
export interface PlaceholderKey {
  key: string;
  path: string[];
  type: 'string' | 'number' | 'boolean' | 'array' | 'object';
  required: boolean;
  description?: string;
}

export interface TemplateValidation {
  valid: boolean;
  missing: string[];
  unused: string[];
  warnings: string[];
}

export interface TemplateData {
  [key: string]: any;
}

export interface GeneratedFiles {
  docxPath: string;
  pdfPath: string;
  docxSize: number;
  pdfSize: number;
}

// Template Engine Class
export class TemplateEngine {
  private static instance: TemplateEngine;
  private tempDir: string;

  private constructor() {
    this.tempDir = path.join(process.cwd(), 'temp');
  }

  public static getInstance(): TemplateEngine {
    if (!TemplateEngine.instance) {
      TemplateEngine.instance = new TemplateEngine();
    }
    return TemplateEngine.instance;
  }

  /**
   * Extract placeholder keys from a DOCX template
   */
  async extractPlaceholderKeys(templatePath: string): Promise<PlaceholderKey[]> {
    try {
      const templateBuffer = await fs.readFile(templatePath);
      
      // Extract text content using mammoth
      const result = await mammoth.extractRawText({ buffer: templateBuffer });
      const text = result.value;
      
      // Find all placeholder patterns like {{client.name}}, {{companyIds.duns}}, etc.
      const placeholderRegex = /\{\{([^}]+)\}\}/g;
      const matches = text.match(placeholderRegex);
      
      if (!matches) {
        return [];
      }

      const placeholderKeys: PlaceholderKey[] = [];
      const seenKeys = new Set<string>();

      for (const match of matches) {
        const key = match.slice(2, -2).trim(); // Remove {{ and }}
        
        if (seenKeys.has(key)) {
          continue;
        }
        seenKeys.add(key);

        const path = key.split('.');
        const placeholderKey: PlaceholderKey = {
          key,
          path,
          type: this.inferType(key),
          required: true,
          description: this.generateDescription(key)
        };

        placeholderKeys.push(placeholderKey);
      }

      return placeholderKeys;
    } catch (error) {
      console.error('Error extracting placeholder keys:', error);
      throw new Error('Failed to extract placeholder keys from template');
    }
  }

  /**
   * Validate template placeholders against proposal data and field map
   */
  async validateTemplatePlaceholders(
    templateId: string,
    proposalData: any,
    fieldMap: TemplateData = {}
  ): Promise<TemplateValidation> {
    try {
      const template = await prisma.template.findUnique({
        where: { id: templateId }
      });

      if (!template) {
        throw new Error('Template not found');
      }

      const placeholderKeys = template.placeholderKeys as PlaceholderKey[];
      const missing: string[] = [];
      const unused: string[] = [];
      const warnings: string[] = [];

      // Check each placeholder key
      for (const placeholderKey of placeholderKeys) {
        const value = this.resolveValue(placeholderKey.path, proposalData, fieldMap);
        
        if (value === undefined || value === null) {
          missing.push(placeholderKey.key);
        } else if (typeof value === 'string' && value.trim() === '') {
          warnings.push(`Placeholder '${placeholderKey.key}' has empty value`);
        }
      }

      // Check for unused field map keys
      const usedKeys = new Set(placeholderKeys.map(p => p.key));
      for (const key of Object.keys(fieldMap)) {
        if (!usedKeys.has(key)) {
          unused.push(key);
        }
      }

      return {
        valid: missing.length === 0,
        missing,
        unused,
        warnings
      };
    } catch (error) {
      console.error('Error validating template placeholders:', error);
      throw new Error('Failed to validate template placeholders');
    }
  }

  /**
   * Generate filled DOCX and PDF files from template
   */
  async generateFiles(
    templateId: string,
    proposalData: any,
    fieldMap: TemplateData = {},
    outputDir: string,
    filename: string
  ): Promise<GeneratedFiles> {
    try {
      const template = await prisma.template.findUnique({
        where: { id: templateId }
      });

      if (!template || !template.filePath) {
        throw new Error('Template not found or has no file path');
      }

      // Read template file
      const templateBuffer = await fs.readFile(template.filePath);
      
      // Create docxtemplater instance
      const zip = new PizZip(templateBuffer);
      const doc = new Docxtemplater(zip, {
        paragraphLoop: true,
        linebreaks: true,
      });

      // Prepare data for template
      const templateData = this.prepareTemplateData(proposalData, fieldMap);
      
      // Set template data
      doc.setData(templateData);

      // Render document
      doc.render();

      // Generate DOCX buffer
      const docxBuffer = doc.getZip().generate({
        type: 'nodebuffer',
        compression: 'DEFLATE',
        compressionOptions: {
          level: 6,
        },
      });

      // Write DOCX file
      const docxPath = path.join(outputDir, `${filename}.docx`);
      await fs.writeFile(docxPath, docxBuffer);

      // Generate PDF from DOCX
      const pdfPath = await this.generatePdfFromDocx(docxPath, outputDir, filename);

      // Get file sizes
      const docxStats = await fs.stat(docxPath);
      const pdfStats = await fs.stat(pdfPath);

      return {
        docxPath,
        pdfPath,
        docxSize: docxStats.size,
        pdfSize: pdfStats.size
      };
    } catch (error) {
      console.error('Error generating files:', error);
      throw new Error('Failed to generate template files');
    }
  }

  /**
   * Generate PDF from DOCX using mammoth + Playwright
   */
  private async generatePdfFromDocx(
    docxPath: string,
    outputDir: string,
    filename: string
  ): Promise<string> {
    let browser;
    try {
      // Convert DOCX to HTML using mammoth
      const docxBuffer = await fs.readFile(docxPath);
      const result = await mammoth.convertToHtml({ buffer: docxBuffer });
      const htmlContent = result.value;

      // Launch browser
      browser = await chromium.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });

      const page = await browser.newPage();

      // Create HTML document with styles
      const fullHtml = `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <style>
              body {
                font-family: 'Times New Roman', serif;
                font-size: 12pt;
                line-height: 1.5;
                margin: 1in;
                color: #000;
                max-width: 8.5in;
              }
              h1, h2, h3, h4, h5, h6 {
                font-family: 'Arial', sans-serif;
                color: #2c3e50;
                margin-top: 20px;
                margin-bottom: 10px;
              }
              h1 { font-size: 18pt; }
              h2 { font-size: 16pt; }
              h3 { font-size: 14pt; }
              h4 { font-size: 12pt; }
              p {
                margin-bottom: 12px;
                text-align: justify;
              }
              table {
                border-collapse: collapse;
                width: 100%;
                margin: 20px 0;
              }
              th, td {
                border: 1px solid #ddd;
                padding: 8px;
                text-align: left;
              }
              th {
                background-color: #f2f2f2;
                font-weight: bold;
              }
              ul, ol {
                margin: 12px 0;
                padding-left: 30px;
              }
              li {
                margin-bottom: 6px;
              }
              .page-break {
                page-break-before: always;
              }
              @media print {
                body { margin: 0.5in; }
                .page-break { page-break-before: always; }
              }
            </style>
          </head>
          <body>
            ${htmlContent}
          </body>
        </html>
      `;

      await page.setContent(fullHtml);

      // Generate PDF
      const pdfPath = path.join(outputDir, `${filename}.pdf`);
      await page.pdf({
        path: pdfPath,
        format: 'A4',
        margin: {
          top: '1in',
          right: '1in',
          bottom: '1in',
          left: '1in',
        },
        printBackground: true,
        preferCSSPageSize: true,
      });

      return pdfPath;
    } catch (error) {
      console.error('Error generating PDF:', error);
      throw new Error('Failed to generate PDF from DOCX');
    } finally {
      if (browser) {
        await browser.close();
      }
    }
  }

  /**
   * Prepare template data by merging proposal data with field map
   */
  private prepareTemplateData(proposalData: any, fieldMap: TemplateData): TemplateData {
    const templateData: TemplateData = {};

    // Merge proposal data
    if (proposalData.client) {
      templateData.client = proposalData.client;
    }
    if (proposalData.companyIds) {
      templateData.companyIds = proposalData.companyIds;
    }
    if (proposalData.submission) {
      templateData.submission = proposalData.submission;
    }
    if (proposalData.customFields) {
      templateData.customFields = proposalData.customFields;
    }

    // Add field map data (overrides proposal data)
    Object.assign(templateData, fieldMap);

    // Add common fields
    templateData.overview = proposalData.draft || '';
    templateData.title = proposalData.title || '';
    templateData.createdAt = new Date().toLocaleDateString();
    templateData.proposalId = proposalData.id || '';

    return templateData;
  }

  /**
   * Resolve value from nested object path
   */
  private resolveValue(path: string[], proposalData: any, fieldMap: TemplateData): any {
    // First try field map
    let value = this.getNestedValue(fieldMap, path);
    if (value !== undefined) {
      return value;
    }

    // Then try proposal data
    value = this.getNestedValue(proposalData, path);
    if (value !== undefined) {
      return value;
    }

    return undefined;
  }

  /**
   * Get nested value from object using path array
   */
  private getNestedValue(obj: any, path: string[]): any {
    let current = obj;
    for (const key of path) {
      if (current === null || current === undefined || typeof current !== 'object') {
        return undefined;
      }
      current = current[key];
    }
    return current;
  }

  /**
   * Infer data type from placeholder key
   */
  private inferType(key: string): PlaceholderKey['type'] {
    const lowerKey = key.toLowerCase();
    
    if (lowerKey.includes('amount') || lowerKey.includes('cost') || lowerKey.includes('price') || 
        lowerKey.includes('budget') || lowerKey.includes('count') || lowerKey.includes('number')) {
      return 'number';
    }
    
    if (lowerKey.includes('enabled') || lowerKey.includes('active') || lowerKey.includes('required')) {
      return 'boolean';
    }
    
    if (lowerKey.includes('list') || lowerKey.includes('items') || lowerKey.includes('array')) {
      return 'array';
    }
    
    if (key.includes('.')) {
      return 'object';
    }
    
    return 'string';
  }

  /**
   * Generate description for placeholder key
   */
  private generateDescription(key: string): string {
    const path = key.split('.');
    const lastPart = path[path.length - 1];
    
    const descriptions: { [key: string]: string } = {
      'name': 'Name or title',
      'title': 'Title or heading',
      'description': 'Description text',
      'overview': 'Overview or summary',
      'address': 'Address information',
      'email': 'Email address',
      'phone': 'Phone number',
      'duns': 'DUNS number',
      'ein': 'EIN number',
      'amount': 'Monetary amount',
      'cost': 'Cost value',
      'budget': 'Budget amount',
      'date': 'Date value',
      'deadline': 'Deadline date',
      'timeline': 'Timeline information',
      'status': 'Status information',
      'type': 'Type or category',
      'category': 'Category classification',
      'priority': 'Priority level',
      'risk': 'Risk assessment',
      'outcome': 'Expected outcome',
      'deliverable': 'Deliverable description',
      'requirement': 'Requirement specification',
      'objective': 'Objective description',
      'goal': 'Goal statement',
      'scope': 'Scope definition',
      'approach': 'Approach description',
      'methodology': 'Methodology description',
      'strategy': 'Strategy outline',
      'solution': 'Solution description',
      'benefit': 'Benefit description',
      'impact': 'Impact assessment',
      'stakeholder': 'Stakeholder information',
      'contact': 'Contact information',
      'manager': 'Manager information',
      'director': 'Director information',
      'department': 'Department name',
      'organization': 'Organization name',
      'company': 'Company information',
      'client': 'Client information',
      'vendor': 'Vendor information',
      'partner': 'Partner information'
    };

    return descriptions[lastPart] || `${lastPart} information`;
  }

  /**
   * Clean up temporary files
   */
  async cleanup(tempFiles: string[]): Promise<void> {
    try {
      for (const file of tempFiles) {
        try {
          await fs.unlink(file);
        } catch (error) {
          console.warn(`Failed to delete temp file ${file}:`, error);
        }
      }
    } catch (error) {
      console.error('Error during cleanup:', error);
    }
  }
}

// Export singleton instance
export const templateEngine = TemplateEngine.getInstance();

// Utility functions for backward compatibility
export async function extractPlaceholderKeys(templatePath: string): Promise<PlaceholderKey[]> {
  return templateEngine.extractPlaceholderKeys(templatePath);
}

export async function validateTemplatePlaceholders(
  templateId: string,
  proposalData: any,
  fieldMap: TemplateData = {}
): Promise<TemplateValidation> {
  return templateEngine.validateTemplatePlaceholders(templateId, proposalData, fieldMap);
}

export async function generateTemplateFiles(
  templateId: string,
  proposalData: any,
  fieldMap: TemplateData = {},
  outputDir: string,
  filename: string
): Promise<GeneratedFiles> {
  return templateEngine.generateFiles(templateId, proposalData, fieldMap, outputDir, filename);
}
