/**
 * Standalone example demonstrating ProposalFieldValidator logic
 * This example doesn't require database or environment setup
 */

// Built-in field mappings (copied from the validator)
const BUILT_IN_FIELD_MAPPINGS = {
  // Client fields
  'client.*': 'client',
  'client.name': 'client',
  'client.email': 'client',
  'client.phone': 'client',
  'client.address': 'client',
  'client.organization': 'client',
  
  // Company IDs fields
  'companyIds.*': 'companyIds',
  'companyIds.duns': 'companyIds',
  'companyIds.cage': 'companyIds',
  'companyIds.naics': 'companyIds',
  'companyIds.sam': 'companyIds',
  
  // Submission fields
  'submission.*': 'submission',
  'submission.deadline': 'submission',
  'submission.method': 'submission',
  'submission.requirements': 'submission',
  
  // Signer fields
  'signer.*': 'signer',
  'signer.name': 'signer',
  'signer.title': 'signer',
  'signer.signature': 'signer',
  
  // Core proposal fields
  'title': 'title',
  'overview': 'overview',
  'objectives[]': 'objectives',
  'scope': 'scope',
  'timeline': 'timeline',
  'deliverables[]': 'deliverables',
  'pastPerformance[]': 'pastPerformance',
  'pricing': 'pricing',
  'compliance': 'compliance',
};

// Example proposal data
const exampleProposal = {
  id: 'proposal-123',
  title: 'Digital Infrastructure Modernization',
  client: {
    name: 'Department of Defense',
    email: 'contact@dod.gov',
    phone: '555-0123',
    address: 'Pentagon, Arlington, VA'
  },
  companyIds: {
    duns: '123456789',
    cage: 'ABC12',
    naics: '541511',
    sam: 'SAM123456'
  },
  submission: {
    deadline: '2024-12-31',
    method: 'electronic',
    requirements: ['FAR compliance', 'Section 508']
  },
  customFields: {
    'projectManager': 'John Smith',
    'budgetApproval': 'Pending',
    'riskAssessment': 'Low'
  },
  draft: 'This proposal outlines our approach to modernizing digital infrastructure...',
  status: 'DRAFT',
  templateId: 'template-456',
  createdBy: 'user-789',
  createdAt: new Date(),
  updatedAt: new Date()
};

// Example template placeholder keys
const examplePlaceholderKeys = [
  { key: 'title', path: ['title'], type: 'string', required: true },
  { key: 'client.name', path: ['client', 'name'], type: 'string', required: true },
  { key: 'client.email', path: ['client', 'email'], type: 'string', required: true },
  { key: 'companyIds.duns', path: ['companyIds', 'duns'], type: 'string', required: true },
  { key: 'submission.deadline', path: ['submission', 'deadline'], type: 'string', required: true },
  { key: 'overview', path: ['overview'], type: 'string', required: true },
  { key: 'objectives[]', path: ['objectives'], type: 'array', required: true },
  { key: 'scope', path: ['scope'], type: 'string', required: true },
  { key: 'timeline', path: ['timeline'], type: 'string', required: true },
  { key: 'deliverables[]', path: ['deliverables'], type: 'array', required: true },
  { key: 'pricing', path: ['pricing'], type: 'string', required: true },
  { key: 'compliance', path: ['compliance'], type: 'string', required: true },
  { key: 'customFields.projectManager', path: ['customFields', 'projectManager'], type: 'string', required: true },
  { key: 'customFields.budgetApproval', path: ['customFields', 'budgetApproval'], type: 'string', required: true },
  { key: 'customFields.riskAssessment', path: ['customFields', 'riskAssessment'], type: 'string', required: true },
  { key: 'customFields.missingField', path: ['customFields', 'missingField'], type: 'string', required: true }
];

function findBuiltInMapping(key) {
  // Direct match
  if (BUILT_IN_FIELD_MAPPINGS[key]) {
    return BUILT_IN_FIELD_MAPPINGS[key];
  }

  // Check for wildcard matches
  const keyParts = key.split('.');
  if (keyParts.length >= 2) {
    const wildcardKey = `${keyParts[0]}.*`;
    if (BUILT_IN_FIELD_MAPPINGS[wildcardKey]) {
      return BUILT_IN_FIELD_MAPPINGS[wildcardKey];
    }
  }

  return null;
}

function resolveBuiltInValue(mapping, proposalData) {
  // Handle array fields
  if (mapping.endsWith('[]')) {
    const baseField = mapping.slice(0, -2);
    return proposalData[baseField];
  }

  // Handle nested object fields
  if (mapping.includes('.')) {
    return getNestedValue(proposalData, mapping.split('.'));
  }

  // Handle direct fields
  return proposalData[mapping];
}

function getNestedValue(obj, path) {
  let current = obj;
  for (const key of path) {
    if (current && typeof current === 'object' && key in current) {
      current = current[key];
    } else {
      return undefined;
    }
  }
  return current;
}

function demonstrateValidator() {
  console.log('🔍 ProposalFieldValidator Demonstration\n');
  
  console.log('📋 Built-in Field Mappings:');
  console.log(JSON.stringify(BUILT_IN_FIELD_MAPPINGS, null, 2));
  console.log('\n');
  
  console.log('📄 Example Proposal Data:');
  console.log(JSON.stringify(exampleProposal, null, 2));
  console.log('\n');
  
  console.log('🏷️ Template Placeholder Keys:');
  console.log(JSON.stringify(examplePlaceholderKeys, null, 2));
  console.log('\n');
  
  // Simulate validation
  console.log('✅ Validation Results:');
  
  const missing = [];
  const filled = [];
  const customFieldsRequired = [];
  const warnings = [];
  
  for (const placeholderKey of examplePlaceholderKeys) {
    const key = placeholderKey.key;
    
    // Check if this is a built-in field
    const builtInMapping = findBuiltInMapping(key);
    
    if (builtInMapping) {
      // This is a built-in field, check if it exists in proposal data
      const value = resolveBuiltInValue(builtInMapping, exampleProposal);
      
      if (value === undefined || value === null) {
        missing.push(key);
      } else if (typeof value === 'string' && value.trim() === '') {
        warnings.push(`Built-in field '${key}' has empty value`);
        filled.push(key); // Still consider it filled, just with warning
      } else {
        filled.push(key);
      }
    } else {
      // This is not a built-in field, must be in customFields
      if (key.startsWith('customFields.')) {
        const customKey = key.substring('customFields.'.length);
        if (exampleProposal.customFields[customKey] !== undefined && exampleProposal.customFields[customKey] !== null) {
          filled.push(key);
        } else {
          customFieldsRequired.push(key);
        }
      } else {
        customFieldsRequired.push(key);
        warnings.push(`Placeholder '${key}' must be provided as customFields.${key}`);
      }
    }
  }
  
  const validationResult = {
    valid: missing.length === 0 && customFieldsRequired.length === 0,
    diff: {
      missing,
      filled,
      customFieldsRequired,
      warnings
    }
  };
  
  console.log(JSON.stringify(validationResult, null, 2));
  console.log('\n');
  
  console.log('📊 Summary:');
  console.log(`✅ Valid: ${validationResult.valid}`);
  console.log(`❌ Missing built-in fields: ${missing.length}`);
  console.log(`✅ Filled fields: ${filled.length}`);
  console.log(`🔧 Required custom fields: ${customFieldsRequired.length}`);
  console.log(`⚠️ Warnings: ${warnings.length}`);
  
  if (missing.length > 0) {
    console.log('\n❌ Missing built-in fields:');
    missing.forEach(field => console.log(`  - ${field}`));
  }
  
  if (customFieldsRequired.length > 0) {
    console.log('\n🔧 Required custom fields:');
    customFieldsRequired.forEach(field => console.log(`  - ${field}`));
  }
  
  if (warnings.length > 0) {
    console.log('\n⚠️ Warnings:');
    warnings.forEach(warning => console.log(`  - ${warning}`));
  }
  
  console.log('\n🎯 Key Features Demonstrated:');
  console.log('✅ Built-in field mapping (client.*, companyIds.*, etc.)');
  console.log('✅ Custom field validation (customFields.*)');
  console.log('✅ Diff generation (missing vs filled keys)');
  console.log('✅ Warning system for empty values');
  console.log('✅ Comprehensive validation before generation');
}

// Run demonstration
demonstrateValidator();
