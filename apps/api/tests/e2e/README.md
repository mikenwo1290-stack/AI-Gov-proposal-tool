# Comprehensive Workflow E2E Test

This directory contains a comprehensive end-to-end test that validates the complete proposal generation workflow.

## Test Overview

The `comprehensive-workflow.spec.ts` test covers the entire proposal generation process:

1. **Upload and Ingest Sample Proposals** - Uploads two sample PDF proposals and ingests them into the system
2. **Upload DOCX Template** - Uploads a DOCX template with placeholders for proposal generation
3. **Create Proposal Draft** - Generates a proposal draft from a user brief using AI
4. **Validate Placeholder Coverage** - Ensures 100% placeholder coverage in the template
5. **Generate DOCX and PDF** - Creates final DOCX and PDF documents
6. **Verify File Integrity** - Confirms generated files exist and have non-zero size
7. **Additional Validation** - Performs data integrity checks

## Test Features

### Comprehensive Coverage
- Tests the complete end-to-end workflow
- Validates each step with detailed assertions
- Includes error handling and retry logic
- Provides detailed logging for debugging

### Robust File Verification
- Downloads and verifies generated files
- Checks file size and content type
- Validates file signatures (DOCX starts with "PK", PDF starts with "%PDF")
- Ensures files are not empty or corrupted

### Enhanced Error Handling
- Retry logic for network operations
- Comprehensive error messages
- Graceful cleanup on test failure
- Detailed logging for troubleshooting

### Placeholder Validation
- Verifies 100% placeholder coverage
- Checks for critical field mappings
- Validates template structure
- Reports missing fields

## Prerequisites

### Services Running
- API server on port 3001
- Web server on port 3000
- Database connection established
- Worker service for document processing

### Test Data
- Test user account (`test@example.com`)
- Sample proposal files in `tests/fixtures/`
- DOCX template with placeholders
- Valid API key for authentication

## Running the Test

### Using Playwright CLI
```bash
# Run the comprehensive test
npx playwright test tests/e2e/comprehensive-workflow.spec.ts

# Run with specific browser
npx playwright test tests/e2e/comprehensive-workflow.spec.ts --project=chromium

# Run with detailed output
npx playwright test tests/e2e/comprehensive-workflow.spec.ts --reporter=list,html
```

### Using the Test Runner Script
```bash
# Run with the provided script
node scripts/run-comprehensive-test.js
```

### Environment Variables
```bash
# Optional: Override default URLs
export API_URL=http://localhost:3001
export WEB_URL=http://localhost:3000

# Run the test
npx playwright test tests/e2e/comprehensive-workflow.spec.ts
```

## Test Configuration

The test uses configuration from `test-config.ts`:

- **Service URLs**: API and Web server endpoints
- **Test User**: Authentication credentials
- **Timeouts**: Various operation timeouts
- **Expectations**: Minimum values for validation
- **Sample Data**: Test brief and proposal data

## Expected Results

### Successful Test Run
- ✅ All 7 test steps pass
- ✅ Files generated with proper size and format
- ✅ 100% placeholder coverage achieved
- ✅ Clean test data cleanup

### Test Output
```
🚀 Starting comprehensive workflow test setup...
✅ Authentication successful
📄 Starting sample proposal upload and ingestion...
✅ Successfully uploaded and ingested 2 sample proposals
📋 Starting template upload...
✅ Successfully uploaded template with ID: [template-id]
✍️ Starting proposal draft creation...
✅ Successfully created proposal draft
🔍 Starting placeholder coverage validation...
✅ Placeholder coverage validation passed: 100%
📄 Starting document generation...
✅ Successfully generated documents: DOCX and PDF
🔍 Starting file verification...
✅ All file verifications completed successfully
🔍 Performing additional proposal data validation...
✅ Proposal data integrity validation passed
🧹 Starting test cleanup...
✅ Test cleanup completed successfully
```

## Troubleshooting

### Common Issues

1. **Authentication Failures**
   - Verify test user exists in database
   - Check API key configuration
   - Ensure auth service is running

2. **File Upload Issues**
   - Check file permissions
   - Verify fixture files exist
   - Ensure upload service is running

3. **Document Generation Failures**
   - Check worker service status
   - Verify template processing
   - Ensure AI service is available

4. **File Verification Failures**
   - Check file storage configuration
   - Verify download URLs
   - Ensure files are properly generated

### Debug Mode
```bash
# Run with debug output
DEBUG=pw:api npx playwright test tests/e2e/comprehensive-workflow.spec.ts

# Run with trace
npx playwright test tests/e2e/comprehensive-workflow.spec.ts --trace=on
```

## Test Data Cleanup

The test automatically cleans up:
- Uploaded documents
- Generated templates
- Created proposals
- Temporary files

Manual cleanup may be needed if the test fails during execution.

## Contributing

When modifying this test:
1. Maintain comprehensive coverage
2. Add detailed logging
3. Include error handling
4. Update documentation
5. Test cleanup procedures

## Related Files

- `test-helpers.ts` - Helper functions for API operations
- `test-config.ts` - Test configuration and data
- `global-setup.ts` - Test environment setup
- `global-teardown.ts` - Test environment cleanup
- `playwright.config.ts` - Playwright configuration
