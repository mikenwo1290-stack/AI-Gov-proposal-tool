# Proposal Field Validator

The ProposalFieldValidator provides comprehensive validation of proposal fields against template placeholders, ensuring all required data is present before document generation.

## Features

- **Built-in Field Mapping**: Maps common proposal fields to template placeholders
- **Custom Field Validation**: Requires unmapped placeholders to appear in `customFields`
- **Diff Generation**: Shows missing vs filled keys before generation
- **Audit Logging**: Saves validation results to AuditLog for tracking
- **Validation History**: Retrieves past validation results for a proposal

## Built-in Field Mappings

The validator recognizes these built-in field patterns:

### Client Fields
- `client.*` → Maps to proposal's `client` object
- `client.name`, `client.email`, `client.phone`, `client.address`, `client.organization`

### Company IDs
- `companyIds.*` → Maps to proposal's `companyIds` object  
- `companyIds.duns`, `companyIds.cage`, `companyIds.naics`, `companyIds.sam`

### Submission Fields
- `submission.*` → Maps to proposal's `submission` object
- `submission.deadline`, `submission.method`, `submission.requirements`

### Signer Fields
- `signer.*` → Maps to proposal's `signer` object
- `signer.name`, `signer.title`, `signer.signature`

### Core Proposal Fields
- `title` → Proposal title
- `overview` → Proposal overview/draft content
- `objectives[]` → Array of objectives
- `scope` → Project scope
- `timeline` → Project timeline
- `deliverables[]` → Array of deliverables
- `pastPerformance[]` → Array of past performance items
- `pricing` → Pricing information
- `compliance` → Compliance requirements

### Custom Fields
- `customFields.<key>` → Must be provided in proposal's `customFields` object

## API Endpoints

### Validate Proposal Fields
```http
POST /api/proposals/:proposalId/validate-fields
```

**Request Body:**
```json
{
  "templateId": "template-123",
  "actorId": "user-456"
}
```

**Response:**
```json
{
  "proposalId": "proposal-123",
  "templateId": "template-456",
  "validation": {
    "valid": false,
    "diff": {
      "missing": ["objectives[]", "scope", "timeline"],
      "filled": ["title", "client.name", "client.email"],
      "customFieldsRequired": ["customFields.projectManager"],
      "warnings": ["Built-in field 'pricing' has empty value"]
    },
    "auditLogId": "audit-789"
  }
}
```

### Get Validation History
```http
GET /api/proposals/:proposalId/validation-history
```

**Response:**
```json
{
  "proposalId": "proposal-123",
  "validationHistory": [
    {
      "id": "audit-789",
      "actorId": "user-456",
      "timestamp": "2024-01-15T10:30:00Z",
      "meta": {
        "templateId": "template-456",
        "validationResult": {
          "valid": false,
          "diff": { ... },
          "timestamp": "2024-01-15T10:30:00Z"
        }
      }
    }
  ]
}
```

## Usage Example

```typescript
import { proposalFieldValidator } from '../utils/proposalFieldValidator';

// Validate proposal fields against template
const result = await proposalFieldValidator.validateProposalFields(
  'template-123',
  proposalData,
  'user-456'
);

if (!result.valid) {
  console.log('Missing fields:', result.diff.missing);
  console.log('Required custom fields:', result.diff.customFieldsRequired);
  console.log('Warnings:', result.diff.warnings);
}

// Get validation history
const history = await proposalFieldValidator.getValidationHistory('proposal-123');
```

## Validation Logic

1. **Extract Template Placeholders**: Gets all placeholder keys from the template
2. **Check Built-in Mappings**: For each placeholder, checks if it matches a built-in field pattern
3. **Validate Built-in Fields**: Ensures required built-in fields exist in proposal data
4. **Validate Custom Fields**: Requires unmapped placeholders to be in `customFields`
5. **Generate Diff**: Creates a comprehensive diff of missing vs filled keys
6. **Audit Logging**: Saves validation results to AuditLog for tracking
7. **Return Results**: Provides validation status and detailed diff information

## Error Handling

- Template not found: Returns 404 error
- Proposal not found: Returns 404 error  
- Missing template ID: Returns 400 error
- Database errors: Logged but don't prevent validation from proceeding
- Audit log failures: Logged but don't affect validation results

## Integration Points

- **Template Engine**: Works with existing template placeholder extraction
- **Audit Log**: Integrates with existing audit logging system
- **Proposal Schema**: Validates against existing proposal data structure
- **API Routes**: Provides REST endpoints for validation operations
