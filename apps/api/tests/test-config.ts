export const testConfig = {
  // Service URLs
  apiUrl: process.env.API_URL || 'http://localhost:3001',
  webUrl: process.env.WEB_URL || 'http://localhost:3000',
  
  // Test User Credentials
  testUser: {
    email: 'test@example.com',
    password: 'testpassword123',
    name: 'Test User',
    role: 'ADMIN',
    organization: 'Test Organization'
  },
  
  // Test API Key
  testApiKey: 'test-api-key-for-e2e-tests',
  
  // Test Data
  sampleBrief: `
We need a comprehensive cloud migration solution for the Department of Defense. 
The project involves migrating legacy systems to AWS cloud infrastructure while 
maintaining security compliance with FISMA and FedRAMP requirements. 

Key requirements:
- Migrate 50+ legacy applications to AWS
- Implement zero-downtime migration strategy
- Ensure FISMA compliance throughout the process
- Provide 24/7 support during and after migration
- Complete migration within 12 months

Budget: $5,000,000
Timeline: 12 months
`,
  
  proposalData: {
    title: 'DoD Cloud Migration Services',
    client: {
      name: 'Department of Defense',
      email: 'procurement@dod.mil',
      phone: '(703) 555-0123',
      address: '1400 Defense Pentagon, Washington, DC 20301',
      organization: 'DoD Office of CIO'
    },
    companyIds: {
      duns: '123456789',
      cage: 'ABC12',
      naics: '541511',
      sam: 'Active'
    },
    submission: {
      deadline: '2024-06-15',
      method: 'Electronic via SAM.gov',
      requirements: 'Technical and cost proposals required'
    }
  },
  
  // Timeouts (in milliseconds)
  timeouts: {
    test: 30000,
    ingestion: 60000,
    fileGeneration: 30000,
    healthCheck: 120000
  },
  
  // Test File Paths
  fixtures: {
    sampleProposal1: './tests/fixtures/sample-proposal-1.pdf.txt',
    sampleProposal2: './tests/fixtures/sample-proposal-2.pdf.txt',
    template: './tests/fixtures/proposal-template.docx.txt'
  },
  
  // Expected Results
  expectations: {
    minDraftLength: 100,
    minTokensUsed: 100,
    placeholderCoverage: 100,
    minFileSize: 1000 // bytes
  }
};

export default testConfig;
