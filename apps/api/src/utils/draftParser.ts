import { EvidenceExcerptSchema, StructuredSectionSchema, StructuredSectionsSchema } from '../schemas';

export interface EvidenceExcerpt {
  documentId: string;
  ord: number;
  text: string;
  similarity: number;
}

export interface StructuredSection {
  content: string;
  evidenceExcerpts: EvidenceExcerpt[];
}

export interface StructuredSections {
  executiveSummary: StructuredSection;
  approach: StructuredSection;
  management: StructuredSection;
  pastPerformance: StructuredSection;
  compliance: StructuredSection;
  pricing: StructuredSection;
  risks: StructuredSection;
  assumptions: StructuredSection;
  acceptance: StructuredSection;
}

export class DraftParser {
  /**
   * Parse a draft proposal into structured sections with evidence excerpts
   */
  static parseDraftIntoStructuredSections(
    draft: string,
    relevantChunks: Array<{ chunk: any; similarity: number }>
  ): { structuredSections: StructuredSections; raw: string } {
    // Convert relevant chunks to evidence excerpts
    const evidenceExcerpts: EvidenceExcerpt[] = relevantChunks.map(({ chunk, similarity }) => ({
      documentId: chunk.document_id,
      ord: chunk.ord,
      text: chunk.text,
      similarity,
    }));

    // Parse the draft into sections
    const sections = this.extractSections(draft);
    
    // Map evidence excerpts to relevant sections
    const structuredSections = this.mapEvidenceToSections(sections, evidenceExcerpts);

    return {
      structuredSections,
      raw: draft,
    };
  }

  /**
   * Extract sections from the draft text
   */
  private static extractSections(draft: string): Record<string, string> {
    const sections: Record<string, string> = {};
    
    // Define section patterns (case-insensitive)
    const sectionPatterns = {
      executiveSummary: /(?:executive\s+summary|summary|overview)[\s\S]*?(?=(?:approach|methodology|technical\s+approach|management|past\s+performance|compliance|pricing|cost|risks|assumptions|acceptance|$))/i,
      approach: /(?:approach|methodology|technical\s+approach|solution\s+approach)[\s\S]*?(?=(?:management|past\s+performance|compliance|pricing|cost|risks|assumptions|acceptance|$))/i,
      management: /(?:management|project\s+management|team\s+management|management\s+approach)[\s\S]*?(?=(?:past\s+performance|compliance|pricing|cost|risks|assumptions|acceptance|$))/i,
      pastPerformance: /(?:past\s+performance|relevant\s+experience|contract\s+history|project\s+experience)[\s\S]*?(?=(?:compliance|pricing|cost|risks|assumptions|acceptance|$))/i,
      compliance: /(?:compliance|regulatory\s+compliance|requirements|standards)[\s\S]*?(?=(?:pricing|cost|risks|assumptions|acceptance|$))/i,
      pricing: /(?:pricing|cost|budget|financial|fee|price)[\s\S]*?(?=(?:risks|assumptions|acceptance|$))/i,
      risks: /(?:risks|risk\s+management|mitigation|challenges)[\s\S]*?(?=(?:assumptions|acceptance|$))/i,
      assumptions: /(?:assumptions|assumptions\s+and\s+constraints)[\s\S]*?(?=(?:acceptance|$))/i,
      acceptance: /(?:acceptance|terms|conditions|agreement)[\s\S]*?(?=$)/i,
    };

    // Extract each section
    for (const [sectionName, pattern] of Object.entries(sectionPatterns)) {
      const match = draft.match(pattern);
      if (match) {
        sections[sectionName] = match[0].trim();
      } else {
        // If no specific section found, try to find content that might belong to this section
        sections[sectionName] = this.findSectionContent(draft, sectionName);
      }
    }

    return sections;
  }

  /**
   * Find content that might belong to a specific section when no clear pattern is found
   */
  private static findSectionContent(draft: string, sectionName: string): string {
    const keywords = {
      executiveSummary: ['summary', 'overview', 'executive', 'introduction'],
      approach: ['approach', 'methodology', 'solution', 'technical', 'strategy'],
      management: ['management', 'team', 'leadership', 'organization'],
      pastPerformance: ['experience', 'past', 'previous', 'contract', 'project'],
      compliance: ['compliance', 'regulatory', 'requirements', 'standards'],
      pricing: ['cost', 'price', 'budget', 'financial', 'fee'],
      risks: ['risk', 'challenge', 'mitigation', 'concern'],
      assumptions: ['assumption', 'constraint', 'limitation'],
      acceptance: ['acceptance', 'terms', 'conditions', 'agreement'],
    };

    const sectionKeywords = keywords[sectionName as keyof typeof keywords] || [];
    
    // Look for paragraphs that contain relevant keywords
    const paragraphs = draft.split('\n\n');
    const relevantParagraphs = paragraphs.filter(paragraph => 
      sectionKeywords.some(keyword => 
        paragraph.toLowerCase().includes(keyword.toLowerCase())
      )
    );

    return relevantParagraphs.join('\n\n').trim() || '';
  }

  /**
   * Map evidence excerpts to relevant sections based on content similarity
   */
  private static mapEvidenceToSections(
    sections: Record<string, string>,
    evidenceExcerpts: EvidenceExcerpt[]
  ): StructuredSections {
    const structuredSections: Partial<StructuredSections> = {};

    // Define keywords for each section to help with evidence mapping
    const sectionKeywords = {
      executiveSummary: ['summary', 'overview', 'executive', 'introduction', 'brief'],
      approach: ['approach', 'methodology', 'solution', 'technical', 'strategy', 'method'],
      management: ['management', 'team', 'leadership', 'organization', 'personnel'],
      pastPerformance: ['experience', 'past', 'previous', 'contract', 'project', 'performance'],
      compliance: ['compliance', 'regulatory', 'requirements', 'standards', 'policy'],
      pricing: ['cost', 'price', 'budget', 'financial', 'fee', 'pricing'],
      risks: ['risk', 'challenge', 'mitigation', 'concern', 'threat'],
      assumptions: ['assumption', 'constraint', 'limitation', 'premise'],
      acceptance: ['acceptance', 'terms', 'conditions', 'agreement', 'approval'],
    };

    // Map evidence to each section
    for (const [sectionName, content] of Object.entries(sections)) {
      const keywords = sectionKeywords[sectionName as keyof typeof sectionKeywords] || [];
      
      // Find evidence excerpts that are relevant to this section
      const relevantEvidence = evidenceExcerpts.filter(excerpt => {
        const excerptText = excerpt.text.toLowerCase();
        return keywords.some(keyword => excerptText.includes(keyword.toLowerCase())) ||
               this.calculateTextSimilarity(content.toLowerCase(), excerptText) > 0.3;
      });

      // Sort by similarity score (highest first)
      relevantEvidence.sort((a, b) => b.similarity - a.similarity);

      // Take top 3 most relevant evidence excerpts per section
      const topEvidence = relevantEvidence.slice(0, 3);

      structuredSections[sectionName as keyof StructuredSections] = {
        content,
        evidenceExcerpts: topEvidence,
      };
    }

    // Ensure all sections exist (fill empty ones)
    const sectionNames: (keyof StructuredSections)[] = [
      'executiveSummary', 'approach', 'management', 'pastPerformance',
      'compliance', 'pricing', 'risks', 'assumptions', 'acceptance'
    ];

    for (const sectionName of sectionNames) {
      if (!structuredSections[sectionName]) {
        structuredSections[sectionName] = {
          content: '',
          evidenceExcerpts: [],
        };
      }
    }

    return structuredSections as StructuredSections;
  }

  /**
   * Calculate simple text similarity based on common words
   */
  private static calculateTextSimilarity(text1: string, text2: string): number {
    const words1 = new Set(text1.split(/\s+/).filter(word => word.length > 3));
    const words2 = new Set(text2.split(/\s+/).filter(word => word.length > 3));
    
    const intersection = new Set(Array.from(words1).filter(word => words2.has(word)));
    const union = new Set([...Array.from(words1), ...Array.from(words2)]);
    
    return intersection.size / union.size;
  }
}
