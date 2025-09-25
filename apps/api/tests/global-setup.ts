import { chromium, FullConfig } from '@playwright/test';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function globalSetup(config: FullConfig) {
  console.log('🚀 Starting global test setup...');

  // Ensure database is ready
  try {
    await prisma.$connect();
    console.log('✅ Database connection established');
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    throw error;
  }

  // Create test user if it doesn't exist
  try {
    const testUser = await prisma.user.upsert({
      where: { email: 'test@example.com' },
      update: {},
      create: {
        email: 'test@example.com',
        name: 'Test User',
        role: 'ADMIN',
        organization: 'Test Organization'
      }
    });
    console.log('✅ Test user created/verified:', testUser.email);
  } catch (error) {
    console.error('❌ Failed to create test user:', error);
    throw error;
  }

  // Create test instruction set if it doesn't exist
  try {
    const testInstructionSet = await prisma.instructionSet.upsert({
      where: { id: 'test-instruction-set' },
      update: {},
      create: {
        id: 'test-instruction-set',
        name: 'Test Instruction Set',
        systemPrompt: `You are an AI assistant specialized in creating government proposals. 
        Generate comprehensive, professional proposals that meet federal requirements and standards.
        Focus on technical excellence, compliance, and clear value propositions.`,
        guardrails: {
          content: [
            'Ensure all technical claims are accurate and verifiable',
            'Include proper compliance statements',
            'Use professional government contracting language'
          ],
          format: [
            'Follow standard proposal structure',
            'Include all required sections',
            'Use clear headings and organization'
          ],
          compliance: [
            'Include FISMA compliance statements',
            'Address security requirements',
            'Include proper certifications'
          ]
        },
        createdBy: 'test-user-id'
      }
    });
    console.log('✅ Test instruction set created/verified:', testInstructionSet.name);
  } catch (error) {
    console.error('❌ Failed to create test instruction set:', error);
    // Don't throw here as this might not be critical
  }

  // Wait for services to be ready
  console.log('⏳ Waiting for services to be ready...');
  
  // Check API health
  const apiUrl = process.env.API_URL || 'http://localhost:3001';
  let apiReady = false;
  let attempts = 0;
  const maxAttempts = 30;

  while (!apiReady && attempts < maxAttempts) {
    try {
      const response = await fetch(`${apiUrl}/health`);
      if (response.ok) {
        apiReady = true;
        console.log('✅ API service is ready');
      }
    } catch (error) {
      // Service not ready yet
    }
    
    if (!apiReady) {
      attempts++;
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }

  if (!apiReady) {
    throw new Error('API service failed to start within timeout');
  }

  // Check Web service
  const webUrl = process.env.WEB_URL || 'http://localhost:3000';
  let webReady = false;
  attempts = 0;

  while (!webReady && attempts < maxAttempts) {
    try {
      const response = await fetch(`${webUrl}/api/health`);
      if (response.ok) {
        webReady = true;
        console.log('✅ Web service is ready');
      }
    } catch (error) {
      // Service not ready yet
    }
    
    if (!webReady) {
      attempts++;
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }

  if (!webReady) {
    throw new Error('Web service failed to start within timeout');
  }

  console.log('✅ Global test setup completed successfully');
}

export default globalSetup;
