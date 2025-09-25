#!/usr/bin/env node

/**
 * Security Features Test Script
 * 
 * This script tests the file security implementation including:
 * - AES-256 filename encryption
 * - File sanitization
 * - MIME type validation
 * - File size validation
 */

import { FileEncryption, FileSanitizer } from './src/utils/fileSecurity';
import fs from 'fs/promises';
import path from 'path';

// Mock environment for testing
process.env.ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
process.env.MAX_FILE_SIZE_MB = '10';
process.env.ALLOWED_MIME_TYPES = 'application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document';
process.env.ENABLE_VIRUS_SCAN = 'false'; // Disable for testing
process.env.BYPASS_VIRUS_SCAN = 'true';

async function runSecurityTests() {
  console.log('🔒 Running Security Features Tests\n');

  // Test 1: Filename Encryption
  console.log('1. Testing Filename Encryption...');
  const testFilenames = [
    'sensitive-document.pdf',
    'contract-2024.docx',
    'proposal with spaces.pdf',
    'file-with-special-chars!@#.docx'
  ];

  for (const filename of testFilenames) {
    try {
      const encrypted = FileEncryption.encryptFilename(filename);
      const decrypted = FileEncryption.decryptFilename(encrypted);
      
      if (decrypted === filename) {
        console.log(`   ✅ ${filename} -> encrypted -> decrypted correctly`);
      } else {
        console.log(`   ❌ ${filename} -> encryption/decryption failed`);
      }
    } catch (error) {
      console.log(`   ❌ ${filename} -> error: ${error}`);
    }
  }

  // Test 2: Secure Filename Generation
  console.log('\n2. Testing Secure Filename Generation...');
  for (const filename of testFilenames) {
    try {
      const secureFilename = FileEncryption.generateSecureFilename(filename);
      console.log(`   ✅ ${filename} -> ${secureFilename}`);
    } catch (error) {
      console.log(`   ❌ ${filename} -> error: ${error}`);
    }
  }

  // Test 3: Filename Sanitization
  console.log('\n3. Testing Filename Sanitization...');
  const dangerousFilenames = [
    '../../../etc/passwd',
    'file<with>dangerous:chars',
    'file|with*pipes?and*stars',
    '.hidden-file',
    'file..with..double..dots'
  ];

  for (const filename of dangerousFilenames) {
    try {
      const sanitized = FileSanitizer.sanitizeFilename(filename);
      console.log(`   ✅ ${filename} -> ${sanitized}`);
    } catch (error) {
      console.log(`   ❌ ${filename} -> error: ${error}`);
    }
  }

  // Test 4: File Size Validation
  console.log('\n4. Testing File Size Validation...');
  const testSizes = [
    { size: 5 * 1024 * 1024, description: '5MB' },
    { size: 10 * 1024 * 1024, description: '10MB (limit)' },
    { size: 15 * 1024 * 1024, description: '15MB (over limit)' }
  ];

  for (const test of testSizes) {
    const result = FileSanitizer.validateFileSize(test.size);
    console.log(`   ${result.valid ? '✅' : '❌'} ${test.description}: ${result.message}`);
  }

  // Test 5: MIME Type Validation
  console.log('\n5. Testing MIME Type Validation...');
  const testMimeTypes = [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/msword',
    'text/plain',
    'image/jpeg',
    'application/zip'
  ];

  for (const mimeType of testMimeTypes) {
    const result = FileSanitizer.validateMimeType(mimeType);
    console.log(`   ${result.valid ? '✅' : '❌'} ${mimeType}: ${result.message}`);
  }

  // Test 6: Create Test File and Validate
  console.log('\n6. Testing Complete File Validation...');
  const testFilePath = path.join(__dirname, 'test-file.pdf');
  
  try {
    // Create a test file
    await fs.writeFile(testFilePath, 'This is a test PDF content');
    
    const validation = await FileSanitizer.validateFile(
      testFilePath,
      'test-file.pdf',
      'application/pdf',
      1024
    );
    
    console.log(`   ${validation.valid ? '✅' : '❌'} Complete validation: ${validation.valid ? 'PASSED' : 'FAILED'}`);
    if (!validation.valid) {
      console.log(`   Errors: ${validation.errors.join(', ')}`);
    }
    
    // Clean up test file
    await fs.unlink(testFilePath);
  } catch (error) {
    console.log(`   ❌ File validation test error: ${error}`);
  }

  console.log('\n🔒 Security Tests Complete!');
}

// Run tests if this script is executed directly
if (require.main === module) {
  runSecurityTests().catch(console.error);
}

export { runSecurityTests };
