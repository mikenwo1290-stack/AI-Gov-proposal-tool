# DOCX Template Validation Report

Generated on: 2025-09-25T04:21:31.008Z

## basic-gov-proposal-template.docx

**Summary:**
- Total placeholder occurrences: 11
- Unique placeholders: 11
- Validation errors: 0
- Warnings: 1

**⚠️ Warnings:**
- Missing recommended required fields: compliance, companyIds.naics, companyIds.sam, submission.deadline, objectives[], deliverables[], pastPerformance[]

**📋 Extracted Placeholders:**
- **{{title}}** (Required) ✅
  - Description: Proposal title
  - Occurrences: 1
  - Type: string

- **{{overview}}** (Required) ✅
  - Description: Executive summary
  - Occurrences: 1
  - Type: string

- **{{client.name}}** (Required) ✅
  - Description: Client name
  - Occurrences: 1
  - Type: string

- **{{client.email}}** (Required) ✅
  - Description: Client email
  - Occurrences: 1
  - Type: string

- **{{scope}}** (Required) ✅
  - Description: Project scope
  - Occurrences: 1
  - Type: string

- **{{timeline}}** (Required) ✅
  - Description: Project timeline
  - Occurrences: 1
  - Type: string

- **{{pricing}}** (Required) ✅
  - Description: Cost proposal
  - Occurrences: 1
  - Type: string

- **{{companyIds.duns}}** (Required) ✅
  - Description: DUNS number
  - Occurrences: 1
  - Type: string

- **{{companyIds.cage}}** (Required) ✅
  - Description: CAGE code
  - Occurrences: 1
  - Type: string

- **{{signer.name}}** (Required) ✅
  - Description: Signer name
  - Occurrences: 1
  - Type: string

- **{{signer.title}}** (Required) ✅
  - Description: Signer title
  - Occurrences: 1
  - Type: string

**📄 Text Content Preview:**
```
{{title}}

Executive Summary

{{overview}}

Client Information

Client: {{client.name}}

Contact: {{client.email}}

Project Details

Scope: {{scope}}

Timeline: {{timeline}}

Cost: {{pricing}}

Company Information

DUNS: {{companyIds.duns}}

CAGE: {{companyIds.cage}}

Signature

Name: {{signer.name}}

Title: {{signer.title}}


```

---

## detailed-gov-proposal-template.docx

**Summary:**
- Total placeholder occurrences: 31
- Unique placeholders: 31
- Validation errors: 0
- Warnings: 7

**⚠️ Warnings:**
- Custom field 'customFields.projectManager' - ensure it's provided in proposal data
- Custom field 'customFields.budgetApproval' - ensure it's provided in proposal data
- Custom field 'customFields.riskAssessment' - ensure it's provided in proposal data
- Custom field 'customFields.technicalApproach' - ensure it's provided in proposal data
- Custom field 'customFields.teamQualifications' - ensure it's provided in proposal data
- Custom field 'customFields.implementationPlan' - ensure it's provided in proposal data
- Custom field 'customFields.supportServices' - ensure it's provided in proposal data

**📋 Extracted Placeholders:**
- **{{title}}** (Required) ✅
  - Description: Proposal title
  - Occurrences: 1
  - Type: string

- **{{overview}}** (Required) ✅
  - Description: Executive summary
  - Occurrences: 1
  - Type: string

- **{{client.name}}** (Required) ✅
  - Description: Client name
  - Occurrences: 1
  - Type: string

- **{{client.email}}** (Required) ✅
  - Description: Client email
  - Occurrences: 1
  - Type: string

- **{{client.phone}}** (Optional) ✅
  - Description: Client phone
  - Occurrences: 1
  - Type: string

- **{{client.address}}** (Optional) ✅
  - Description: Client address
  - Occurrences: 1
  - Type: string

- **{{client.organization}}** (Optional) ✅
  - Description: Client organization
  - Occurrences: 1
  - Type: string

- **{{companyIds.duns}}** (Required) ✅
  - Description: DUNS number
  - Occurrences: 1
  - Type: string

- **{{companyIds.cage}}** (Required) ✅
  - Description: CAGE code
  - Occurrences: 1
  - Type: string

- **{{companyIds.naics}}** (Required) ✅
  - Description: NAICS code
  - Occurrences: 1
  - Type: string

- **{{companyIds.sam}}** (Required) ✅
  - Description: SAM registration
  - Occurrences: 1
  - Type: string

- **{{submission.deadline}}** (Required) ✅
  - Description: Submission deadline
  - Occurrences: 1
  - Type: string

- **{{submission.method}}** (Optional) ✅
  - Description: Submission method
  - Occurrences: 1
  - Type: string

- **{{submission.requirements}}** (Optional) ✅
  - Description: Submission requirements
  - Occurrences: 1
  - Type: string

- **{{scope}}** (Required) ✅
  - Description: Project scope
  - Occurrences: 1
  - Type: string

- **{{objectives[]}}** (Required) ✅
  - Description: Project objectives
  - Occurrences: 1
  - Type: array

- **{{deliverables[]}}** (Required) ✅
  - Description: Project deliverables
  - Occurrences: 1
  - Type: array

- **{{timeline}}** (Required) ✅
  - Description: Project timeline
  - Occurrences: 1
  - Type: string

- **{{pastPerformance[]}}** (Required) ✅
  - Description: Past performance
  - Occurrences: 1
  - Type: array

- **{{pricing}}** (Required) ✅
  - Description: Cost proposal
  - Occurrences: 1
  - Type: string

- **{{compliance}}** (Required) ✅
  - Description: Compliance requirements
  - Occurrences: 1
  - Type: string

- **{{customFields.projectManager}}** (Optional) ❓
  - Occurrences: 1
  - Type: string

- **{{customFields.budgetApproval}}** (Optional) ❓
  - Occurrences: 1
  - Type: string

- **{{customFields.riskAssessment}}** (Optional) ❓
  - Occurrences: 1
  - Type: string

- **{{customFields.technicalApproach}}** (Optional) ❓
  - Occurrences: 1
  - Type: string

- **{{customFields.teamQualifications}}** (Optional) ❓
  - Occurrences: 1
  - Type: string

- **{{customFields.implementationPlan}}** (Optional) ❓
  - Occurrences: 1
  - Type: string

- **{{customFields.supportServices}}** (Optional) ❓
  - Occurrences: 1
  - Type: string

- **{{signer.name}}** (Required) ✅
  - Description: Signer name
  - Occurrences: 1
  - Type: string

- **{{signer.title}}** (Required) ✅
  - Description: Signer title
  - Occurrences: 1
  - Type: string

- **{{signer.signature}}** (Optional) ✅
  - Description: Digital signature
  - Occurrences: 1
  - Type: string

**📄 Text Content Preview:**
```
{{title}}

Executive Summary

{{overview}}

Client Information

Client Name: {{client.name}}

Client Email: {{client.email}}

Client Phone: {{client.phone}}

Client Address: {{client.address}}

Client Organization: {{client.organization}}

Company Identification

DUNS Number: {{companyIds.duns}}

CAGE Code: {{companyIds.cage}}

NAICS Code: {{companyIds.naics}}

SAM Registration: {{companyIds.sam}}

Submission Details

Submission Deadline: {{submission.deadline}}

Submission Method: {{submission....
```

---

## compliance-proposal-template.docx

**Summary:**
- Total placeholder occurrences: 19
- Unique placeholders: 19
- Validation errors: 0
- Warnings: 6

**⚠️ Warnings:**
- Custom field 'customFields.technicalApproach' - ensure it's provided in proposal data
- Custom field 'customFields.riskAssessment' - ensure it's provided in proposal data
- Custom field 'customFields.implementationPlan' - ensure it's provided in proposal data
- Custom field 'customFields.teamQualifications' - ensure it's provided in proposal data
- Custom field 'customFields.supportServices' - ensure it's provided in proposal data
- Missing recommended required fields: client.name, client.email, submission.deadline, objectives[], deliverables[]

**📋 Extracted Placeholders:**
- **{{title}}** (Required) ✅
  - Description: Proposal title
  - Occurrences: 1
  - Type: string

- **{{compliance}}** (Required) ✅
  - Description: Compliance requirements
  - Occurrences: 1
  - Type: string

- **{{companyIds.duns}}** (Required) ✅
  - Description: DUNS number
  - Occurrences: 1
  - Type: string

- **{{companyIds.cage}}** (Required) ✅
  - Description: CAGE code
  - Occurrences: 1
  - Type: string

- **{{companyIds.naics}}** (Required) ✅
  - Description: NAICS code
  - Occurrences: 1
  - Type: string

- **{{companyIds.sam}}** (Required) ✅
  - Description: SAM registration
  - Occurrences: 1
  - Type: string

- **{{overview}}** (Required) ✅
  - Description: Executive summary
  - Occurrences: 1
  - Type: string

- **{{customFields.technicalApproach}}** (Optional) ❓
  - Occurrences: 1
  - Type: string

- **{{customFields.riskAssessment}}** (Optional) ❓
  - Occurrences: 1
  - Type: string

- **{{scope}}** (Required) ✅
  - Description: Project scope
  - Occurrences: 1
  - Type: string

- **{{timeline}}** (Required) ✅
  - Description: Project timeline
  - Occurrences: 1
  - Type: string

- **{{customFields.implementationPlan}}** (Optional) ❓
  - Occurrences: 1
  - Type: string

- **{{customFields.teamQualifications}}** (Optional) ❓
  - Occurrences: 1
  - Type: string

- **{{pastPerformance[]}}** (Required) ✅
  - Description: Past performance
  - Occurrences: 1
  - Type: array

- **{{pricing}}** (Required) ✅
  - Description: Cost proposal
  - Occurrences: 1
  - Type: string

- **{{customFields.supportServices}}** (Optional) ❓
  - Occurrences: 1
  - Type: string

- **{{signer.name}}** (Required) ✅
  - Description: Signer name
  - Occurrences: 1
  - Type: string

- **{{signer.title}}** (Required) ✅
  - Description: Signer title
  - Occurrences: 1
  - Type: string

- **{{signer.signature}}** (Optional) ✅
  - Description: Digital signature
  - Occurrences: 1
  - Type: string

**📄 Text Content Preview:**
```
{{title}}

Compliance Statement

{{compliance}}

Company Credentials

DUNS Number

{{companyIds.duns}}

CAGE Code

{{companyIds.cage}}

NAICS Code

{{companyIds.naics}}

SAM Registration

{{companyIds.sam}}

Executive Summary

{{overview}}

Technical Approach

{{customFields.technicalApproach}}

Risk Assessment

{{customFields.riskAssessment}}

Project Scope

{{scope}}

Project Timeline

{{timeline}}

Implementation Plan

{{customFields.implementationPlan}}

Team Qualifications

{{customFields.t...
```

---

## Summary

- **Total templates analyzed:** 3
- **Total unique placeholders found:** 31
- **Total validation errors:** 0
- **Total warnings:** 14

✅ **Templates are valid with minor warnings.**
