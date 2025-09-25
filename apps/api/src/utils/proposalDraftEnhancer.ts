import { prisma } from '../lib/prisma';
import { PastPerformanceExtractor, PastPerformanceData } from './pastPerformanceExtractor';

export interface ProposalDraftData {
  title: string;
  client: any;
  companyIds: any;
  submission: any;
  customFields?: any;
}

export class ProposalDraftEnhancer {
  /**
   * Enhance proposal draft with past performance data for similar agencies
   */
  static async enhanceProposalWithPastPerformance(
    proposalId: string,
    draftData: ProposalDraftData
  ): Promise<void> {
    try {
      // Extract agency name from client data
      const agencyName = this.extractAgencyName(draftData.client);
      
      if (!agencyName) {
        console.log('No agency name found in client data');
        return;
      }

      // Find similar past performance data
      const similarPastPerformance = await PastPerformanceExtractor.findSimilarPastPerformance(agencyName);
      
      if (similarPastPerformance.length === 0) {
        console.log(`No similar past performance found for agency: ${agencyName}`);
        return;
      }

      // Update proposal with past performance data
      await prisma.proposal.update({
        where: { id: proposalId },
        data: {
          pastPerformance: similarPastPerformance,
        },
      });

      console.log(`✅ Enhanced proposal ${proposalId} with ${similarPastPerformance.length} past performance entries for ${agencyName}`);
    } catch (error) {
      console.error('Error enhancing proposal with past performance:', error);
    }
  }

  /**
   * Extract agency name from client data
   */
  private static extractAgencyName(client: any): string | null {
    if (!client) return null;

    // Try different field names that might contain the agency name
    const possibleFields = [
      'name',
      'agency',
      'organization',
      'department',
      'client',
      'company',
    ];

    for (const field of possibleFields) {
      if (client[field] && typeof client[field] === 'string') {
        return client[field].trim();
      }
    }

    // If client is a string, use it directly
    if (typeof client === 'string') {
      return client.trim();
    }

    // If client is an object, try to find any string value that looks like an agency name
    if (typeof client === 'object') {
      for (const [key, value] of Object.entries(client)) {
        if (typeof value === 'string' && value.length > 3) {
          // Check if it looks like an agency name (contains common agency keywords)
          const agencyKeywords = [
            'department', 'agency', 'administration', 'office', 'bureau', 
            'service', 'corp', 'corporation', 'inc', 'llc', 'ltd'
          ];
          
          const lowerValue = value.toLowerCase();
          if (agencyKeywords.some(keyword => lowerValue.includes(keyword))) {
            return value.trim();
          }
        }
      }
    }

    return null;
  }

  /**
   * Get past performance data for a proposal
   */
  static async getProposalPastPerformance(proposalId: string): Promise<PastPerformanceData[]> {
    try {
      const proposal = await prisma.proposal.findUnique({
        where: { id: proposalId },
        select: { pastPerformance: true },
      });

      if (!proposal || !proposal.pastPerformance) {
        return [];
      }

      return proposal.pastPerformance as PastPerformanceData[];
    } catch (error) {
      console.error('Error getting proposal past performance:', error);
      return [];
    }
  }

  /**
   * Format past performance data for inclusion in proposal text
   */
  static formatPastPerformanceForProposal(pastPerformance: PastPerformanceData[]): string {
    if (pastPerformance.length === 0) {
      return '';
    }

    let formattedText = '\n\n## Relevant Past Performance\n\n';
    
    pastPerformance.forEach((item, index) => {
      formattedText += `### ${index + 1}. ${item.agency}\n\n`;
      
      if (item.contractNo) {
        formattedText += `**Contract Number:** ${item.contractNo}\n\n`;
      }
      
      if (item.period) {
        formattedText += `**Period:** ${item.period}\n\n`;
      }
      
      if (item.value) {
        formattedText += `**Value:** ${item.value}\n\n`;
      }
      
      if (item.contact) {
        formattedText += `**Contact:** ${item.contact}\n\n`;
      }
      
      if (item.summary) {
        formattedText += `**Summary:** ${item.summary}\n\n`;
      }
      
      formattedText += '---\n\n';
    });

    return formattedText;
  }
}
