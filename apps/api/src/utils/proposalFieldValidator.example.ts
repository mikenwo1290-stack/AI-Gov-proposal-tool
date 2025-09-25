/**
 * Example usage of the ProposalFieldValidator
 * 
 * This demonstrates how the validator maps Proposal fields to template placeholders
 * and generates a diff of missing vs filled keys before generation.
 */

import { proposalFieldValidator, BUILT_IN_FIELD_MAPPINGS } from '../utils/proposalFieldValidator';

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

async function demonstrateValidator() {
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
  
  // Simulate validation (without actual database call)
  console.log('✅ Validation Results:');
  
  const missing: string[] = [];
  const filled: string[] = [];
  const customFieldsRequired: string[] = [];
  const warnings: string[] = [];
  
  for (const placeholderKey of examplePlaceholderKeys) {
    const key = placeholderKey.key;
    
    // Check if this is a built-in field
    let isBuiltIn = false;
    if (BUILT_IN_FIELD_MAPPINGS[key as keyof typeof BUILT_IN_FIELD_MAPPINGS]) {
      isBuiltIn = true;
    } else {
      // Check for wildcard matches
      const keyParts = key.split('.');
      if (keyParts.length >= 2) {
        const wildcardKey = `${keyParts[0]}.*`;
        if (BUILT_IN_FIELD_MAPPINGS[wildcardKey as keyof typeof BUILT_IN_FIELD_MAPPINGS]) {
          isBuiltIn = true;
        }
      }
    }
    
    if (isBuiltIn) {
      // This is a built-in field
      let value;
      if (key.endsWith('[]')) {
        const baseField = key.slice(0, -2);
        value = exampleProposal[baseField];
      } else if (key.includes('.')) {
        const path = key.split('.');
        value = path.reduce((obj, k) => obj?.[k], exampleProposal);
      } else {
        value = exampleProposal[key];
      }
      
      if (value === undefined || value === null) {
        missing.push(key);
      } else if (typeof value === 'string' && value.trim() === '') {
        warnings.push(`Built-in field '${key}' has empty value`);
        filled.push(key);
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
}

// Run demonstration
demonstrateValidator().catch(console.error);

export { exampleProposal, examplePlaceholderKeys, demonstrateValidator };
