'use client'

import React, { useState } from 'react'
import { PageHeader } from '@/components/ui/page-header'
import { SectionCard } from '@/components/ui/section-card'
import { Stepper } from '@/components/ui/stepper'
import { FormRow } from '@/components/ui/form-row'
import { EmptyState } from '@/components/ui/empty-state'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { CoverageBadge } from '@/components/coverage-badge'
import { RegenerateSectionButton } from '@/components/regenerate-section-button'
import { FileDropzone } from '@/components/file-dropzone'
import { GuardrailsReportDisplay } from '@/components/guardrails-report-display'
import { 
  ChevronLeft, 
  ChevronRight, 
  Check, 
  FileText, 
  Upload, 
  Settings, 
  Brain, 
  FileDown,
  Download,
  Eye,
  RefreshCw
} from 'lucide-react'

interface ProposalData {
  // Step 1: Basics
  title: string
  client: string
  submissionDate: string
  companyIds: string[]
  
  // Step 2: Brief and attachments
  brief: string
  attachments: File[]
  
  // Step 3: Instruction set
  instructionSetId: string
  
  // Step 4: AI Draft
  sections: ProposalSection[]
  
  // Step 5: Template
  templateId: string
  placeholderMapping: Record<string, string>
  
  // Step 6: Generated documents
  generatedDocx?: string
  generatedPdf?: string
}

interface ProposalSection {
  id: string
  title: string
  content: string
  evidence: string[]
  isGenerating?: boolean
}

interface GuardrailsReport {
  violations: any[]
  summary: {
    total: number
    errors: number
    warnings: number
    suggestions: number
    critical: number
    high: number
    medium: number
    low: number
  }
  correctedContent: string
  appliedCorrections: number
  timestamp: Date
}

interface InstructionSet {
  id: string
  name: string
  description: string
}

interface Template {
  id: string
  name: string
  placeholders: string[]
}

const STEPS = [
  { id: 'basics', title: 'Basics', description: 'Basic proposal information' },
  { id: 'brief', title: 'Brief', description: 'Project brief and attachments' },
  { id: 'instructions', title: 'Instruction Set', description: 'AI generation instructions' },
  { id: 'draft', title: 'AI Draft', description: 'AI-generated content' },
  { id: 'template', title: 'Template', description: 'Document template' },
  { id: 'generate', title: 'Generate', description: 'Final documents' }
]

export default function NewProposalPage() {
  const [currentStep, setCurrentStep] = useState(0)
  const [proposalData, setProposalData] = useState<ProposalData>({
    title: '',
    client: '',
    submissionDate: '',
    companyIds: [],
    brief: '',
    attachments: [],
    instructionSetId: '',
    sections: [],
    templateId: '',
    placeholderMapping: {}
  })

  const [instructionSets] = useState<InstructionSet[]>([
    { id: '1', name: 'Government Proposal Standard', description: 'Standard instruction set for government proposals' },
    { id: '2', name: 'Technical Proposal', description: 'Technical-focused proposal instructions' },
    { id: '3', name: 'Commercial Proposal', description: 'Commercial proposal instructions' }
  ])

  const [templates] = useState<Template[]>([
    { id: '1', name: 'Standard Government Proposal', placeholders: ['company_name', 'project_title', 'budget_amount', 'timeline_months', 'contact_email'] },
    { id: '2', name: 'Technical Proposal Template', placeholders: ['company_name', 'technical_approach', 'team_qualifications', 'timeline', 'cost_breakdown'] },
    { id: '3', name: 'Commercial Proposal Template', placeholders: ['company_name', 'value_proposition', 'pricing', 'implementation_plan', 'support_services'] }
  ])

  const [isGeneratingDraft, setIsGeneratingDraft] = useState(false)
  const [isGeneratingDocuments, setIsGeneratingDocuments] = useState(false)
  const [guardrailsReport, setGuardrailsReport] = useState<GuardrailsReport | null>(null)

  const nextStep = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(currentStep + 1)
    }
  }

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1)
    }
  }

  const updateProposalData = (updates: Partial<ProposalData>) => {
    setProposalData(prev => ({ ...prev, ...updates }))
  }

  const generateDraft = async () => {
    setIsGeneratingDraft(true)
    
    // Simulate AI generation
    await new Promise(resolve => setTimeout(resolve, 3000))
    
    const generatedSections: ProposalSection[] = [
      {
        id: '1',
        title: 'Executive Summary',
        content: 'This proposal outlines our comprehensive approach to delivering the requested services. Our team brings extensive experience in government contracting and a proven track record of successful project delivery.',
        evidence: ['Past performance data', 'Team qualifications', 'Relevant certifications']
      },
      {
        id: '2',
        title: 'Technical Approach',
        content: 'Our technical approach leverages industry best practices and cutting-edge technologies to ensure optimal outcomes. We will implement a phased delivery model with regular checkpoints and stakeholder engagement.',
        evidence: ['Technical specifications', 'Implementation methodology', 'Quality assurance processes']
      },
      {
        id: '3',
        title: 'Project Management',
        content: 'Our project management methodology ensures timely delivery within budget constraints. We utilize agile methodologies combined with traditional project management principles.',
        evidence: ['Project management framework', 'Risk management plan', 'Communication protocols']
      },
      {
        id: '4',
        title: 'Team Qualifications',
        content: 'Our team consists of highly qualified professionals with relevant experience in government contracting. Each team member brings unique expertise and certifications.',
        evidence: ['Team resumes', 'Certifications', 'Past project experience']
      }
    ]
    
    updateProposalData({ sections: generatedSections })
    
    // Simulate guardrails report
    const mockGuardrailsReport: GuardrailsReport = {
      violations: [
        {
          type: 'warning',
          rule: 'Active Voice Enforcement',
          message: 'Passive voice detected: "was completed by our team"',
          position: { start: 45, end: 70 },
          originalText: 'was completed by our team',
          suggestedText: 'our team completed',
          severity: 'medium'
        },
        {
          type: 'suggestion',
          rule: 'FAR and DFARS Compliance',
          message: 'Consider adding compliance language',
          severity: 'low'
        }
      ],
      summary: {
        total: 2,
        errors: 0,
        warnings: 1,
        suggestions: 1,
        critical: 0,
        high: 0,
        medium: 1,
        low: 1
      },
      correctedContent: generatedSections.map(s => s.content).join('\n\n'),
      appliedCorrections: 1,
      timestamp: new Date()
    }
    
    setGuardrailsReport(mockGuardrailsReport)
    setIsGeneratingDraft(false)
  }

  const regenerateSection = async (sectionId: string) => {
    updateProposalData({
      sections: proposalData.sections.map(section => 
        section.id === sectionId 
          ? { ...section, isGenerating: true }
          : section
      )
    })
    
    // Simulate regeneration
    await new Promise(resolve => setTimeout(resolve, 2000))
    
    updateProposalData({
      sections: proposalData.sections.map(section => 
        section.id === sectionId 
          ? { 
              ...section, 
              content: section.content + ' [Regenerated content with updated information]',
              isGenerating: false 
            }
          : section
      )
    })
  }

  const generateDocuments = async () => {
    setIsGeneratingDocuments(true)
    
    // Simulate document generation
    await new Promise(resolve => setTimeout(resolve, 5000))
    
    updateProposalData({
      generatedDocx: 'proposal-draft.docx',
      generatedPdf: 'proposal-draft.pdf'
    })
    
    setIsGeneratingDocuments(false)
  }

  const selectedTemplate = templates.find(t => t.id === proposalData.templateId)
  const filledPlaceholders = Object.keys(proposalData.placeholderMapping).length
  const totalPlaceholders = selectedTemplate?.placeholders.length || 0

  const renderStepContent = () => {
    switch (currentStep) {
      case 0: // Basics
        return (
          <div className="space-y-6">
            <FormRow label="Proposal Title" required>
              <Input
                value={proposalData.title}
                onChange={(e) => updateProposalData({ title: e.target.value })}
                placeholder="Enter proposal title"
              />
            </FormRow>
            
            <FormRow label="Client/Agency" required>
              <Input
                value={proposalData.client}
                onChange={(e) => updateProposalData({ client: e.target.value })}
                placeholder="Enter client or agency name"
              />
            </FormRow>
            
            <FormRow label="Submission Date" required>
              <Input
                type="date"
                value={proposalData.submissionDate}
                onChange={(e) => updateProposalData({ submissionDate: e.target.value })}
              />
            </FormRow>
            
            <FormRow label="Company IDs" description="Comma-separated list of company identifiers">
              <Input
                value={proposalData.companyIds.join(', ')}
                onChange={(e) => updateProposalData({ companyIds: e.target.value.split(',').map(id => id.trim()) })}
                placeholder="Enter company IDs"
              />
            </FormRow>
          </div>
        )

      case 1: // Brief and attachments
        return (
          <div className="space-y-6">
            <FormRow label="Project Brief" required description="Detailed description of the project requirements and scope">
              <Textarea
                rows={8}
                value={proposalData.brief}
                onChange={(e) => updateProposalData({ brief: e.target.value })}
                placeholder="Enter project brief and requirements..."
              />
            </FormRow>
            
            <FormRow label="Additional Attachments" description="Upload supporting documents">
            <div className="space-y-4">
              <FileDropzone 
                onFilesAccepted={(files) => updateProposalData({ attachments: [...proposalData.attachments, ...files] })}
                accept={{
                  'application/pdf': ['.pdf'],
                  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx']
                }}
                maxFiles={10}
                maxSize={50 * 1024 * 1024}
              />
              
              {proposalData.attachments.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-medium">Uploaded Files</h4>
                  {proposalData.attachments.map((file, index) => (
                      <div key={index} className="flex items-center justify-between p-2 border border-border rounded">
                      <span className="text-sm">{file.name}</span>
                      <Button variant="destructive" size="sm">
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            </FormRow>
          </div>
        )

      case 2: // Instructions
        return (
          <div className="space-y-6">
            <FormRow label="Select Instruction Set" required description="Choose the instruction set for AI generation">
              <div className="space-y-3">
                {instructionSets.map((set) => (
                  <div 
                    key={set.id}
                    className={`p-4 border border-border rounded-lg cursor-pointer transition-colors ${
                      proposalData.instructionSetId === set.id 
                        ? 'border-primary bg-primary/5' 
                        : 'hover:bg-muted/50'
                    }`}
                    onClick={() => updateProposalData({ instructionSetId: set.id })}
                  >
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-medium">{set.name}</h3>
                          <p className="text-sm text-muted-foreground">{set.description}</p>
                        </div>
                        {proposalData.instructionSetId === set.id && (
                          <Check className="h-5 w-5 text-primary" />
                        )}
                      </div>
                  </div>
                ))}
              </div>
            </FormRow>
          </div>
        )

      case 3: // AI Draft
        return (
          <div className="space-y-6">
            {proposalData.sections.length === 0 ? (
              <EmptyState
                icon={<Brain className="h-12 w-12 text-muted-foreground" />}
                title="Generate AI Draft"
                description="Click the button below to generate proposal sections using AI"
                primaryAction={{
                  label: isGeneratingDraft ? 'Generating...' : 'Generate Draft',
                  onClick: generateDraft
                }}
              />
            ) : (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="h3">Generated Sections</h3>
                  <Button variant="outline" onClick={generateDraft} disabled={isGeneratingDraft}>
                    <RefreshCw className={`h-4 w-4 mr-2 ${isGeneratingDraft ? 'animate-spin' : ''}`} />
                    Regenerate All
                  </Button>
                </div>
                
                {proposalData.sections.map((section) => (
                  <SectionCard
                    key={section.id}
                    title={section.title}
                    headerActions={
                        <RegenerateSectionButton
                          onRegenerate={() => regenerateSection(section.id)}
                          isLoading={section.isGenerating}
                        />
                    }
                  >
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div>
                          <h4 className="font-medium mb-2">Generated Content</h4>
                          <Textarea
                            rows={8}
                            value={section.content}
                            onChange={(e) => updateProposalData({
                              sections: proposalData.sections.map(s => 
                                s.id === section.id ? { ...s, content: e.target.value } : s
                              )
                            })}
                          />
                        </div>
                        <div>
                          <h4 className="font-medium mb-2">Retrieved Evidence</h4>
                          <div className="space-y-2">
                            {section.evidence.map((item, index) => (
                              <div key={index} className="p-2 bg-muted rounded text-sm">
                                {item}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                  </SectionCard>
                ))}
                
                {/* Guardrails Report */}
                {guardrailsReport && (
                  <GuardrailsReportDisplay report={guardrailsReport} />
                )}
              </div>
            )}
          </div>
        )

      case 4: // Template
        return (
          <div className="space-y-6">
            <FormRow label="Select Template" required description="Choose a template for document generation">
              <div className="space-y-3">
                {templates.map((template) => (
                  <div 
                    key={template.id}
                    className={`p-4 border border-border rounded-lg cursor-pointer transition-colors ${
                      proposalData.templateId === template.id 
                        ? 'border-primary bg-primary/5' 
                        : 'hover:bg-muted/50'
                    }`}
                    onClick={() => updateProposalData({ templateId: template.id })}
                  >
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-medium">{template.name}</h3>
                          <p className="text-sm text-muted-foreground">
                            {template.placeholders.length} placeholders
                          </p>
                        </div>
                        {proposalData.templateId === template.id && (
                          <Check className="h-5 w-5 text-primary" />
                        )}
                      </div>
                  </div>
                ))}
              </div>
            </FormRow>
            
            {selectedTemplate && (
              <SectionCard
                title="Placeholder Mapping"
                subtitle={`${filledPlaceholders}/${totalPlaceholders} placeholders filled`}
                headerActions={
                  <CoverageBadge 
                    filled={filledPlaceholders} 
                    total={totalPlaceholders}
                  />
                }
              >
                <div className="space-y-3">
                  {selectedTemplate.placeholders.map((placeholder) => (
                    <div key={placeholder} className="flex items-center gap-4">
                      <div className="w-48">
                        <code className="bg-muted px-2 py-1 rounded text-sm">
                          {`{{${placeholder}}}`}
                        </code>
                      </div>
                      <div className="flex-1">
                        <Input
                          value={proposalData.placeholderMapping[placeholder] || ''}
                          onChange={(e) => updateProposalData({
                            placeholderMapping: {
                              ...proposalData.placeholderMapping,
                              [placeholder]: e.target.value
                            }
                          })}
                          placeholder={`Enter value for ${placeholder}`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </SectionCard>
            )}
          </div>
        )

      case 5: // Generate
        return (
          <div className="space-y-6">
              {!proposalData.generatedDocx ? (
              <EmptyState
                icon={<FileDown className="h-12 w-12 text-muted-foreground" />}
                title="Generate Documents"
                description="Generate DOCX and PDF versions of your proposal"
                primaryAction={{
                  label: isGeneratingDocuments ? 'Generating Documents...' : 'Generate Documents',
                  onClick: generateDocuments
                }}
              />
            ) : (
              <SectionCard
                title="Documents Generated Successfully"
                subtitle="Your proposal documents are ready for download"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-center gap-4">
                    <Button variant="outline">
                      <Eye className="h-4 w-4 mr-2" />
                      Preview DOCX
                    </Button>
                    <Button>
                      <Download className="h-4 w-4 mr-2" />
                      Download DOCX
                    </Button>
                    <Button>
                      <Download className="h-4 w-4 mr-2" />
                      Download PDF
                    </Button>
                  </div>
                  
                  <div className="text-center">
                    <Button variant="outline">
                      View in Folder
                    </Button>
                  </div>
                </div>
              </SectionCard>
              )}
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Create New Proposal"
        subtitle="Multi-step wizard to create AI-powered government proposals"
      />

      {/* Stepper */}
      <Stepper steps={STEPS} currentStep={currentStep + 1} />

      {/* Step Content */}
      <SectionCard
        title={STEPS[currentStep].title}
        subtitle={STEPS[currentStep].description}
      >
          {renderStepContent()}
      </SectionCard>

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          onClick={prevStep}
          disabled={currentStep === 0}
        >
          <ChevronLeft className="h-4 w-4 mr-2" />
          Previous
        </Button>
        
        <div className="flex gap-2">
          {currentStep < STEPS.length - 1 ? (
            <Button onClick={nextStep}>
              Next
              <ChevronRight className="h-4 w-4 ml-2" />
            </Button>
          ) : (
            <Button disabled={!proposalData.generatedDocx}>
              Complete Proposal
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
