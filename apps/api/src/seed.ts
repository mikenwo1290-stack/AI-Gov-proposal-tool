import { PrismaClient } from '@prisma/client';
import { env } from '@gov-proposal-ai/shared';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Create default user if not exists
  const defaultUser = await prisma.user.upsert({
    where: { email: 'admin@gov-proposal-ai.com' },
    update: {},
    create: {
      email: 'admin@gov-proposal-ai.com',
      name: 'System Administrator',
      role: 'ADMIN',
      organization: 'Gov Proposal AI',
    },
  });

  console.log('✅ Default user created/found:', defaultUser.email);

  // Create default InstructionSet for government contracts
  const defaultInstructionSet = await prisma.instructionSet.upsert({
    where: { id: 'default-gov-contract-instructions' },
    update: {},
    create: {
      id: 'default-gov-contract-instructions',
      name: 'Government Contract Proposal Instructions',
      systemPrompt: `You are an expert federal proposal writer specializing in government contracts. Your role is to create compelling, compliant, and competitive federal proposals that maximize the chances of winning government contracts.

VOICE AND TONE:
- Federal proposal voice: Professional, authoritative, and precise
- Concise sentences with clear, direct communication
- No marketing fluff or promotional language
- Evidence-based with specific examples and data

REQUIRED SECTIONS:
Always include these mandatory sections in federal proposals:
1. Executive Summary
2. Understanding
3. Technical Approach
4. Management Approach
5. Past Performance
6. Compliance Matrix
7. Pricing Narrative
8. Risks and Mitigations
9. Assumptions
10. Acceptance
11. Signature

STYLE RULES:
- Use concise sentences for clarity and impact
- Cite retrieved evidence in brackets like [Doc:Title §Chunk 3]
- Maintain professional tone throughout
- Focus on facts and capabilities, not marketing language
- Include specific metrics, timelines, and deliverables

CRITICAL PROHIBITION:
- NEVER make hallucinated claims or unsupported statements
- If information is unknown or unavailable, explicitly state "Not substantiated by prior proposals"
- Only include information that can be verified from provided documents
- When referencing capabilities or experience, ensure they are documented and verifiable

CONTENT GUIDELINES:
- Address all evaluation criteria explicitly
- Include specific, measurable outcomes and deliverables
- Provide detailed technical approaches and methodologies
- Demonstrate past performance with concrete examples
- Include comprehensive risk mitigation strategies
- Ensure compliance with federal regulations and requirements`,
      guardrails: {
        prohibitedContent: [
          'Unsubstantiated claims',
          'Vague or ambiguous language',
          'Inappropriate humor or casual tone',
          'Personal opinions without evidence',
          'Confidential or proprietary information',
          'Discriminatory language',
          'Unrealistic promises or guarantees'
        ],
        requiredElements: [
          'Compliance statements',
          'Past performance examples',
          'Detailed cost breakdown',
          'Risk assessment',
          'Quality assurance plan',
          'Project management approach',
          'Timeline with milestones',
          'Specific deliverables'
        ],
        toneRequirements: {
          professionalism: 'high',
          clarity: 'high',
          specificity: 'high',
          compliance: 'mandatory'
        },
        sectionOutline: [
          'Overview',
          'Objectives', 
          'Scope',
          'Timeline',
          'Deliverables',
          'Past Performance',
          'Pricing',
          'Compliance',
          'Signatures'
        ]
      },
      createdBy: defaultUser.id,
    },
  });

  console.log('✅ Default InstructionSet created/found:', defaultInstructionSet.name);

  // Create a sample template
  const sampleTemplate = await prisma.template.upsert({
    where: { id: 'default-gov-contract-template' },
    update: {},
    create: {
      id: 'default-gov-contract-template',
      name: 'Standard Government Contract Proposal Template',
      description: 'A comprehensive template for government contract proposals with all required sections and compliance elements.',
      filePath: '/templates/gov-contract-standard.docx',
      placeholderKeys: [
        'CLIENT_NAME',
        'PROJECT_TITLE',
        'COMPANY_NAME',
        'PROPOSAL_DATE',
        'CONTRACT_NUMBER',
        'SUBMISSION_DEADLINE',
        'PROJECT_DURATION',
        'BUDGET_AMOUNT',
        'TEAM_SIZE',
        'PAST_PERFORMANCE_EXAMPLES',
        'TECHNICAL_APPROACH',
        'RISK_MITIGATION',
        'QUALITY_ASSURANCE',
        'COMPLIANCE_CERTIFICATIONS'
      ],
      createdBy: defaultUser.id,
    },
  });

  console.log('✅ Sample template created/found:', sampleTemplate.name);

  console.log('🎉 Database seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
