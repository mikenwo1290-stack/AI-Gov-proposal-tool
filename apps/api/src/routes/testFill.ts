import { Request, Response } from 'express';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';
import { prisma } from '../lib/prisma';
import { 
  extractPlaceholderKeys, 
  validateTemplatePlaceholders, 
  generateTemplateFiles,
  type PlaceholderKey,
  type TemplateValidation,
  type TemplateData
} from '../utils/templateEngine';

// Levenshtein distance algorithm for finding similar field names
function levenshteinDistance(str1: string, str2: string): number {
  const matrix = Array(str2.length + 1).fill(null).map(() => Array(str1.length + 1).fill(null));
  
  for (let i = 0; i <= str1.length; i++) {
    matrix[0][i] = i;
  }
  
  for (let j = 0; j <= str2.length; j++) {
    matrix[j][0] = j;
  }
  
  for (let j = 1; j <= str2.length; j++) {
    for (let i = 1; i <= str1.length; i++) {
      const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1;
      matrix[j][i] = Math.min(
        matrix[j][i - 1] + 1,     // deletion
        matrix[j - 1][i] + 1,     // insertion
        matrix[j - 1][i - 1] + indicator // substitution
      );
    }
  }
  
  return matrix[str2.length][str1.length];
}

// Calculate confidence score based on distance and string lengths
function calculateConfidence(placeholder: string, suggestion: string, distance: number): number {
  const maxLength = Math.max(placeholder.length, suggestion.length);
  const similarity = 1 - (distance / maxLength);
  
  // Boost confidence for exact substring matches
  if (placeholder.toLowerCase().includes(suggestion.toLowerCase()) || 
      suggestion.toLowerCase().includes(placeholder.toLowerCase())) {
    return Math.min(0.95, similarity + 0.2);
  }
  
  return similarity;
}

// Find suggestions for unresolved placeholders
function findSuggestions(
  unresolvedPlaceholder: string, 
  availableFields: string[]
): Array<{ field: string; distance: number; confidence: number }> {
  const suggestions = availableFields.map(field => {
    const distance = levenshteinDistance(unresolvedPlaceholder.toLowerCase(), field.toLowerCase());
    const confidence = calculateConfidence(unresolvedPlaceholder, field, distance);
    
    return {
      field,
      distance,
      confidence
    };
  });
  
  // Sort by confidence (highest first), then by distance (lowest first)
  return suggestions
    .sort((a, b) => {
      if (Math.abs(a.confidence - b.confidence) < 0.01) {
        return a.distance - b.distance;
      }
      return b.confidence - a.confidence;
    })
    .slice(0, 5); // Return top 5 suggestions
}

// POST /templates/test-fill - Generate test document with JSON patch
export const testFillTemplate = async (req: Request, res: Response) => {
  try {
    const { templateId, patchData } = req.body;
    
    if (!templateId) {
      return res.status(400).json({ error: 'Template ID is required' });
    }
    
    if (!patchData || typeof patchData !== 'object') {
      return res.status(400).json({ error: 'Patch data must be a valid object' });
    }
    
    // Get template from database
    const template = await prisma.template.findUnique({
      where: { id: templateId }
    });
    
    if (!template) {
      return res.status(404).json({ error: 'Template not found' });
    }
    
    if (!template.filePath) {
      return res.status(400).json({ error: 'Template file path not found' });
    }
    
    // Get template placeholder keys
    const placeholderKeys = template.placeholderKeys as PlaceholderKey[];
    if (!placeholderKeys || placeholderKeys.length === 0) {
      return res.status(400).json({ error: 'Template has no placeholder keys' });
    }
    
    // Create temporary output directory
    const tempDir = path.join(os.tmpdir(), `test-fill-${Date.now()}`);
    await fs.mkdir(tempDir, { recursive: true });
    
    try {
      // Generate test document using template engine
      const filename = `test-fill-${template.name.replace(/[^a-zA-Z0-9]/g, '-')}`;
      
      const generatedFiles = await generateTemplateFiles(
        templateId,
        patchData, // Use patch data as proposal data
        {}, // Empty field map for now
        tempDir,
        filename
      );
      
      // Check for unresolved placeholders by validating the template
      const validation = await validateTemplatePlaceholders(
        templateId,
        patchData,
        {}
      );
      
      // Find suggestions for missing placeholders
      const unresolvedPlaceholders = validation.missing.map(placeholder => {
        const suggestions = findSuggestions(placeholder, Object.keys(patchData));
        return {
          placeholder,
          suggestions
        };
      });
      
      // Return success response with file path and unresolved placeholders
      res.json({
        success: true,
        docxPath: generatedFiles.docxPath,
        pdfPath: generatedFiles.pdfPath,
        docxSize: generatedFiles.docxSize,
        pdfSize: generatedFiles.pdfSize,
        unresolvedPlaceholders,
        validation: {
          valid: validation.valid,
          missing: validation.missing,
          unused: validation.unused,
          warnings: validation.warnings
        }
      });
      
    } catch (error) {
      console.error('Error generating test document:', error);
      
      // Clean up temp directory on error
      try {
        await fs.rm(tempDir, { recursive: true, force: true });
      } catch (cleanupError) {
        console.error('Error cleaning up temp directory:', cleanupError);
      }
      
      // Still try to provide suggestions for unresolved placeholders
      const placeholderKeys = template.placeholderKeys as PlaceholderKey[];
      const missingPlaceholders = placeholderKeys
        .filter(pk => !patchData[pk.key])
        .map(pk => pk.key);
      
      const unresolvedPlaceholders = missingPlaceholders.map(placeholder => {
        const suggestions = findSuggestions(placeholder, Object.keys(patchData));
        return {
          placeholder,
          suggestions
        };
      });
      
      res.json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to generate test document',
        unresolvedPlaceholders
      });
    }
    
  } catch (error) {
    console.error('Test fill error:', error);
    res.status(500).json({ 
      error: 'Failed to process test fill request',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
};
