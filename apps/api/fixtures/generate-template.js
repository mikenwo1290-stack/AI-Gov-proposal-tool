import { Document, Packer, Paragraph, TextRun } from 'docx'
import { writeFileSync } from 'fs'

async function createSampleTemplate() {
  const doc = new Document({
    sections: [{
      properties: {},
      children: [
        new Paragraph({
          children: [
            new TextRun({
              text: "Government Proposal Template",
              bold: true,
              size: 32
            })
          ]
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "Company: {{company_name}}",
              size: 24
            })
          ]
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "Project: {{project_title}}",
              size: 24
            })
          ]
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "Budget: ${{budget_amount}}",
              size: 24
            })
          ]
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "Timeline: {{timeline_months}} months",
              size: 24
            })
          ]
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "Contact: {{contact_email}}",
              size: 24
            })
          ]
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "Technical Approach: {{technical_approach}}",
              size: 20
            })
          ]
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "Team Qualifications: {{team_qualifications}}",
              size: 20
            })
          ]
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "Cost Breakdown: {{cost_breakdown}}",
              size: 20
            })
          ]
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "Implementation Plan: {{implementation_plan}}",
              size: 20
            })
          ]
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "Support Services: {{support_services}}",
              size: 20
            })
          ]
        })
      ]
    }]
  })

  const buffer = await Packer.toBuffer(doc)
  writeFileSync('sample-template.docx', buffer)
  console.log('Template created: sample-template.docx')
}

createSampleTemplate().catch(console.error)
