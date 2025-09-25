# DOCX Template Placeholder Reference

This document lists all available placeholder fields for DOCX templates in the AI Business Proposal tool.

## Core Proposal Fields

- **{{title}}** (Required) - Proposal Title
  Example: Digital Transformation Initiative
- **{{overview}}** (Required) - Executive Summary
  Example: Comprehensive overview of the proposed solution
- **{{scope}}** (Required) - Project Scope
  Example: Detailed description of work to be performed
- **{{timeline}}** (Required) - Project Timeline
  Example: 12 months with quarterly milestones
- **{{pricing}}** (Required) - Cost Proposal
  Example: $500,000 total project cost
- **{{compliance}}** (Required) - Compliance Requirements
  Example: FISMA, FedRAMP, and NIST compliance

## Client Information Fields

- **{{client.name}}** (Required) - Client Name
  Example: Department of Defense
- **{{client.email}}** (Required) - Client Email
  Example: contact@dod.mil
- **{{client.phone}}** (Optional) - Client Phone
  Example: (555) 123-4567
- **{{client.address}}** (Optional) - Client Address
  Example: 123 Pentagon Blvd, Washington DC
- **{{client.organization}}** (Optional) - Client Organization
  Example: DoD Office of CIO

## Company Identification Fields

- **{{companyIds.duns}}** (Required) - DUNS Number
  Example: 123456789
- **{{companyIds.cage}}** (Required) - CAGE Code
  Example: ABC12
- **{{companyIds.naics}}** (Required) - NAICS Code
  Example: 541511
- **{{companyIds.sam}}** (Required) - SAM Registration
  Example: Active

## Submission Fields

- **{{submission.deadline}}** (Required) - Submission Deadline
  Example: 2024-03-15
- **{{submission.method}}** (Optional) - Submission Method
  Example: Electronic via SAM.gov
- **{{submission.requirements}}** (Optional) - Submission Requirements
  Example: Technical and cost proposals required

## Signer Fields

- **{{signer.name}}** (Required) - Signer Name
  Example: John Smith
- **{{signer.title}}** (Required) - Signer Title
  Example: CEO
- **{{signer.signature}}** (Optional) - Digital Signature
  Example: Digital signature placeholder

## Array Fields

- **{{objectives[]}}** (Required) - Project Objectives
  Example: Objective 1, Objective 2, Objective 3
- **{{deliverables[]}}** (Required) - Project Deliverables
  Example: Deliverable 1, Deliverable 2, Deliverable 3
- **{{pastPerformance[]}}** (Required) - Past Performance
  Example: Project Alpha, Project Beta, Project Gamma

## Custom Fields

- **{{customFields.projectManager}}** (Optional) - Project Manager
  Example: Jane Doe
- **{{customFields.budgetApproval}}** (Optional) - Budget Approval Authority
  Example: CFO Approval Required
- **{{customFields.riskAssessment}}** (Optional) - Risk Assessment
  Example: Low to Medium Risk
- **{{customFields.technicalApproach}}** (Optional) - Technical Approach
  Example: Agile development methodology
- **{{customFields.teamQualifications}}** (Optional) - Team Qualifications
  Example: Certified professionals with 10+ years experience
- **{{customFields.implementationPlan}}** (Optional) - Implementation Plan
  Example: Phased rollout over 6 months
- **{{customFields.supportServices}}** (Optional) - Support Services
  Example: 24/7 technical support included

## Usage Notes

- Placeholders use double curly braces: `{{field_name}}`
- Array fields should contain comma-separated values
- Custom fields must be provided in the proposal's `customFields` object
- Required fields must have values for successful template processing
- All placeholders are case-sensitive

## Template Variants

1. **Basic Template**: Essential fields only, suitable for simple proposals
2. **Detailed Template**: All available fields, comprehensive coverage
3. **Compliance Template**: Focus on regulatory compliance and credentials

Generated on: 2025-09-25T04:15:41.269Z
