import { prisma } from '../lib/prisma';

export interface PastPerformanceData {
  agency: string;
  contractNo?: string;
  period?: string;
  value?: string;
  contact?: string;
  summary?: string;
}

export class PastPerformanceExtractor {
  /**
   * Extract past performance information from document text
   */
  static async extractPastPerformance(text: string, documentId: string): Promise<PastPerformanceData[]> {
    const pastPerformanceData: PastPerformanceData[] = [];
    
    // Common patterns for past performance sections
    const patterns = [
      // Pattern 1: "Past Performance" section
      /past\s+performance[\s\S]*?(?=past\s+performance|references|experience|qualifications|$)/i,
      
      // Pattern 2: "Relevant Experience" section
      /relevant\s+experience[\s\S]*?(?=past\s+performance|references|experience|qualifications|$)/i,
      
      // Pattern 3: "Contract History" section
      /contract\s+history[\s\S]*?(?=past\s+performance|references|experience|qualifications|$)/i,
      
      // Pattern 4: "Project Experience" section
      /project\s+experience[\s\S]*?(?=past\s+performance|references|experience|qualifications|$)/i,
    ];

    for (const pattern of patterns) {
      const matches = text.match(pattern);
      if (matches) {
        const section = matches[0];
        const extractedData = this.parsePastPerformanceSection(section, documentId);
        pastPerformanceData.push(...extractedData);
      }
    }

    // Store extracted data in database
    if (pastPerformanceData.length > 0) {
      await this.storePastPerformanceData(pastPerformanceData, documentId);
    }

    return pastPerformanceData;
  }

  /**
   * Parse a past performance section and extract structured data
   */
  private static parsePastPerformanceSection(section: string, documentId: string): PastPerformanceData[] {
    const results: PastPerformanceData[] = [];
    
    // Split section into individual entries (by project/contract)
    const entries = this.splitIntoEntries(section);
    
    for (const entry of entries) {
      const data = this.extractEntryData(entry);
      if (data.agency) {
        results.push(data);
      }
    }
    
    return results;
  }

  /**
   * Split section into individual project/contract entries
   */
  private static splitIntoEntries(section: string): string[] {
    // Split by common delimiters
    const delimiters = [
      /\n\s*\d+\.\s+/g,  // Numbered lists
      /\n\s*[•-]\s+/g,  // Bullet points
      /\n\s*\*\s+/g,     // Asterisk bullets
      /\n\s*-\s+/g,      // Dash bullets
      /\n\s*Project\s+/gi,  // "Project" headers
      /\n\s*Contract\s+/gi, // "Contract" headers
      /\n\s*Client\s+/gi,   // "Client" headers
    ];

    let entries = [section];
    
    for (const delimiter of delimiters) {
      const newEntries: string[] = [];
      for (const entry of entries) {
        const split = entry.split(delimiter);
        newEntries.push(...split.filter(s => s.trim().length > 50)); // Filter out very short splits
      }
      entries = newEntries;
    }
    
    return entries;
  }

  /**
   * Extract structured data from a single entry
   */
  private static extractEntryData(entry: string): PastPerformanceData {
    const data: PastPerformanceData = {
      agency: '',
    };

    // Extract agency/client name
    const agencyPatterns = [
      /(?:for|with|client:?)\s+([A-Z][A-Za-z\s&,.-]+(?:Department|Agency|Administration|Office|Bureau|Service|Corporation|Inc|LLC|Ltd))/i,
      /(?:department|agency|administration|office|bureau|service)\s+of\s+([A-Z][A-Za-z\s&,.-]+)/i,
      /([A-Z][A-Za-z\s&,.-]+(?:Department|Agency|Administration|Office|Bureau|Service))/i,
    ];

    for (const pattern of agencyPatterns) {
      const match = entry.match(pattern);
      if (match) {
        data.agency = match[1].trim();
        break;
      }
    }

    // Extract contract number
    const contractPatterns = [
      /contract\s+(?:number|no\.?|#)\s*:?\s*([A-Z0-9-]+)/i,
      /task\s+order\s+(?:number|no\.?|#)\s*:?\s*([A-Z0-9-]+)/i,
      /order\s+(?:number|no\.?|#)\s*:?\s*([A-Z0-9-]+)/i,
      /(?:contract|task|order)\s+([A-Z0-9-]{5,})/i,
    ];

    for (const pattern of contractPatterns) {
      const match = entry.match(pattern);
      if (match) {
        data.contractNo = match[1].trim();
        break;
      }
    }

    // Extract period/dates
    const periodPatterns = [
      /(?:period|duration|term)\s*:?\s*([A-Za-z]+\s+\d{4}\s*[-–]\s*[A-Za-z]+\s+\d{4})/i,
      /(?:from|during)\s+([A-Za-z]+\s+\d{4})\s+(?:to|through)\s+([A-Za-z]+\s+\d{4})/i,
      /(\d{1,2}\/\d{1,2}\/\d{4}\s*[-–]\s*\d{1,2}\/\d{1,2}\/\d{4})/,
      /(\d{4}\s*[-–]\s*\d{4})/,
    ];

    for (const pattern of periodPatterns) {
      const match = entry.match(pattern);
      if (match) {
        data.period = match[1] || `${match[2]} - ${match[3]}`;
        break;
      }
    }

    // Extract contract value
    const valuePatterns = [
      /(?:value|amount|cost|budget)\s*:?\s*\$?([0-9,]+(?:\.[0-9]+)?)\s*(?:million|M|billion|B|thousand|K)?/i,
      /\$([0-9,]+(?:\.[0-9]+)?)\s*(?:million|M|billion|B|thousand|K)?/i,
      /(?:total\s+)?(?:contract\s+)?(?:value|amount)\s*:?\s*\$?([0-9,]+(?:\.[0-9]+)?)\s*(?:million|M|billion|B|thousand|K)?/i,
    ];

    for (const pattern of valuePatterns) {
      const match = entry.match(pattern);
      if (match) {
        const value = match[1];
        const unit = entry.match(/(million|M|billion|B|thousand|K)/i)?.[1]?.toLowerCase();
        data.value = this.formatValue(value, unit);
        break;
      }
    }

    // Extract contact information
    const contactPatterns = [
      /(?:contact|pm|project\s+manager)\s*:?\s*([A-Z][A-Za-z\s]+(?:@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|\([0-9]{3}\)\s*[0-9]{3}-[0-9]{4}))/i,
      /([A-Z][A-Za-z\s]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/i,
      /(\([0-9]{3}\)\s*[0-9]{3}-[0-9]{4})/,
    ];

    for (const pattern of contactPatterns) {
      const match = entry.match(pattern);
      if (match) {
        data.contact = match[1].trim();
        break;
      }
    }

    // Extract summary (first few sentences)
    const sentences = entry.split(/[.!?]+/).filter(s => s.trim().length > 20);
    if (sentences.length > 0) {
      data.summary = sentences.slice(0, 3).join('. ').trim() + '.';
    }

    return data;
  }

  /**
   * Format contract value with appropriate units
   */
  private static formatValue(value: string, unit?: string): string {
    const numValue = parseFloat(value.replace(/,/g, ''));
    
    if (unit === 'million' || unit === 'm') {
      return `$${(numValue).toFixed(1)}M`;
    } else if (unit === 'billion' || unit === 'b') {
      return `$${(numValue).toFixed(1)}B`;
    } else if (unit === 'thousand' || unit === 'k') {
      return `$${(numValue).toFixed(0)}K`;
    } else if (numValue >= 1000000) {
      return `$${(numValue / 1000000).toFixed(1)}M`;
    } else if (numValue >= 1000) {
      return `$${(numValue / 1000).toFixed(0)}K`;
    } else {
      return `$${numValue.toFixed(0)}`;
    }
  }

  /**
   * Store extracted past performance data in database
   */
  private static async storePastPerformanceData(data: PastPerformanceData[], documentId: string): Promise<void> {
    try {
      for (const item of data) {
        await prisma.pastPerformance.create({
          data: {
            agency: item.agency,
            contractNo: item.contractNo,
            period: item.period,
            value: item.value,
            contact: item.contact,
            summary: item.summary,
            documentId,
          },
        });
      }
    } catch (error) {
      console.error('Error storing past performance data:', error);
    }
  }

  /**
   * Find similar past performance for a given agency
   */
  static async findSimilarPastPerformance(targetAgency: string): Promise<PastPerformanceData[]> {
    try {
      // Normalize agency name for comparison
      const normalizedTarget = this.normalizeAgencyName(targetAgency);
      
      const pastPerformance = await prisma.pastPerformance.findMany({
        where: {
          agency: {
            contains: normalizedTarget,
            mode: 'insensitive',
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        take: 5, // Limit to 5 most recent matches
      });

      return pastPerformance.map(item => ({
        agency: item.agency,
        contractNo: item.contractNo || undefined,
        period: item.period || undefined,
        value: item.value || undefined,
        contact: item.contact || undefined,
        summary: item.summary || undefined,
      }));
    } catch (error) {
      console.error('Error finding similar past performance:', error);
      return [];
    }
  }

  /**
   * Normalize agency name for better matching
   */
  private static normalizeAgencyName(agency: string): string {
    return agency
      .toLowerCase()
      .replace(/\b(department|agency|administration|office|bureau|service|corp|corporation|inc|llc|ltd)\b/g, '')
      .replace(/[^\w\s]/g, '')
      .trim();
  }
}
