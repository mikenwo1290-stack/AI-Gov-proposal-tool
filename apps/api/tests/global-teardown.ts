import { FullConfig } from '@playwright/test';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function globalTeardown(config: FullConfig) {
  console.log('🧹 Starting global test teardown...');

  try {
    // Clean up test data
    console.log('🗑️ Cleaning up test data...');

    // Delete test documents
    await prisma.document.deleteMany({
      where: {
        owner: {
          email: 'test@example.com'
        }
      }
    });
    console.log('✅ Test documents cleaned up');

    // Delete test templates
    await prisma.template.deleteMany({
      where: {
        creator: {
          email: 'test@example.com'
        }
      }
    });
    console.log('✅ Test templates cleaned up');

    // Delete test proposals
    await prisma.proposal.deleteMany({
      where: {
        creator: {
          email: 'test@example.com'
        }
      }
    });
    console.log('✅ Test proposals cleaned up');

    // Delete test instruction sets (except the persistent one)
    await prisma.instructionSet.deleteMany({
      where: {
        AND: [
          { creator: { email: 'test@example.com' } },
          { id: { not: 'test-instruction-set' } }
        ]
      }
    });
    console.log('✅ Test instruction sets cleaned up');

    // Delete test past performance data
    await prisma.pastPerformance.deleteMany({
      where: {
        document: {
          owner: {
            email: 'test@example.com'
          }
        }
      }
    });
    console.log('✅ Test past performance data cleaned up');

    // Close database connection
    await prisma.$disconnect();
    console.log('✅ Database connection closed');

  } catch (error) {
    console.error('❌ Error during teardown:', error);
    // Don't throw here as we want to ensure cleanup continues
  }

  console.log('✅ Global test teardown completed');
}

export default globalTeardown;
