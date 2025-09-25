'use client'

import React, { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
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
  { id: 'basics', title: 'Basics', icon: FileText },
  { id: 'brief', title: 'Brief & Attachments', icon: Upload },
  { id: 'instructions', title: 'Instructions', icon: Settings },
  { id: 'draft', title: 'AI Draft', icon: Brain },
  { id: 'template', title: 'Template', icon: FileDown },
  { id: 'generate', title: 'Generate', icon: Download }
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
            <div className="space-y-2">
              <Label htmlFor="title">Proposal Title</Label>
              <Input
                id="title"
                value={proposalData.title}
                onChange={(e) => updateProposalData({ title: e.target.value })}
                placeholder="Enter proposal title"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="client">Client/Agency</Label>
              <Input
                id="client"
                value={proposalData.client}
                onChange={(e) => updateProposalData({ client: e.target.value })}
                placeholder="Enter client or agency name"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="submissionDate">Submission Date</Label>
              <Input
                id="submissionDate"
                type="date"
                value={proposalData.submissionDate}
                onChange={(e) => updateProposalData({ submissionDate: e.target.value })}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="companyIds">Company IDs (comma-separated)</Label>
              <Input
                id="companyIds"
                value={proposalData.companyIds.join(', ')}
                onChange={(e) => updateProposalData({ companyIds: e.target.value.split(',').map(id => id.trim()) })}
                placeholder="Enter company IDs"
              />
            </div>
          </div>
        )

      case 1: // Brief and attachments
        return (
          <div className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="brief">Project Brief</Label>
              <Textarea
                id="brief"
                rows={8}
                value={proposalData.brief}
                onChange={(e) => updateProposalData({ brief: e.target.value })}
                placeholder="Enter project brief and requirements..."
              />
            </div>
            
            <div className="space-y-4">
              <Label>Additional Attachments</Label>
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
                    <div key={index} className="flex items-center justify-between p-2 border rounded">
                      <span className="text-sm">{file.name}</span>
                      <Button variant="destructive" size="sm">
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )

      case 2: // Instructions
        return (
          <div className="space-y-6">
            <div className="space-y-2">
              <Label>Select Instruction Set</Label>
              <div className="space-y-3">
                {instructionSets.map((set) => (
                  <Card 
                    key={set.id}
                    className={`cursor-pointer transition-colors ${
                      proposalData.instructionSetId === set.id 
                        ? 'border-primary bg-primary/5' 
                        : 'hover:bg-muted/50'
                    }`}
                    onClick={() => updateProposalData({ instructionSetId: set.id })}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-medium">{set.name}</h3>
                          <p className="text-sm text-muted-foreground">{set.description}</p>
                        </div>
                        {proposalData.instructionSetId === set.id && (
                          <Check className="h-5 w-5 text-primary" />
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        )

      case 3: // AI Draft
        return (
          <div className="space-y-6">
            {proposalData.sections.length === 0 ? (
              <div className="text-center py-8">
                <Brain className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold mb-2">Generate AI Draft</h3>
                <p className="text-muted-foreground mb-4">
                  Click the button below to generate proposal sections using AI
                </p>
                <Button onClick={generateDraft} disabled={isGeneratingDraft}>
                  {isGeneratingDraft ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Brain className="h-4 w-4 mr-2" />
                      Generate Draft
                    </>
                  )}
                </Button>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">Generated Sections</h3>
                  <Button variant="outline" onClick={generateDraft} disabled={isGeneratingDraft}>
                    <RefreshCw className={`h-4 w-4 mr-2 ${isGeneratingDraft ? 'animate-spin' : ''}`} />
                    Regenerate All
                  </Button>
                </div>
                
                {proposalData.sections.map((section) => (
                  <Card key={section.id}>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg">{section.title}</CardTitle>
                        <RegenerateSectionButton
                          onRegenerate={() => regenerateSection(section.id)}
                          isLoading={section.isGenerating}
                        />
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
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
                    </CardContent>
                  </Card>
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
            <div className="space-y-4">
              <Label>Select Template</Label>
              <div className="space-y-3">
                {templates.map((template) => (
                  <Card 
                    key={template.id}
                    className={`cursor-pointer transition-colors ${
                      proposalData.templateId === template.id 
                        ? 'border-primary bg-primary/5' 
                        : 'hover:bg-muted/50'
                    }`}
                    onClick={() => updateProposalData({ templateId: template.id })}
                  >
                    <CardContent className="p-4">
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
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
            
            {selectedTemplate && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">Placeholder Mapping</h3>
                  <CoverageBadge 
                    filled={filledPlaceholders} 
                    total={totalPlaceholders}
                  />
                </div>
                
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
              </div>
            )}
          </div>
        )

      case 5: // Generate
        return (
          <div className="space-y-6">
            <div className="text-center py-8">
              <FileDown className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">Generate Documents</h3>
              <p className="text-muted-foreground mb-4">
                Generate DOCX and PDF versions of your proposal
              </p>
              
              {!proposalData.generatedDocx ? (
                <Button onClick={generateDocuments} disabled={isGeneratingDocuments}>
                  {isGeneratingDocuments ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      Generating Documents...
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4 mr-2" />
                      Generate Documents
                    </>
                  )}
                </Button>
              ) : (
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
                  
                  <div className="text-sm text-muted-foreground">
                    Documents generated successfully!
                  </div>
                </div>
              )}
            </div>
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="container mx-auto py-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Create New Proposal</h1>
        <p className="text-muted-foreground mt-2">
          Multi-step wizard to create AI-powered government proposals
        </p>
      </div>

      {/* Progress Bar */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">
            Step {currentStep + 1} of {STEPS.length}
          </span>
          <span className="text-sm text-muted-foreground">
            {Math.round(((currentStep + 1) / STEPS.length) * 100)}% Complete
          </span>
        </div>
        <Progress value={((currentStep + 1) / STEPS.length) * 100} />
      </div>

      {/* Step Navigation */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {STEPS.map((step, index) => {
            const Icon = step.icon
            return (
              <div
                key={step.id}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${
                  index === currentStep
                    ? 'bg-primary text-primary-foreground'
                    : index < currentStep
                    ? 'bg-primary/20 text-primary'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="text-sm font-medium">{step.title}</span>
                {index < currentStep && <Check className="h-4 w-4" />}
              </div>
            )
          })}
        </div>
      </div>

      {/* Step Content */}
      <Card>
        <CardHeader>
          <CardTitle>{STEPS[currentStep].title}</CardTitle>
          <CardDescription>
            {currentStep === 0 && 'Enter basic proposal information'}
            {currentStep === 1 && 'Add project brief and attachments'}
            {currentStep === 2 && 'Select instruction set for AI generation'}
            {currentStep === 3 && 'Review and edit AI-generated content'}
            {currentStep === 4 && 'Choose template and map placeholders'}
            {currentStep === 5 && 'Generate final documents'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {renderStepContent()}
        </CardContent>
      </Card>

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
