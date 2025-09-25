#!/usr/bin/env node

/**
 * Test Runner for Comprehensive Workflow E2E Test
 * 
 * This script runs the comprehensive workflow test with proper environment setup
 * and provides detailed output for debugging and monitoring.
 */

import { execSync } from 'child_process';
import path from 'path';

const testFile = 'tests/e2e/comprehensive-workflow.spec.ts';
const playwrightConfig = 'playwright.config.ts';

console.log('🚀 Starting Comprehensive Workflow E2E Test...');
console.log('===============================================');

// Set environment variables for test
process.env.NODE_ENV = 'test';
process.env.API_URL = process.env.API_URL || 'http://localhost:3001';
process.env.WEB_URL = process.env.WEB_URL || 'http://localhost:3000';

console.log(`📋 Test Configuration:`);
console.log(`   - API URL: ${process.env.API_URL}`);
console.log(`   - Web URL: ${process.env.WEB_URL}`);
console.log(`   - Test File: ${testFile}`);
console.log(`   - Config File: ${playwrightConfig}`);
console.log('');

try {
  // Run the specific test
  const command = `npx playwright test ${testFile} --config=${playwrightConfig} --reporter=list,html`;
  
  console.log(`🔧 Executing command: ${command}`);
  console.log('');
  
  execSync(command, { 
    stdio: 'inherit',
    cwd: process.cwd(),
    env: { ...process.env }
  });
  
  console.log('');
  console.log('✅ Comprehensive Workflow E2E Test completed successfully!');
  console.log('📊 Check test-results/ directory for detailed reports');
  
} catch (error) {
  console.error('');
  console.error('❌ Test execution failed:');
  console.error(error.message);
  console.error('');
  console.error('🔍 Troubleshooting tips:');
  console.error('   1. Ensure API server is running on port 3001');
  console.error('   2. Ensure Web server is running on port 3000');
  console.error('   3. Check database connection');
  console.error('   4. Verify test fixtures exist');
  console.error('   5. Check API authentication setup');
  process.exit(1);
}
