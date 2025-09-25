import { APIRequestContext } from '@playwright/test';
import { testConfig } from './test-config';

export class TestHelpers {
  constructor(private request: APIRequestContext) {}

  async authenticate(): Promise<string> {
    const authResponse = await this.request.post(`${testConfig.apiUrl}/api/auth/token`, {
      data: {
        email: testConfig.testUser.email,
        password: testConfig.testUser.password
      }
    });

    if (!authResponse.ok()) {
      throw new Error(`Authentication failed: ${authResponse.status()}`);
    }

    const authData = await authResponse.json();
    return authData.token;
  }

  async uploadDocument(fileName: string, content: string, mimeType: string, authToken: string): Promise<string> {
    const uploadResponse = await this.request.post(`${testConfig.apiUrl}/api/upload`, {
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'X-API-Key': testConfig.testApiKey
      },
      multipart: {
        file: {
          name: fileName,
          mimeType,
          buffer: Buffer.from(content)
        }
      }
    });

    if (!uploadResponse.ok()) {
      throw new Error(`Document upload failed: ${uploadResponse.status()}`);
    }

    const uploadData = await uploadResponse.json();
    return uploadData.documentId;
  }

  async ingestDocument(documentId: string, authToken: string): Promise<void> {
    const ingestResponse = await this.request.post(`${testConfig.apiUrl}/api/ingest/${documentId}`, {
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'X-API-Key': testConfig.testApiKey
      }
    });

    if (!ingestResponse.ok()) {
      throw new Error(`Document ingestion failed: ${ingestResponse.status()}`);
    }

    const ingestData = await ingestResponse.json();
    
    // Wait for ingestion to complete if it was queued
    if (ingestData.status === 'queued') {
      await this.waitForIngestionComplete(documentId, authToken);
    }
  }

  async uploadTemplate(fileName: string, content: string, authToken: string): Promise<string> {
    const uploadResponse = await this.request.post(`${testConfig.apiUrl}/api/templates`, {
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'X-API-Key': testConfig.testApiKey
      },
      multipart: {
        file: {
          name: fileName,
          mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          buffer: Buffer.from(content)
        }
      }
    });

    if (!uploadResponse.ok()) {
      throw new Error(`Template upload failed: ${uploadResponse.status()}`);
    }

    const uploadData = await uploadResponse.json();
    return uploadData.templateId;
  }

  async createProposalDraft(proposalData: any, instructionSetId: string, userBrief: string, authToken: string): Promise<any> {
    const draftResponse = await this.request.post(`${testConfig.apiUrl}/api/draft`, {
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'X-API-Key': testConfig.testApiKey,
        'Content-Type': 'application/json'
      },
      data: {
        ...proposalData,
        instructionSetId,
        userBrief
      }
    });

    if (!draftResponse.ok()) {
      throw new Error(`Proposal draft creation failed: ${draftResponse.status()}`);
    }

    return await draftResponse.json();
  }

  async validateProposalFields(proposalId: string, templateId: string, fieldMap: any, authToken: string): Promise<any> {
    const validationResponse = await this.request.post(`${testConfig.apiUrl}/api/proposals/${proposalId}/validate-fields`, {
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'X-API-Key': testConfig.testApiKey,
        'Content-Type': 'application/json'
      },
      data: {
        templateId,
        fieldMap
      }
    });

    if (!validationResponse.ok()) {
      throw new Error(`Proposal validation failed: ${validationResponse.status()}`);
    }

    return await validationResponse.json();
  }

  async finalizeProposal(proposalId: string, templateId: string, fieldMap: any, authToken: string): Promise<any> {
    const finalizeResponse = await this.request.post(`${testConfig.apiUrl}/api/finalize/${proposalId}`, {
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'X-API-Key': testConfig.testApiKey,
        'Content-Type': 'application/json'
      },
      data: {
        templateId,
        fieldMap
      }
    });

    if (!finalizeResponse.ok()) {
      throw new Error(`Proposal finalization failed: ${finalizeResponse.status()}`);
    }

    return await finalizeResponse.json();
  }

  async downloadAndVerifyFile(url: string): Promise<{ size: number; contentType: string }> {
    const response = await this.request.get(url);
    
    if (!response.ok()) {
      throw new Error(`File download failed: ${response.status()}`);
    }

    const buffer = await response.body();
    const contentType = response.headers()['content-type'] || '';

    return {
      size: buffer.length,
      contentType
    };
  }

  async waitForIngestionComplete(documentId: string, authToken: string, maxWaitTime = testConfig.timeouts.ingestion): Promise<void> {
    const startTime = Date.now();
    
    while (Date.now() - startTime < maxWaitTime) {
      const statusResponse = await this.request.get(`${testConfig.apiUrl}/api/ingest/${documentId}/status`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'X-API-Key': testConfig.testApiKey
        }
      });

      if (statusResponse.ok()) {
        const statusData = await statusResponse.json();
        
        if (statusData.status === 'completed') {
          return;
        } else if (statusData.status === 'failed') {
          throw new Error(`Document ${documentId} ingestion failed: ${statusData.error}`);
        }
      }

      // Wait 2 seconds before checking again
      await new Promise(resolve => setTimeout(resolve, 2000));
    }

    throw new Error(`Document ${documentId} ingestion timed out after ${maxWaitTime}ms`);
  }

  async cleanupTestData(authToken: string, documentIds: string[], templateId?: string, proposalId?: string): Promise<void> {
    // Clean up documents
    for (const docId of documentIds) {
      try {
        await this.request.delete(`${testConfig.apiUrl}/api/documents/${docId}`, {
          headers: {
            'Authorization': `Bearer ${authToken}`,
            'X-API-Key': testConfig.testApiKey
          }
        });
      } catch (error) {
        console.warn(`Failed to delete document ${docId}:`, error);
      }
    }

    // Clean up template
    if (templateId) {
      try {
        await this.request.delete(`${testConfig.apiUrl}/api/templates/${templateId}`, {
          headers: {
            'Authorization': `Bearer ${authToken}`,
            'X-API-Key': testConfig.testApiKey
          }
        });
      } catch (error) {
        console.warn(`Failed to delete template ${templateId}:`, error);
      }
    }

    // Clean up proposal
    if (proposalId) {
      try {
        await this.request.delete(`${testConfig.apiUrl}/api/proposals/${proposalId}`, {
          headers: {
            'Authorization': `Bearer ${authToken}`,
            'X-API-Key': testConfig.testApiKey
          }
        });
      } catch (error) {
        console.warn(`Failed to delete proposal ${proposalId}:`, error);
      }
    }
  }
}
