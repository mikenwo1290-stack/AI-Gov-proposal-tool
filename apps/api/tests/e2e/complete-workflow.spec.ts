import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';
import { TestHelpers } from '../test-helpers';
import { testConfig } from '../test-config';

test.describe('Complete Proposal Workflow E2E', () => {
  let helpers: TestHelpers;
  let authToken: string;
  let documentIds: string[] = [];
  let templateId: string;
  let proposalId: string;

  test.beforeAll(async ({ request }) => {
    helpers = new TestHelpers(request);
    authToken = await helpers.authenticate();
  });

  test('Upload and ingest sample proposals', async ({ request }) => {
    // Read sample proposal files
    const proposal1Path = path.join(__dirname, '..', 'fixtures', 'sample-proposal-1.pdf.txt');
    const proposal2Path = path.join(__dirname, '..', 'fixtures', 'sample-proposal-2.pdf.txt');
    
    const proposal1Content = fs.readFileSync(proposal1Path, 'utf-8');
    const proposal2Content = fs.readFileSync(proposal2Path, 'utf-8');

    // Upload first sample proposal
    const docId1 = await helpers.uploadDocument('sample-proposal-1.pdf', proposal1Content, 'application/pdf', authToken);
    documentIds.push(docId1);

    // Upload second sample proposal
    const docId2 = await helpers.uploadDocument('sample-proposal-2.pdf', proposal2Content, 'application/pdf', authToken);
    documentIds.push(docId2);

    // Ingest both documents
    await helpers.ingestDocument(docId1, authToken);
    await helpers.ingestDocument(docId2, authToken);

    console.log('✅ Successfully uploaded and ingested 2 sample proposals');
  });

  test('Upload DOCX template with placeholders', async ({ request }) => {
    const templatePath = path.join(__dirname, '..', 'fixtures', 'proposal-template.docx.txt');
    const templateContent = fs.readFileSync(templatePath, 'utf-8');
    
    templateId = await helpers.uploadTemplate('proposal-template.docx', templateContent, authToken);

    // Verify template was uploaded successfully
    expect(templateId).toBeDefined();
    expect(templateId.length).toBeGreaterThan(0);
    
    console.log(`✅ Successfully uploaded template with ID: ${templateId}`);
  });

  test('Create proposal draft from brief', async ({ request }) => {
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

    // Create proposal draft
    const draftData = await helpers.createProposalDraft(
      testConfig.proposalData,
      instructionSetId,
      testConfig.sampleBrief,
      authToken
    );

    proposalId = draftData.proposalId;

    // Verify draft was created successfully
    expect(draftData.draft).toBeDefined();
    expect(draftData.draft.length).toBeGreaterThan(testConfig.expectations.minDraftLength);
    expect(draftData.tokensUsed).toBeGreaterThan(testConfig.expectations.minTokensUsed);
    expect(draftData.costCents).toBeGreaterThan(0);

    console.log(`✅ Successfully created proposal draft (${draftData.tokensUsed} tokens, $${draftData.costCents/100})`);
  });

  test('Validate placeholder coverage 100%', async ({ request }) => {
    const validationData = await helpers.validateProposalFields(
      proposalId,
      templateId,
      testConfig.proposalData,
      authToken
    );

    // Verify 100% coverage
    expect(validationData.coverage).toBe(testConfig.expectations.placeholderCoverage);
    expect(validationData.missingFields).toHaveLength(0);
    expect(validationData.validationResult.isValid).toBe(true);

    console.log(`✅ Placeholder coverage validation passed: ${validationData.coverage}%`);
  });

  test('Generate DOCX and PDF files', async ({ request }) => {
    const finalizeData = await helpers.finalizeProposal(
      proposalId,
      templateId,
      testConfig.proposalData,
      authToken
    );

    // Verify documents were generated
    expect(finalizeData.docxUrl).toBeDefined();
    expect(finalizeData.pdfUrl).toBeDefined();

    console.log(`✅ Successfully generated documents: DOCX and PDF`);
  });

  test('Verify generated files exist and have non-zero size', async ({ request }) => {
    // Get proposal details to access file URLs
    const proposalResponse = await request.get(`${testConfig.apiUrl}/api/proposals/${proposalId}`, {
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'X-API-Key': testConfig.testApiKey
      }
    });

    expect(proposalResponse.ok()).toBeTruthy();
    const proposalData = await proposalResponse.json();

    // Download and verify DOCX file
    if (proposalData.docxUrl) {
      const docxFile = await helpers.downloadAndVerifyFile(proposalData.docxUrl);
      expect(docxFile.size).toBeGreaterThan(testConfig.expectations.minFileSize);
      expect(docxFile.contentType).toContain('application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      
      console.log(`✅ DOCX file verified: ${docxFile.size} bytes`);
    }

    // Download and verify PDF file
    if (proposalData.pdfUrl) {
      const pdfFile = await helpers.downloadAndVerifyFile(proposalData.pdfUrl);
      expect(pdfFile.size).toBeGreaterThan(testConfig.expectations.minFileSize);
      expect(pdfFile.contentType).toContain('application/pdf');
      
      console.log(`✅ PDF file verified: ${pdfFile.size} bytes`);
    }
  });

  test('Cleanup test data', async ({ request }) => {
    await helpers.cleanupTestData(authToken, documentIds, templateId, proposalId);
    console.log('✅ Test cleanup completed');
  });
});
