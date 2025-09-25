# DOCX Template Generation Scripts

This directory contains scripts for generating and managing DOCX templates for the AI Business Proposal tool.

## Scripts

### `generate-docx-template.ts`

A comprehensive script for generating professional DOCX templates with all available placeholder fields.

#### Features

- **Multiple Template Variants**: Basic, Detailed, and Compliance-focused templates
- **Complete Field Coverage**: All available placeholder fields from the system
- **Professional Formatting**: Proper headings, tables, and document structure
- **Command-line Interface**: Easy execution with various options
- **Placeholder Reference**: Generates documentation of all available fields

#### Usage

```bash
# Generate all templates
npm run generate:templates

# Generate specific templates
npm run generate:templates:basic
npm run generate:templates:detailed
npm run generate:templates:compliance

# Direct execution with options
tsx scripts/generate-docx-template.ts --help
tsx scripts/generate-docx-template.ts --basic
tsx scripts/generate-docx-template.ts --detailed --compliance
```

#### Template Variants

1. **Basic Template** (`basic-gov-proposal-template.docx`)
   - Essential fields only
   - Streamlined for simple proposals
   - Includes: title, overview, client info, project details, company info, signature

2. **Detailed Template** (`detailed-gov-proposal-template.docx`)
   - All available fields
   - Comprehensive coverage
   - Includes: all core fields, client info, company IDs, submission details, arrays, custom fields

3. **Compliance Template** (`compliance-proposal-template.docx`)
   - Focus on regulatory compliance
   - Professional table formatting for credentials
   - Emphasizes compliance, risk assessment, and regulatory requirements

#### Generated Files

The script creates a `generated-templates/` directory with:

- `basic-gov-proposal-template.docx` - Basic template
- `detailed-gov-proposal-template.docx` - Detailed template  
- `compliance-proposal-template.docx` - Compliance template
- `placeholder-reference.md` - Complete field reference documentation

#### Available Placeholder Fields

The script includes all placeholder fields used by the system:

**Core Fields:**
- `{{title}}` - Proposal title
- `{{overview}}` - Executive summary
- `{{scope}}` - Project scope
- `{{timeline}}` - Project timeline
- `{{pricing}}` - Cost proposal
- `{{compliance}}` - Compliance requirements

**Client Information:**
- `{{client.name}}` - Client name
- `{{client.email}}` - Client email
- `{{client.phone}}` - Client phone
- `{{client.address}}` - Client address
- `{{client.organization}}` - Client organization

**Company Identification:**
- `{{companyIds.duns}}` - DUNS number
- `{{companyIds.cage}}` - CAGE code
- `{{companyIds.naics}}` - NAICS code
- `{{companyIds.sam}}` - SAM registration

**Submission Details:**
- `{{submission.deadline}}` - Submission deadline
- `{{submission.method}}` - Submission method
- `{{submission.requirements}}` - Submission requirements

**Signer Information:**
- `{{signer.name}}` - Signer name
- `{{signer.title}}` - Signer title
- `{{signer.signature}}` - Digital signature

**Array Fields:**
- `{{objectives[]}}` - Project objectives
- `{{deliverables[]}}` - Project deliverables
- `{{pastPerformance[]}}` - Past performance

**Custom Fields:**
- `{{customFields.projectManager}}` - Project manager
- `{{customFields.budgetApproval}}` - Budget approval authority
- `{{customFields.riskAssessment}}` - Risk assessment
- `{{customFields.technicalApproach}}` - Technical approach
- `{{customFields.teamQualifications}}` - Team qualifications
- `{{customFields.implementationPlan}}` - Implementation plan
- `{{customFields.supportServices}}` - Support services

#### Integration with Template Engine

These templates are designed to work seamlessly with the existing template engine (`apps/api/src/utils/templateEngine.ts`) and proposal field validator (`apps/api/src/utils/proposalFieldValidator.ts`).

The templates use the same placeholder format and field mappings as the rest of the system, ensuring compatibility with:

- Template validation
- Field mapping
- Document generation
- PDF conversion

#### Dependencies

The script uses the following libraries (already included in the project):

- `docx` - DOCX document generation
- `tsx` - TypeScript execution
- `fs` - File system operations
- `path` - Path utilities

#### Examples

```bash
# Generate all templates with full output
npm run generate:templates

# Generate only basic template
npm run generate:templates:basic

# Generate compliance template for regulatory proposals
npm run generate:templates:compliance

# View help
tsx scripts/generate-docx-template.ts --help
```

#### Output

```
🚀 Generating DOCX Templates...

📄 Generating Basic Template...
✅ Created: generated-templates/basic-gov-proposal-template.docx

📄 Generating Detailed Template...
✅ Created: generated-templates/detailed-gov-proposal-template.docx

📄 Generating Compliance Template...
✅ Created: generated-templates/compliance-proposal-template.docx

📄 Generating Placeholder Reference...
✅ Created: generated-templates/placeholder-reference.md

🎉 All templates generated successfully!
📁 Templates saved to: generated-templates/

📋 Available Templates:
   • Basic Government Proposal Template: A streamlined template with essential fields
   • Detailed Government Proposal Template: A comprehensive template with all available fields
   • Compliance-Focused Proposal Template: A template emphasizing compliance and regulatory requirements
```

## Legacy Scripts

### `generate-template.js` (Legacy)

The original template generation script in `fixtures/generate-template.js` is kept for backward compatibility but is superseded by the new comprehensive script.

## Integration

These templates integrate with:

- **Template Engine**: `apps/api/src/utils/templateEngine.ts`
- **Field Validator**: `apps/api/src/utils/proposalFieldValidator.ts`
- **API Routes**: `apps/api/src/routes/index.ts`
- **Web Interface**: `apps/web/src/app/templates/page.tsx`

The generated templates can be uploaded through the web interface or used directly with the API endpoints for proposal generation.
