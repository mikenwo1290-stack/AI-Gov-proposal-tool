import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';
import { TestHelpers } from '../test-helpers';
import { testConfig } from '../test-config';

/**
 * Comprehensive End-to-End Test for Complete Proposal Workflow
 * 
 * This test covers the entire proposal generation workflow:
 * 1. Upload and ingest two sample proposals
 * 2. Upload a DOCX template with placeholders
 * 3. Create a proposal draft from a brief
 * 4. Validate 100% placeholder coverage
 * 5. Generate DOCX and PDF files
 * 6. Verify files exist and have non-zero size
 * 
 * The test includes comprehensive error handling, retry logic,
 * and detailed validation of each step in the workflow.
 */
test.describe('Comprehensive Proposal Workflow E2E', () => {
  let helpers: TestHelpers;
  let authToken: string;
  let documentIds: string[] = [];
  let templateId: string;
  let proposalId: string;
  let generatedFileUrls: { docxUrl?: string; pdfUrl?: string } = {};

  test.beforeAll(async ({ request }) => {
    console.log('🚀 Starting comprehensive workflow test setup...');
    helpers = new TestHelpers(request);
    authToken = await helpers.authenticate();
    console.log('✅ Authentication successful');
  });

  test('Step 1: Upload and ingest two sample proposals', async ({ request }) => {
    console.log('📄 Starting sample proposal upload and ingestion...');
    
    // Verify fixture files exist
    const proposal1Path = path.join(__dirname, '..', 'fixtures', 'sample-proposal-1.pdf.txt');
    const proposal2Path = path.join(__dirname, '..', 'fixtures', 'sample-proposal-2.pdf.txt');
    
    expect(fs.existsSync(proposal1Path)).toBeTruthy();
    expect(fs.existsSync(proposal2Path)).toBeTruthy();
    
    const proposal1Content = fs.readFileSync(proposal1Path, 'utf-8');
    const proposal2Content = fs.readFileSync(proposal2Path, 'utf-8');
    
    // Verify content is not empty
    expect(proposal1Content.length).toBeGreaterThan(0);
    expect(proposal2Content.length).toBeGreaterThan(0);
    
    console.log(`📊 Proposal 1 content length: ${proposal1Content.length} characters`);
    console.log(`📊 Proposal 2 content length: ${proposal2Content.length} characters`);

    // Upload first sample proposal with retry logic
    let docId1: string;
    let retryCount = 0;
    const maxRetries = 3;
    
    while (retryCount < maxRetries) {
      try {
        docId1 = await helpers.uploadDocument('sample-proposal-1.pdf', proposal1Content, 'application/pdf', authToken);
        break;
      } catch (error) {
        retryCount++;
        console.warn(`⚠️ Upload attempt ${retryCount} failed for proposal 1:`, error);
        if (retryCount >= maxRetries) throw error;
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }
    
    documentIds.push(docId1!);
    console.log(`✅ Uploaded proposal 1 with ID: ${docId1}`);

    // Upload second sample proposal with retry logic
    let docId2: string;
    retryCount = 0;
    
    while (retryCount < maxRetries) {
      try {
        docId2 = await helpers.uploadDocument('sample-proposal-2.pdf', proposal2Content, 'application/pdf', authToken);
        break;
      } catch (error) {
        retryCount++;
        console.warn(`⚠️ Upload attempt ${retryCount} failed for proposal 2:`, error);
        if (retryCount >= maxRetries) throw error;
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }
    
    documentIds.push(docId2!);
    console.log(`✅ Uploaded proposal 2 with ID: ${docId2}`);

    // Ingest both documents with comprehensive status checking
    console.log('🔄 Starting document ingestion...');
    
    await helpers.ingestDocument(docId1!, authToken);
    console.log(`✅ Proposal 1 ingestion completed`);
    
    await helpers.ingestDocument(docId2!, authToken);
    console.log(`✅ Proposal 2 ingestion completed`);

    // Verify documents are properly ingested by checking their status
    for (const docId of documentIds) {
      const statusResponse = await request.get(`${testConfig.apiUrl}/api/ingest/${docId}/status`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'X-API-Key': testConfig.testApiKey
        }
      });
      
      expect(statusResponse.ok()).toBeTruthy();
      const statusData = await statusResponse.json();
      expect(statusData.status).toBe('completed');
    }

    console.log('✅ Successfully uploaded and ingested 2 sample proposals');
  });

  test('Step 2: Upload DOCX template with placeholders', async ({ request }) => {
    console.log('📋 Starting template upload...');
    
    const templatePath = path.join(__dirname, '..', 'fixtures', 'proposal-template.docx.txt');
    expect(fs.existsSync(templatePath)).toBeTruthy();
    
    const templateContent = fs.readFileSync(templatePath, 'utf-8');
    expect(templateContent.length).toBeGreaterThan(0);
    
    console.log(`📊 Template content length: ${templateContent.length} characters`);
    
    // Verify template contains expected placeholders
    const expectedPlaceholders = [
      '{{title}}',
      '{{overview}}',
      '{{client.name}}',
      '{{client.email}}',
      '{{client.phone}}',
      '{{client.address}}',
      '{{client.organization}}',
      '{{companyIds.duns}}',
      '{{companyIds.cage}}',
      '{{companyIds.naics}}',
      '{{companyIds.sam}}',
      '{{submission.deadline}}',
      '{{submission.method}}',
      '{{submission.requirements}}'
    ];
    
    for (const placeholder of expectedPlaceholders) {
      expect(templateContent).toContain(placeholder);
    }
    
    console.log(`✅ Template contains ${expectedPlaceholders.length} expected placeholders`);
    
    // Upload template with retry logic
    let retryCount = 0;
    const maxRetries = 3;
    
    while (retryCount < maxRetries) {
      try {
        templateId = await helpers.uploadTemplate('proposal-template.docx', templateContent, authToken);
        break;
      } catch (error) {
        retryCount++;
        console.warn(`⚠️ Template upload attempt ${retryCount} failed:`, error);
        if (retryCount >= maxRetries) throw error;
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }

    // Verify template was uploaded successfully
    expect(templateId).toBeDefined();
    expect(templateId.length).toBeGreaterThan(0);
    
    // Verify template exists in the system
    const templateResponse = await request.get(`${testConfig.apiUrl}/api/templates/${templateId}`, {
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'X-API-Key': testConfig.testApiKey
      }
    });
    
    expect(templateResponse.ok()).toBeTruthy();
    const templateData = await templateResponse.json();
    expect(templateData.id).toBe(templateId);
    
    console.log(`✅ Successfully uploaded template with ID: ${templateId}`);
  });

  test('Step 3: Create proposal draft from brief', async ({ request }) => {
    console.log('✍️ Starting proposal draft creation...');
    
    // Get available instruction sets
    const instructionSetsResponse = await request.get(`${testConfig.apiUrl}/api/instructions`, {
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'X-API-Key': testConfig.testApiKey
      }
    });

    expect(instructionSetsResponse.ok()).toBeTruthy();
    const instructionSetsData = await instructionSetsResponse.json();
    expect(instructionSetsData.instructionSets.length).toBeGreaterThan(0);

    const instructionSetId = instructionSetsData.instructionSets[0].id;
    console.log(`📋 Using instruction set: ${instructionSetId}`);

    // Verify brief content
    expect(testConfig.sampleBrief.length).toBeGreaterThan(50);
    console.log(`📊 Brief length: ${testConfig.sampleBrief.length} characters`);

    // Create proposal draft with retry logic
    let draftData: any;
    let retryCount = 0;
    const maxRetries = 3;
    
    while (retryCount < maxRetries) {
      try {
        draftData = await helpers.createProposalDraft(
          testConfig.proposalData,
          instructionSetId,
          testConfig.sampleBrief,
          authToken
        );
        break;
      } catch (error) {
        retryCount++;
        console.warn(`⚠️ Draft creation attempt ${retryCount} failed:`, error);
        if (retryCount >= maxRetries) throw error;
        await new Promise(resolve => setTimeout(resolve, 5000));
      }
    }

    proposalId = draftData.proposalId;

    // Comprehensive draft validation
    expect(draftData.draft).toBeDefined();
    expect(draftData.draft.length).toBeGreaterThan(testConfig.expectations.minDraftLength);
    expect(draftData.tokensUsed).toBeGreaterThan(testConfig.expectations.minTokensUsed);
    expect(draftData.costCents).toBeGreaterThan(0);
    
    // Verify draft contains expected content
    expect(draftData.draft).toContain('cloud migration');
    expect(draftData.draft).toContain('AWS');
    expect(draftData.draft).toContain('FISMA');
    
    console.log(`✅ Successfully created proposal draft:`);
    console.log(`   - Proposal ID: ${proposalId}`);
    console.log(`   - Draft length: ${draftData.draft.length} characters`);
    console.log(`   - Tokens used: ${draftData.tokensUsed}`);
    console.log(`   - Cost: $${draftData.costCents/100}`);
  });

  test('Step 4: Validate placeholder coverage 100%', async ({ request }) => {
    console.log('🔍 Starting placeholder coverage validation...');
    
    const validationData = await helpers.validateProposalFields(
      proposalId,
      templateId,
      testConfig.proposalData,
      authToken
    );

    // Comprehensive validation checks
    expect(validationData.coverage).toBe(testConfig.expectations.placeholderCoverage);
    expect(validationData.missingFields).toHaveLength(0);
    expect(validationData.validationResult.isValid).toBe(true);
    
    // Verify validation data structure
    expect(validationData).toHaveProperty('coverage');
    expect(validationData).toHaveProperty('missingFields');
    expect(validationData).toHaveProperty('validationResult');
    expect(validationData).toHaveProperty('fieldMapping');
    
    // Log detailed validation results
    console.log(`✅ Placeholder coverage validation passed:`);
    console.log(`   - Coverage: ${validationData.coverage}%`);
    console.log(`   - Missing fields: ${validationData.missingFields.length}`);
    console.log(`   - Validation result: ${validationData.validationResult.isValid ? 'VALID' : 'INVALID'}`);
    
    if (validationData.fieldMapping) {
      console.log(`   - Mapped fields: ${Object.keys(validationData.fieldMapping).length}`);
    }
    
    // Additional validation: ensure all critical fields are mapped
    const criticalFields = ['title', 'client.name', 'client.email', 'companyIds.duns'];
    for (const field of criticalFields) {
      expect(validationData.fieldMapping[field]).toBeDefined();
    }
  });

  test('Step 5: Generate DOCX and PDF files', async ({ request }) => {
    console.log('📄 Starting document generation...');
    
    const finalizeData = await helpers.finalizeProposal(
      proposalId,
      templateId,
      testConfig.proposalData,
      authToken
    );

    // Verify documents were generated
    expect(finalizeData.docxUrl).toBeDefined();
    expect(finalizeData.pdfUrl).toBeDefined();
    
    generatedFileUrls.docxUrl = finalizeData.docxUrl;
    generatedFileUrls.pdfUrl = finalizeData.pdfUrl;
    
    console.log(`✅ Successfully generated documents:`);
    console.log(`   - DOCX URL: ${finalizeData.docxUrl}`);
    console.log(`   - PDF URL: ${finalizeData.pdfUrl}`);
    
    // Verify URLs are valid
    expect(finalizeData.docxUrl).toMatch(/^https?:\/\//);
    expect(finalizeData.pdfUrl).toMatch(/^https?:\/\//);
  });

  test('Step 6: Verify files exist and have non-zero size', async ({ request }) => {
    console.log('🔍 Starting file verification...');
    
    // Verify DOCX file
    if (generatedFileUrls.docxUrl) {
      console.log('📄 Verifying DOCX file...');
      
      const docxFile = await helpers.downloadAndVerifyFile(generatedFileUrls.docxUrl);
      
      // Comprehensive DOCX validation
      expect(docxFile.size).toBeGreaterThan(testConfig.expectations.minFileSize);
      expect(docxFile.contentType).toContain('application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      
      // Additional size validation - DOCX files should be reasonably large
      expect(docxFile.size).toBeGreaterThan(5000); // At least 5KB for a meaningful DOCX
      
      console.log(`✅ DOCX file verification passed:`);
      console.log(`   - Size: ${docxFile.size} bytes`);
      console.log(`   - Content-Type: ${docxFile.contentType}`);
      
      // Verify file content is not just empty or corrupted
      const docxResponse = await request.get(generatedFileUrls.docxUrl);
      const docxBuffer = await docxResponse.body();
      expect(docxBuffer.length).toBe(docxFile.size);
      
      // DOCX files should start with PK (ZIP signature)
      const docxSignature = docxBuffer.slice(0, 2);
      expect(docxSignature.toString()).toBe('PK');
    }

    // Verify PDF file
    if (generatedFileUrls.pdfUrl) {
      console.log('📄 Verifying PDF file...');
      
      const pdfFile = await helpers.downloadAndVerifyFile(generatedFileUrls.pdfUrl);
      
      // Comprehensive PDF validation
      expect(pdfFile.size).toBeGreaterThan(testConfig.expectations.minFileSize);
      expect(pdfFile.contentType).toContain('application/pdf');
      
      // Additional size validation - PDF files should be reasonably large
      expect(pdfFile.size).toBeGreaterThan(3000); // At least 3KB for a meaningful PDF
      
      console.log(`✅ PDF file verification passed:`);
      console.log(`   - Size: ${pdfFile.size} bytes`);
      console.log(`   - Content-Type: ${pdfFile.contentType}`);
      
      // Verify file content is not just empty or corrupted
      const pdfResponse = await request.get(generatedFileUrls.pdfUrl);
      const pdfBuffer = await pdfResponse.body();
      expect(pdfBuffer.length).toBe(pdfFile.size);
      
      // PDF files should start with %PDF
      const pdfSignature = pdfBuffer.slice(0, 4);
      expect(pdfSignature.toString()).toBe('%PDF');
    }
    
    // Verify both files were generated successfully
    expect(generatedFileUrls.docxUrl).toBeDefined();
    expect(generatedFileUrls.pdfUrl).toBeDefined();
    
    console.log('✅ All file verifications completed successfully');
  });

  test('Step 7: Additional validation - Proposal data integrity', async ({ request }) => {
    console.log('🔍 Performing additional proposal data validation...');
    
    // Get proposal details to verify data integrity
    const proposalResponse = await request.get(`${testConfig.apiUrl}/api/proposals/${proposalId}`, {
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'X-API-Key': testConfig.testApiKey
      }
    });

    expect(proposalResponse.ok()).toBeTruthy();
    const proposalData = await proposalResponse.json();
    
    // Verify proposal structure
    expect(proposalData.id).toBe(proposalId);
    expect(proposalData.title).toBe(testConfig.proposalData.title);
    expect(proposalData.client.name).toBe(testConfig.proposalData.client.name);
    expect(proposalData.companyIds.duns).toBe(testConfig.proposalData.companyIds.duns);
    
    // Verify generated files are referenced
    expect(proposalData.docxUrl).toBeDefined();
    expect(proposalData.pdfUrl).toBeDefined();
    
    console.log('✅ Proposal data integrity validation passed');
  });

  test.afterAll(async ({ request }) => {
    console.log('🧹 Starting test cleanup...');
    
    try {
      await helpers.cleanupTestData(authToken, documentIds, templateId, proposalId);
      console.log('✅ Test cleanup completed successfully');
    } catch (error) {
      console.warn('⚠️ Test cleanup encountered errors:', error);
    }
  });
});
