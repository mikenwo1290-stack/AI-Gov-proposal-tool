'use client'

import React, { useState } from 'react'
import { FileDropzone } from '@/components/file-dropzone'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { CoverageBadge } from '@/components/coverage-badge'
import { TestFillDrawer } from '@/components/test-fill-drawer'
import { FileText, Upload, Eye, Download, AlertCircle, CheckCircle, TestTube } from 'lucide-react'

interface Placeholder {
  name: string
  type: 'text' | 'number' | 'date' | 'boolean'
  required: boolean
  description?: string
  example?: string
}

interface Template {
  id: string
  name: string
  fileName: string
  uploadedAt: Date
  placeholders: Placeholder[]
  testData: Record<string, string>
}

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([
    {
      id: '1',
      name: 'Standard Government Proposal',
      fileName: 'gov-proposal-template.docx',
      uploadedAt: new Date('2024-01-10'),
      placeholders: [
        { name: 'company_name', type: 'text', required: true, description: 'Company name', example: 'Acme Corp' },
        { name: 'project_title', type: 'text', required: true, description: 'Project title', example: 'Digital Transformation Initiative' },
        { name: 'budget_amount', type: 'number', required: true, description: 'Total budget', example: '$500,000' },
        { name: 'timeline_months', type: 'number', required: true, description: 'Project duration', example: '12' },
        { name: 'contact_email', type: 'text', required: true, description: 'Contact email', example: 'contact@acme.com' },
        { name: 'proposal_date', type: 'date', required: false, description: 'Proposal date', example: '2024-01-15' }
      ],
      testData: {
        company_name: 'Acme Corporation',
        project_title: 'Digital Transformation Initiative',
        budget_amount: '$500,000',
        timeline_months: '12',
        contact_email: 'contact@acme.com',
        proposal_date: '2024-01-15'
      }
    }
  ])

  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(templates[0])
  const [previewMode, setPreviewMode] = useState<'placeholders' | 'preview'>('placeholders')
  const [testFillOpen, setTestFillOpen] = useState(false)

  const handleTemplateUpload = (files: File[]) => {
    // Simulate template processing
    const newTemplate: Template = {
      id: `template-${Date.now()}`,
      name: files[0].name.replace('.docx', '').replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
      fileName: files[0].name,
      uploadedAt: new Date(),
      placeholders: [
        { name: 'company_name', type: 'text', required: true, description: 'Company name' },
        { name: 'project_title', type: 'text', required: true, description: 'Project title' },
        { name: 'budget_amount', type: 'number', required: true, description: 'Total budget' },
        { name: 'contact_email', type: 'text', required: true, description: 'Contact email' }
      ],
      testData: {}
    }
    
    setTemplates(prev => [newTemplate, ...prev])
    setSelectedTemplate(newTemplate)
  }

  const updateTestData = (placeholder: string, value: string) => {
    if (!selectedTemplate) return
    
    setSelectedTemplate({
      ...selectedTemplate,
      testData: {
        ...selectedTemplate.testData,
        [placeholder]: value
      }
    })
  }

  const filledPlaceholders = selectedTemplate ? 
    Object.keys(selectedTemplate.testData).filter(key => selectedTemplate.testData[key]).length : 0
  const totalPlaceholders = selectedTemplate ? selectedTemplate.placeholders.length : 0

  return (
    <div className="container mx-auto py-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Template Management</h1>
          <p className="text-muted-foreground mt-2">
            Upload and manage DOCX templates with placeholder detection
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-2xl font-bold">{templates.length}</div>
            <div className="text-sm text-muted-foreground">Templates</div>
          </div>
          {selectedTemplate && (
            <CoverageBadge 
              filled={filledPlaceholders} 
              total={totalPlaceholders}
            />
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Template Upload */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Upload Template
          </h2>
          <FileDropzone 
            onFilesAccepted={handleTemplateUpload}
            accept={{
              'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx']
            }}
            maxFiles={1}
            maxSize={10 * 1024 * 1024} // 10MB
          />
        </div>

        {/* Template List */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Templates
          </h2>
          
          <Card>
            <CardContent className="p-0">
              {templates.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No templates uploaded yet</p>
                </div>
              ) : (
                <div className="space-y-1">
                  {templates.map((template) => (
                    <div 
                      key={template.id}
                      className={`p-4 cursor-pointer transition-colors ${
                        selectedTemplate?.id === template.id 
                          ? 'bg-primary/10 border-l-4 border-primary' 
                          : 'hover:bg-muted/50'
                      }`}
                      onClick={() => setSelectedTemplate(template)}
                    >
                      <div className="font-medium">{template.name}</div>
                      <div className="text-sm text-muted-foreground">
                        {template.placeholders.length} placeholders
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {template.uploadedAt.toLocaleDateString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Template Details */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Eye className="h-5 w-5" />
            Template Details
          </h2>
          
          {selectedTemplate ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">{selectedTemplate.name}</CardTitle>
                <CardDescription>
                  {selectedTemplate.fileName} • {selectedTemplate.placeholders.length} placeholders
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-2">
                  <Button 
                    variant={previewMode === 'placeholders' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setPreviewMode('placeholders')}
                  >
                    Placeholders
                  </Button>
                  <Button 
                    variant={previewMode === 'preview' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setPreviewMode('preview')}
                  >
                    Test Preview
                  </Button>
                </div>

                {previewMode === 'placeholders' ? (
                  <div className="space-y-3">
                    <h3 className="font-semibold">Detected Placeholders</h3>
                    {selectedTemplate.placeholders.map((placeholder, index) => (
                      <div key={index} className="p-3 border rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <code className="bg-muted px-2 py-1 rounded text-sm">
                              {`{{${placeholder.name}}}`}
                            </code>
                            <Badge variant={placeholder.required ? 'destructive' : 'secondary'}>
                              {placeholder.type}
                            </Badge>
                            {placeholder.required && (
                              <Badge variant="outline" className="text-xs">
                                Required
                              </Badge>
                            )}
                          </div>
                        </div>
                        {placeholder.description && (
                          <p className="text-sm text-muted-foreground">
                            {placeholder.description}
                          </p>
                        )}
                        {placeholder.example && (
                          <p className="text-xs text-muted-foreground">
                            Example: {placeholder.example}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <h3 className="font-semibold">Test Data Preview</h3>
                    {selectedTemplate.placeholders.map((placeholder, index) => (
                      <div key={index} className="space-y-2">
                        <Label htmlFor={placeholder.name}>
                          {placeholder.name.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                          {placeholder.required && <span className="text-red-500 ml-1">*</span>}
                        </Label>
                        <Input
                          id={placeholder.name}
                          type={placeholder.type === 'number' ? 'number' : placeholder.type === 'date' ? 'date' : 'text'}
                          value={selectedTemplate.testData[placeholder.name] || ''}
                          onChange={(e) => updateTestData(placeholder.name, e.target.value)}
                          placeholder={placeholder.example}
                        />
                      </div>
                    ))}
                    
                    <div className="pt-4 border-t">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium">Coverage</span>
                        <CoverageBadge 
                          filled={filledPlaceholders} 
                          total={totalPlaceholders}
                        />
                      </div>
                      <Button className="w-full">
                        <Download className="h-4 w-4 mr-2" />
                        Generate Test Document
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="text-center py-8 text-muted-foreground">
                <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Select a template to view details</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Template Actions */}
      {selectedTemplate && (
        <Card>
          <CardHeader>
            <CardTitle>Template Actions</CardTitle>
            <CardDescription>
              Manage and test your selected template
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4">
              <Button variant="outline">
                <Eye className="h-4 w-4 mr-2" />
                Preview Template
              </Button>
              <Button variant="outline">
                <Download className="h-4 w-4 mr-2" />
                Download Original
              </Button>
              <Button variant="outline">
                <FileText className="h-4 w-4 mr-2" />
                Export Placeholders
              </Button>
              <Button 
                variant="outline" 
                onClick={() => setTestFillOpen(true)}
                className="bg-blue-50 hover:bg-blue-100 border-blue-200 text-blue-700"
              >
                <TestTube className="h-4 w-4 mr-2" />
                Test Fill
              </Button>
              <Button variant="destructive">
                <AlertCircle className="h-4 w-4 mr-2" />
                Delete Template
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Test Fill Drawer */}
      {selectedTemplate && (
        <TestFillDrawer
          open={testFillOpen}
          onOpenChange={setTestFillOpen}
          templateId={selectedTemplate.id}
          templateName={selectedTemplate.name}
          placeholders={selectedTemplate.placeholders}
        />
      )}
    </div>
  )
}
