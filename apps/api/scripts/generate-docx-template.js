#!/usr/bin/env node

import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, Table, TableRow, TableCell, WidthType, BorderStyle } from 'docx';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';

/**
 * Comprehensive DOCX Template Generator for Government Proposals
 * 
 * This script generates professional DOCX templates with all available
 * placeholder fields used in the AI Business Proposal tool.
 */

// Template configuration
const TEMPLATE_CONFIGS = {
  basic: {
    name: 'Basic Government Proposal Template',
    filename: 'basic-gov-proposal-template.docx',
    description: 'A streamlined template with essential fields'
  },
  detailed: {
    name: 'Detailed Government Proposal Template', 
    filename: 'detailed-gov-proposal-template.docx',
    description: 'A comprehensive template with all available fields'
  },
  compliance: {
    name: 'Compliance-Focused Proposal Template',
    filename: 'compliance-proposal-template.docx', 
    description: 'A template emphasizing compliance and regulatory requirements'
  }
};

// All available placeholder fields based on the system analysis
const PLACEHOLDER_FIELDS = {
  // Core proposal fields
  core: [
    { key: 'title', label: 'Proposal Title', required: true, example: 'Digital Transformation Initiative' },
    { key: 'overview', label: 'Executive Summary', required: true, example: 'Comprehensive overview of the proposed solution' },
    { key: 'scope', label: 'Project Scope', required: true, example: 'Detailed description of work to be performed' },
    { key: 'timeline', label: 'Project Timeline', required: true, example: '12 months with quarterly milestones' },
    { key: 'pricing', label: 'Cost Proposal', required: true, example: '$500,000 total project cost' },
    { key: 'compliance', label: 'Compliance Requirements', required: true, example: 'FISMA, FedRAMP, and NIST compliance' }
  ],

  // Client information
  client: [
    { key: 'client.name', label: 'Client Name', required: true, example: 'Department of Defense' },
    { key: 'client.email', label: 'Client Email', required: true, example: 'contact@dod.mil' },
    { key: 'client.phone', label: 'Client Phone', required: false, example: '(555) 123-4567' },
    { key: 'client.address', label: 'Client Address', required: false, example: '123 Pentagon Blvd, Washington DC' },
    { key: 'client.organization', label: 'Client Organization', required: false, example: 'DoD Office of CIO' }
  ],

  // Company identification
  companyIds: [
    { key: 'companyIds.duns', label: 'DUNS Number', required: true, example: '123456789' },
    { key: 'companyIds.cage', label: 'CAGE Code', required: true, example: 'ABC12' },
    { key: 'companyIds.naics', label: 'NAICS Code', required: true, example: '541511' },
    { key: 'companyIds.sam', label: 'SAM Registration', required: true, example: 'Active' }
  ],

  // Submission details
  submission: [
    { key: 'submission.deadline', label: 'Submission Deadline', required: true, example: '2024-03-15' },
    { key: 'submission.method', label: 'Submission Method', required: false, example: 'Electronic via SAM.gov' },
    { key: 'submission.requirements', label: 'Submission Requirements', required: false, example: 'Technical and cost proposals required' }
  ],

  // Signer information
  signer: [
    { key: 'signer.name', label: 'Signer Name', required: true, example: 'John Smith' },
    { key: 'signer.title', label: 'Signer Title', required: true, example: 'CEO' },
    { key: 'signer.signature', label: 'Digital Signature', required: false, example: 'Digital signature placeholder' }
  ],

  // Array fields
  arrays: [
    { key: 'objectives[]', label: 'Project Objectives', required: true, example: 'Objective 1, Objective 2, Objective 3' },
    { key: 'deliverables[]', label: 'Project Deliverables', required: true, example: 'Deliverable 1, Deliverable 2, Deliverable 3' },
    { key: 'pastPerformance[]', label: 'Past Performance', required: true, example: 'Project Alpha, Project Beta, Project Gamma' }
  ],

  // Custom fields (commonly used)
  custom: [
    { key: 'customFields.projectManager', label: 'Project Manager', required: false, example: 'Jane Doe' },
    { key: 'customFields.budgetApproval', label: 'Budget Approval Authority', required: false, example: 'CFO Approval Required' },
    { key: 'customFields.riskAssessment', label: 'Risk Assessment', required: false, example: 'Low to Medium Risk' },
    { key: 'customFields.technicalApproach', label: 'Technical Approach', required: false, example: 'Agile development methodology' },
    { key: 'customFields.teamQualifications', label: 'Team Qualifications', required: false, example: 'Certified professionals with 10+ years experience' },
    { key: 'customFields.implementationPlan', label: 'Implementation Plan', required: false, example: 'Phased rollout over 6 months' },
    { key: 'customFields.supportServices', label: 'Support Services', required: false, example: '24/7 technical support included' }
  ]
};

/**
 * Create a basic template with essential fields only
 */
function createBasicTemplate() {
  const doc = new Document({
    sections: [{
      properties: {},
      children: [
        // Title
        new Paragraph({
          children: [
            new TextRun({
              text: "{{title}}",
              bold: true,
              size: 32
            })
          ],
          heading: HeadingLevel.TITLE,
          alignment: AlignmentType.CENTER
        }),

        // Executive Summary
        new Paragraph({
          children: [
            new TextRun({
              text: "Executive Summary",
              bold: true,
              size: 24
            })
          ],
          heading: HeadingLevel.HEADING_1
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "{{overview}}",
              size: 20
            })
          ]
        }),

        // Client Information
        new Paragraph({
          children: [
            new TextRun({
              text: "Client Information",
              bold: true,
              size: 24
            })
          ],
          heading: HeadingLevel.HEADING_1
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "Client: {{client.name}}",
              size: 20
            })
          ]
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "Contact: {{client.email}}",
              size: 20
            })
          ]
        }),

        // Project Details
        new Paragraph({
          children: [
            new TextRun({
              text: "Project Details",
              bold: true,
              size: 24
            })
          ],
          heading: HeadingLevel.HEADING_1
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "Scope: {{scope}}",
              size: 20
            })
          ]
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "Timeline: {{timeline}}",
              size: 20
            })
          ]
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "Cost: {{pricing}}",
              size: 20
            })
          ]
        }),

        // Company Information
        new Paragraph({
          children: [
            new TextRun({
              text: "Company Information",
              bold: true,
              size: 24
            })
          ],
          heading: HeadingLevel.HEADING_1
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "DUNS: {{companyIds.duns}}",
              size: 20
            })
          ]
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "CAGE: {{companyIds.cage}}",
              size: 20
            })
          ]
        }),

        // Signature
        new Paragraph({
          children: [
            new TextRun({
              text: "Signature",
              bold: true,
              size: 24
            })
          ],
          heading: HeadingLevel.HEADING_1
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "Name: {{signer.name}}",
              size: 20
            })
          ]
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "Title: {{signer.title}}",
              size: 20
            })
          ]
        })
      ]
    }]
  });

  return doc;
}

/**
 * Create a detailed template with all available fields
 */
function createDetailedTemplate() {
  const doc = new Document({
    sections: [{
      properties: {},
      children: [
        // Title
        new Paragraph({
          children: [
            new TextRun({
              text: "{{title}}",
              bold: true,
              size: 32
            })
          ],
          heading: HeadingLevel.TITLE,
          alignment: AlignmentType.CENTER
        }),

        // Executive Summary
        new Paragraph({
          children: [
            new TextRun({
              text: "Executive Summary",
              bold: true,
              size: 24
            })
          ],
          heading: HeadingLevel.HEADING_1
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "{{overview}}",
              size: 20
            })
          ]
        }),

        // Client Information Section
        new Paragraph({
          children: [
            new TextRun({
              text: "Client Information",
              bold: true,
              size: 24
            })
          ],
          heading: HeadingLevel.HEADING_1
        }),
        ...PLACEHOLDER_FIELDS.client.map(field => 
          new Paragraph({
            children: [
              new TextRun({
                text: `${field.label}: {{${field.key}}}`,
                size: 20
              })
            ]
          })
        ),

        // Company Identification
        new Paragraph({
          children: [
            new TextRun({
              text: "Company Identification",
              bold: true,
              size: 24
            })
          ],
          heading: HeadingLevel.HEADING_1
        }),
        ...PLACEHOLDER_FIELDS.companyIds.map(field => 
          new Paragraph({
            children: [
              new TextRun({
                text: `${field.label}: {{${field.key}}}`,
                size: 20
              })
            ]
          })
        ),

        // Submission Details
        new Paragraph({
          children: [
            new TextRun({
              text: "Submission Details",
              bold: true,
              size: 24
            })
          ],
          heading: HeadingLevel.HEADING_1
        }),
        ...PLACEHOLDER_FIELDS.submission.map(field => 
          new Paragraph({
            children: [
              new TextRun({
                text: `${field.label}: {{${field.key}}}`,
                size: 20
              })
            ]
          })
        ),

        // Project Scope
        new Paragraph({
          children: [
            new TextRun({
              text: "Project Scope",
              bold: true,
              size: 24
            })
          ],
          heading: HeadingLevel.HEADING_1
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "{{scope}}",
              size: 20
            })
          ]
        }),

        // Objectives
        new Paragraph({
          children: [
            new TextRun({
              text: "Project Objectives",
              bold: true,
              size: 24
            })
          ],
          heading: HeadingLevel.HEADING_1
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "{{objectives[]}}",
              size: 20
            })
          ]
        }),

        // Deliverables
        new Paragraph({
          children: [
            new TextRun({
              text: "Project Deliverables",
              bold: true,
              size: 24
            })
          ],
          heading: HeadingLevel.HEADING_1
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "{{deliverables[]}}",
              size: 20
            })
          ]
        }),

        // Timeline
        new Paragraph({
          children: [
            new TextRun({
              text: "Project Timeline",
              bold: true,
              size: 24
            })
          ],
          heading: HeadingLevel.HEADING_1
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "{{timeline}}",
              size: 20
            })
          ]
        }),

        // Past Performance
        new Paragraph({
          children: [
            new TextRun({
              text: "Past Performance",
              bold: true,
              size: 24
            })
          ],
          heading: HeadingLevel.HEADING_1
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "{{pastPerformance[]}}",
              size: 20
            })
          ]
        }),

        // Pricing
        new Paragraph({
          children: [
            new TextRun({
              text: "Cost Proposal",
              bold: true,
              size: 24
            })
          ],
          heading: HeadingLevel.HEADING_1
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "{{pricing}}",
              size: 20
            })
          ]
        }),

        // Compliance
        new Paragraph({
          children: [
            new TextRun({
              text: "Compliance Requirements",
              bold: true,
              size: 24
            })
          ],
          heading: HeadingLevel.HEADING_1
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "{{compliance}}",
              size: 20
            })
          ]
        }),

        // Custom Fields
        new Paragraph({
          children: [
            new TextRun({
              text: "Additional Information",
              bold: true,
              size: 24
            })
          ],
          heading: HeadingLevel.HEADING_1
        }),
        ...PLACEHOLDER_FIELDS.custom.map(field => 
          new Paragraph({
            children: [
              new TextRun({
                text: `${field.label}: {{${field.key}}}`,
                size: 20
              })
            ]
          })
        ),

        // Signature Section
        new Paragraph({
          children: [
            new TextRun({
              text: "Signature",
              bold: true,
              size: 24
            })
          ],
          heading: HeadingLevel.HEADING_1
        }),
        ...PLACEHOLDER_FIELDS.signer.map(field => 
          new Paragraph({
            children: [
              new TextRun({
                text: `${field.label}: {{${field.key}}}`,
                size: 20
              })
            ]
          })
        )
      ]
    }]
  });

  return doc;
}

/**
 * Create a compliance-focused template
 */
function createComplianceTemplate() {
  const doc = new Document({
    sections: [{
      properties: {},
      children: [
        // Title
        new Paragraph({
          children: [
            new TextRun({
              text: "{{title}}",
              bold: true,
              size: 32
            })
          ],
          heading: HeadingLevel.TITLE,
          alignment: AlignmentType.CENTER
        }),

        // Compliance Statement
        new Paragraph({
          children: [
            new TextRun({
              text: "Compliance Statement",
              bold: true,
              size: 24
            })
          ],
          heading: HeadingLevel.HEADING_1
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "{{compliance}}",
              size: 20
            })
          ]
        }),

        // Company Credentials Table
        new Paragraph({
          children: [
            new TextRun({
              text: "Company Credentials",
              bold: true,
              size: 24
            })
          ],
          heading: HeadingLevel.HEADING_1
        }),
        new Table({
          width: {
            size: 100,
            type: WidthType.PERCENTAGE,
          },
          rows: [
            new TableRow({
              children: [
                new TableCell({
                  children: [new Paragraph({ children: [new TextRun({ text: "DUNS Number", bold: true })] })],
                  width: { size: 50, type: WidthType.PERCENTAGE }
                }),
                new TableCell({
                  children: [new Paragraph({ children: [new TextRun({ text: "{{companyIds.duns}}" })] })],
                  width: { size: 50, type: WidthType.PERCENTAGE }
                })
              ]
            }),
            new TableRow({
              children: [
                new TableCell({
                  children: [new Paragraph({ children: [new TextRun({ text: "CAGE Code", bold: true })] })]
                }),
                new TableCell({
                  children: [new Paragraph({ children: [new TextRun({ text: "{{companyIds.cage}}" })] })]
                })
              ]
            }),
            new TableRow({
              children: [
                new TableCell({
                  children: [new Paragraph({ children: [new TextRun({ text: "NAICS Code", bold: true })] })]
                }),
                new TableCell({
                  children: [new Paragraph({ children: [new TextRun({ text: "{{companyIds.naics}}" })] })]
                })
              ]
            }),
            new TableRow({
              children: [
                new TableCell({
                  children: [new Paragraph({ children: [new TextRun({ text: "SAM Registration", bold: true })] })]
                }),
                new TableCell({
                  children: [new Paragraph({ children: [new TextRun({ text: "{{companyIds.sam}}" })] })]
                })
              ]
            })
          ]
        }),

        // Executive Summary
        new Paragraph({
          children: [
            new TextRun({
              text: "Executive Summary",
              bold: true,
              size: 24
            })
          ],
          heading: HeadingLevel.HEADING_1
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "{{overview}}",
              size: 20
            })
          ]
        }),

        // Technical Approach
        new Paragraph({
          children: [
            new TextRun({
              text: "Technical Approach",
              bold: true,
              size: 24
            })
          ],
          heading: HeadingLevel.HEADING_1
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "{{customFields.technicalApproach}}",
              size: 20
            })
          ]
        }),

        // Risk Assessment
        new Paragraph({
          children: [
            new TextRun({
              text: "Risk Assessment",
              bold: true,
              size: 24
            })
          ],
          heading: HeadingLevel.HEADING_1
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "{{customFields.riskAssessment}}",
              size: 20
            })
          ]
        }),

        // Project Scope
        new Paragraph({
          children: [
            new TextRun({
              text: "Project Scope",
              bold: true,
              size: 24
            })
          ],
          heading: HeadingLevel.HEADING_1
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "{{scope}}",
              size: 20
            })
          ]
        }),

        // Timeline
        new Paragraph({
          children: [
            new TextRun({
              text: "Project Timeline",
              bold: true,
              size: 24
            })
          ],
          heading: HeadingLevel.HEADING_1
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "{{timeline}}",
              size: 20
            })
          ]
        }),

        // Implementation Plan
        new Paragraph({
          children: [
            new TextRun({
              text: "Implementation Plan",
              bold: true,
              size: 24
            })
          ],
          heading: HeadingLevel.HEADING_1
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "{{customFields.implementationPlan}}",
              size: 20
            })
          ]
        }),

        // Team Qualifications
        new Paragraph({
          children: [
            new TextRun({
              text: "Team Qualifications",
              bold: true,
              size: 24
            })
          ],
          heading: HeadingLevel.HEADING_1
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "{{customFields.teamQualifications}}",
              size: 20
            })
          ]
        }),

        // Past Performance
        new Paragraph({
          children: [
            new TextRun({
              text: "Past Performance",
              bold: true,
              size: 24
            })
          ],
          heading: HeadingLevel.HEADING_1
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "{{pastPerformance[]}}",
              size: 20
            })
          ]
        }),

        // Cost Proposal
        new Paragraph({
          children: [
            new TextRun({
              text: "Cost Proposal",
              bold: true,
              size: 24
            })
          ],
          heading: HeadingLevel.HEADING_1
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "{{pricing}}",
              size: 20
            })
          ]
        }),

        // Support Services
        new Paragraph({
          children: [
            new TextRun({
              text: "Support Services",
              bold: true,
              size: 24
            })
          ],
          heading: HeadingLevel.HEADING_1
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "{{customFields.supportServices}}",
              size: 20
            })
          ]
        }),

        // Signature
        new Paragraph({
          children: [
            new TextRun({
              text: "Authorized Signature",
              bold: true,
              size: 24
            })
          ],
          heading: HeadingLevel.HEADING_1
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "Name: {{signer.name}}",
              size: 20
            })
          ]
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "Title: {{signer.title}}",
              size: 20
            })
          ]
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "Signature: {{signer.signature}}",
              size: 20
            })
          ]
        })
      ]
    }]
  });

  return doc;
}

/**
 * Generate template files
 */
async function generateTemplates() {
  const outputDir = 'generated-templates';
  
  // Create output directory if it doesn't exist
  if (!existsSync(outputDir)) {
    mkdirSync(outputDir, { recursive: true });
  }

  console.log('🚀 Generating DOCX Templates...\n');

  // Generate basic template
  console.log('📄 Generating Basic Template...');
  const basicDoc = createBasicTemplate();
  const basicBuffer = await Packer.toBuffer(basicDoc);
  const basicPath = join(outputDir, TEMPLATE_CONFIGS.basic.filename);
  writeFileSync(basicPath, basicBuffer);
  console.log(`✅ Created: ${basicPath}`);

  // Generate detailed template
  console.log('📄 Generating Detailed Template...');
  const detailedDoc = createDetailedTemplate();
  const detailedBuffer = await Packer.toBuffer(detailedDoc);
  const detailedPath = join(outputDir, TEMPLATE_CONFIGS.detailed.filename);
  writeFileSync(detailedPath, detailedBuffer);
  console.log(`✅ Created: ${detailedPath}`);

  // Generate compliance template
  console.log('📄 Generating Compliance Template...');
  const complianceDoc = createComplianceTemplate();
  const complianceBuffer = await Packer.toBuffer(complianceDoc);
  const compliancePath = join(outputDir, TEMPLATE_CONFIGS.compliance.filename);
  writeFileSync(compliancePath, complianceBuffer);
  console.log(`✅ Created: ${compliancePath}`);

  // Generate placeholder reference
  console.log('📄 Generating Placeholder Reference...');
  generatePlaceholderReference(outputDir);

  console.log('\n🎉 All templates generated successfully!');
  console.log(`📁 Templates saved to: ${outputDir}/`);
  console.log('\n📋 Available Templates:');
  Object.values(TEMPLATE_CONFIGS).forEach(config => {
    console.log(`   • ${config.name}: ${config.description}`);
  });
}

/**
 * Generate a reference document with all available placeholders
 */
function generatePlaceholderReference(outputDir) {
  const referenceContent = `# DOCX Template Placeholder Reference

This document lists all available placeholder fields for DOCX templates in the AI Business Proposal tool.

## Core Proposal Fields

${PLACEHOLDER_FIELDS.core.map(field => 
  `- **{{${field.key}}}** (${field.required ? 'Required' : 'Optional'}) - ${field.label}\n  Example: ${field.example}`
).join('\n')}

## Client Information Fields

${PLACEHOLDER_FIELDS.client.map(field => 
  `- **{{${field.key}}}** (${field.required ? 'Required' : 'Optional'}) - ${field.label}\n  Example: ${field.example}`
).join('\n')}

## Company Identification Fields

${PLACEHOLDER_FIELDS.companyIds.map(field => 
  `- **{{${field.key}}}** (${field.required ? 'Required' : 'Optional'}) - ${field.label}\n  Example: ${field.example}`
).join('\n')}

## Submission Fields

${PLACEHOLDER_FIELDS.submission.map(field => 
  `- **{{${field.key}}}** (${field.required ? 'Required' : 'Optional'}) - ${field.label}\n  Example: ${field.example}`
).join('\n')}

## Signer Fields

${PLACEHOLDER_FIELDS.signer.map(field => 
  `- **{{${field.key}}}** (${field.required ? 'Required' : 'Optional'}) - ${field.label}\n  Example: ${field.example}`
).join('\n')}

## Array Fields

${PLACEHOLDER_FIELDS.arrays.map(field => 
  `- **{{${field.key}}}** (${field.required ? 'Required' : 'Optional'}) - ${field.label}\n  Example: ${field.example}`
).join('\n')}

## Custom Fields

${PLACEHOLDER_FIELDS.custom.map(field => 
  `- **{{${field.key}}}** (${field.required ? 'Required' : 'Optional'}) - ${field.label}\n  Example: ${field.example}`
).join('\n')}

## Usage Notes

- Placeholders use double curly braces: \`{{field_name}}\`
- Array fields should contain comma-separated values
- Custom fields must be provided in the proposal's \`customFields\` object
- Required fields must have values for successful template processing
- All placeholders are case-sensitive

## Template Variants

1. **Basic Template**: Essential fields only, suitable for simple proposals
2. **Detailed Template**: All available fields, comprehensive coverage
3. **Compliance Template**: Focus on regulatory compliance and credentials

Generated on: ${new Date().toISOString()}
`;

  const referencePath = join(outputDir, 'placeholder-reference.md');
  writeFileSync(referencePath, referenceContent);
  console.log(`✅ Created: ${referencePath}`);
}

/**
 * Main execution
 */
async function main() {
  try {
    const args = process.argv.slice(2);
    
    if (args.includes('--help') || args.includes('-h')) {
      console.log(`
DOCX Template Generator for AI Business Proposal Tool

Usage: node generate-docx-template.js [options]

Options:
  --help, -h     Show this help message
  --basic        Generate only basic template
  --detailed     Generate only detailed template  
  --compliance   Generate only compliance template
  --all          Generate all templates (default)

Examples:
  node generate-docx-template.js                    # Generate all templates
  node generate-docx-template.js --basic            # Generate basic template only
  node generate-docx-template.js --detailed --compliance  # Generate specific templates
      `);
      return;
    }

    if (args.includes('--basic')) {
      console.log('📄 Generating Basic Template only...');
      const basicDoc = createBasicTemplate();
      const basicBuffer = await Packer.toBuffer(basicDoc);
      writeFileSync(TEMPLATE_CONFIGS.basic.filename, basicBuffer);
      console.log(`✅ Created: ${TEMPLATE_CONFIGS.basic.filename}`);
      return;
    }

    if (args.includes('--detailed')) {
      console.log('📄 Generating Detailed Template only...');
      const detailedDoc = createDetailedTemplate();
      const detailedBuffer = await Packer.toBuffer(detailedDoc);
      writeFileSync(TEMPLATE_CONFIGS.detailed.filename, detailedBuffer);
      console.log(`✅ Created: ${TEMPLATE_CONFIGS.detailed.filename}`);
      return;
    }

    if (args.includes('--compliance')) {
      console.log('📄 Generating Compliance Template only...');
      const complianceDoc = createComplianceTemplate();
      const complianceBuffer = await Packer.toBuffer(complianceDoc);
      writeFileSync(TEMPLATE_CONFIGS.compliance.filename, complianceBuffer);
      console.log(`✅ Created: ${TEMPLATE_CONFIGS.compliance.filename}`);
      return;
    }

    // Default: generate all templates
    await generateTemplates();
    
  } catch (error) {
    console.error('❌ Error generating templates:', error);
    process.exit(1);
  }
}

// Run the script
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { createBasicTemplate, createDetailedTemplate, createComplianceTemplate, PLACEHOLDER_FIELDS };
