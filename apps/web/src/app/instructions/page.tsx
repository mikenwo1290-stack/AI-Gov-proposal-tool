'use client'

import React, { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Settings, Plus, Save, Trash2, Copy, Eye } from 'lucide-react'

interface Guardrail {
  id: string
  name: string
  description: string
  type: 'content' | 'format' | 'compliance'
  rules: string[]
}

interface InstructionSet {
  id: string
  name: string
  description: string
  systemPrompt: string
  guardrails: Guardrail[]
  createdAt: Date
  updatedAt: Date
}

export default function InstructionsPage() {
  const [instructionSets, setInstructionSets] = useState<InstructionSet[]>([
    {
      id: '1',
      name: 'Government Proposal Standard',
      description: 'Standard instruction set for government proposals',
      systemPrompt: `You are an expert government proposal writer with 15+ years of experience. Your task is to create compelling, compliant, and competitive proposals that meet government requirements.

Key Guidelines:
- Always follow RFP requirements precisely
- Use clear, professional language
- Include specific metrics and deliverables
- Address all evaluation criteria
- Maintain consistency in tone and style
- Ensure technical accuracy
- Include relevant past performance examples`,
      guardrails: [
        {
          id: '1',
          name: 'Content Quality',
          description: 'Ensure high-quality content standards',
          type: 'content',
          rules: [
            'No placeholder text or Lorem ipsum',
            'All technical specifications must be accurate',
            'Include specific metrics and KPIs',
            'Address all RFP requirements'
          ]
        },
        {
          id: '2',
          name: 'Format Compliance',
          description: 'Maintain proper document formatting',
          type: 'format',
          rules: [
            'Follow specified page limits',
            'Use required fonts and margins',
            'Include proper headers and footers',
            'Maintain consistent formatting'
          ]
        },
        {
          id: '3',
          name: 'PII Leakage Prevention',
          description: 'Prevent personally identifiable information leakage',
          type: 'compliance',
          forbidPIILeakage: true,
          rules: [
            'No SSNs, credit card numbers, or personal addresses',
            'No inappropriate email addresses',
            'No phone numbers unless necessary',
            'Use generic placeholders for sensitive data'
          ],
          patterns: {
            forbidden: [
              '\\b\\d{3}-\\d{2}-\\d{4}\\b', // SSN
              '\\b\\d{4}\\s?\\d{4}\\s?\\d{4}\\s?\\d{4}\\b', // Credit card
              '\\b\\d{3}-\\d{3}-\\d{4}\\b' // Phone number
            ]
          }
        },
        {
          id: '4',
          name: 'Active Voice Enforcement',
          description: 'Enforce use of active voice throughout the proposal',
          type: 'compliance',
          enforceActiveVoice: true,
          rules: [
            'Use active voice instead of passive voice',
            'Make sentences clear and direct',
            'Avoid "was completed by" constructions',
            'Use strong action verbs'
          ],
          patterns: {
            forbidden: [
              '\\b(was|were|is|are|been|being)\\s+\\w+ed\\b', // Passive voice
              '\\b(was|were|is|are|been|being)\\s+\\w+\\s+by\\b' // Passive with "by"
            ]
          }
        },
        {
          id: '5',
          name: 'Performance Claims Validation',
          description: 'Ensure claims are based on performance history only',
          type: 'compliance',
          enforceNoClaimsBeyondPerformanceHistory: true,
          rules: [
            'Only make claims based on documented performance',
            'Avoid absolute guarantees',
            'Use qualifiers for performance statements',
            'Provide evidence for all claims'
          ],
          patterns: {
            forbidden: [
              '\\b(guarantee|guaranteed|promise|promised|will definitely|will certainly)\\b',
              '\\b(100%|perfect|flawless|error-free)\\b',
              '\\b(never|always|all|every|none|no one)\\b'
            ]
          }
        },
        {
          id: '6',
          name: 'FAR and DFARS Compliance',
          description: 'Ensure compliance with Federal Acquisition Regulation and Defense Federal Acquisition Regulation Supplement',
          type: 'compliance',
          enforceFARAndDFARSTone: true,
          rules: [
            'Use proper government contracting terminology',
            'Follow FAR cost principles',
            'Address security requirements appropriately',
            'Use compliant language for commitments'
          ],
          patterns: {
            required: [
              '\\b(shall|must|will)\\s+(?:comply|adhere|follow|implement)\\b',
              '\\b(contract|contractor|government|federal|acquisition)\\b'
            ],
            forbidden: [
              '\\b(guarantee|promise)\\s+(?:compliance|performance)\\b'
            ]
          }
        }
      ],
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-15')
    }
  ])

  const [selectedSet, setSelectedSet] = useState<InstructionSet | null>(instructionSets[0])
  const [isEditing, setIsEditing] = useState(false)
  const [editingSet, setEditingSet] = useState<InstructionSet | null>(null)

  const handleSave = () => {
    if (!editingSet) return
    
    const updatedSets = instructionSets.map(set => 
      set.id === editingSet.id 
        ? { ...editingSet, updatedAt: new Date() }
        : set
    )
    
    setInstructionSets(updatedSets)
    setSelectedSet(editingSet)
    setIsEditing(false)
    setEditingSet(null)
  }

  const handleCancel = () => {
    setIsEditing(false)
    setEditingSet(null)
  }

  const handleEdit = () => {
    setIsEditing(true)
    setEditingSet(selectedSet ? { ...selectedSet } : null)
  }

  const handleCreateNew = () => {
    const newSet: InstructionSet = {
      id: `new-${Date.now()}`,
      name: 'New Instruction Set',
      description: 'Description for new instruction set',
      systemPrompt: 'Enter your system prompt here...',
      guardrails: [],
      createdAt: new Date(),
      updatedAt: new Date()
    }
    
    setInstructionSets(prev => [newSet, ...prev])
    setSelectedSet(newSet)
    setIsEditing(true)
    setEditingSet(newSet)
  }

  const addGuardrail = () => {
    if (!editingSet) return
    
    const newGuardrail: Guardrail = {
      id: `guardrail-${Date.now()}`,
      name: 'New Guardrail',
      description: 'Description for new guardrail',
      type: 'content',
      rules: []
    }
    
    setEditingSet({
      ...editingSet,
      guardrails: [...editingSet.guardrails, newGuardrail]
    })
  }

  const updateGuardrail = (guardrailId: string, updates: Partial<Guardrail>) => {
    if (!editingSet) return
    
    setEditingSet({
      ...editingSet,
      guardrails: editingSet.guardrails.map(g => 
        g.id === guardrailId ? { ...g, ...updates } : g
      )
    })
  }

  const addRule = (guardrailId: string) => {
    if (!editingSet) return
    
    setEditingSet({
      ...editingSet,
      guardrails: editingSet.guardrails.map(g => 
        g.id === guardrailId 
          ? { ...g, rules: [...g.rules, 'New rule'] }
          : g
      )
    })
  }

  const updateRule = (guardrailId: string, ruleIndex: number, newRule: string) => {
    if (!editingSet) return
    
    setEditingSet({
      ...editingSet,
      guardrails: editingSet.guardrails.map(g => 
        g.id === guardrailId 
          ? { ...g, rules: g.rules.map((rule, i) => i === ruleIndex ? newRule : rule) }
          : g
      )
    })
  }

  const removeRule = (guardrailId: string, ruleIndex: number) => {
    if (!editingSet) return
    
    setEditingSet({
      ...editingSet,
      guardrails: editingSet.guardrails.map(g => 
        g.id === guardrailId 
          ? { ...g, rules: g.rules.filter((_, i) => i !== ruleIndex) }
          : g
      )
    })
  }

  return (
    <div className="container mx-auto py-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Instruction Sets</h1>
          <p className="text-muted-foreground mt-2">
            Manage AI instruction sets with system prompts and guardrails
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-2xl font-bold">{instructionSets.length}</div>
            <div className="text-sm text-muted-foreground">Instruction Sets</div>
          </div>
          <Button onClick={handleCreateNew}>
            <Plus className="h-4 w-4 mr-2" />
            New Set
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Instruction Sets List */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Instruction Sets
          </h2>
          
          <Card>
            <CardContent className="p-0">
              {instructionSets.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Settings className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No instruction sets created yet</p>
                </div>
              ) : (
                <div className="space-y-1">
                  {instructionSets.map((set) => (
                    <div 
                      key={set.id}
                      className={`p-4 cursor-pointer transition-colors ${
                        selectedSet?.id === set.id 
                          ? 'bg-primary/10 border-l-4 border-primary' 
                          : 'hover:bg-muted/50'
                      }`}
                      onClick={() => {
                        setSelectedSet(set)
                        setIsEditing(false)
                        setEditingSet(null)
                      }}
                    >
                      <div className="font-medium">{set.name}</div>
                      <div className="text-sm text-muted-foreground">
                        {set.guardrails.length} guardrails
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Updated {set.updatedAt.toLocaleDateString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* System Prompt Editor */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Eye className="h-5 w-5" />
            System Prompt Editor
          </h2>
          
          {selectedSet ? (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg">
                      {isEditing ? 'Edit' : 'View'} Instruction Set
                    </CardTitle>
                    <CardDescription>
                      {selectedSet.description}
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    {!isEditing ? (
                      <>
                        <Button variant="outline" size="sm" onClick={handleEdit}>
                          <Copy className="h-4 w-4 mr-2" />
                          Edit
                        </Button>
                        <Button variant="outline" size="sm">
                          <Eye className="h-4 w-4 mr-2" />
                          Preview
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button variant="outline" size="sm" onClick={handleCancel}>
                          Cancel
                        </Button>
                        <Button size="sm" onClick={handleSave}>
                          <Save className="h-4 w-4 mr-2" />
                          Save
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Basic Info */}
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Name</Label>
                      <Input
                        id="name"
                        value={isEditing && editingSet ? editingSet.name : selectedSet.name}
                        onChange={(e) => editingSet && setEditingSet({ ...editingSet, name: e.target.value })}
                        disabled={!isEditing}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="description">Description</Label>
                      <Input
                        id="description"
                        value={isEditing && editingSet ? editingSet.description : selectedSet.description}
                        onChange={(e) => editingSet && setEditingSet({ ...editingSet, description: e.target.value })}
                        disabled={!isEditing}
                      />
                    </div>
                  </div>
                </div>

                {/* System Prompt */}
                <div className="space-y-2">
                  <Label htmlFor="systemPrompt">System Prompt</Label>
                  <Textarea
                    id="systemPrompt"
                    rows={12}
                    value={isEditing && editingSet ? editingSet.systemPrompt : selectedSet.systemPrompt}
                    onChange={(e) => editingSet && setEditingSet({ ...editingSet, systemPrompt: e.target.value })}
                    disabled={!isEditing}
                    placeholder="Enter your system prompt here..."
                  />
                </div>

                {/* Guardrails */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">Guardrails</h3>
                    {isEditing && (
                      <Button variant="outline" size="sm" onClick={addGuardrail}>
                        <Plus className="h-4 w-4 mr-2" />
                        Add Guardrail
                      </Button>
                    )}
                  </div>
                  
                  {(isEditing && editingSet ? editingSet.guardrails : selectedSet.guardrails).map((guardrail) => (
                      <Card key={guardrail.id}>
                        <CardHeader>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Input
                                value={guardrail.name}
                                onChange={(e) => updateGuardrail(guardrail.id, { name: e.target.value })}
                                disabled={!isEditing}
                                className="font-medium"
                              />
                              <Badge variant="outline">{guardrail.type}</Badge>
                            </div>
                            {isEditing && (
                              <Button variant="destructive" size="sm">
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                          <Textarea
                            value={guardrail.description}
                            onChange={(e) => updateGuardrail(guardrail.id, { description: e.target.value })}
                            disabled={!isEditing}
                            rows={2}
                          />
                          
                          {/* Compliance checkboxes */}
                          {guardrail.type === 'compliance' && (
                            <div className="grid grid-cols-2 gap-4 mt-4">
                              <div className="flex items-center space-x-2">
                                <input
                                  type="checkbox"
                                  id={`pii-${guardrail.id}`}
                                  checked={guardrail.forbidPIILeakage || false}
                                  onChange={(e) => updateGuardrail(guardrail.id, { forbidPIILeakage: e.target.checked })}
                                  disabled={!isEditing}
                                />
                                <Label htmlFor={`pii-${guardrail.id}`} className="text-sm">
                                  Forbid PII Leakage
                                </Label>
                              </div>
                              <div className="flex items-center space-x-2">
                                <input
                                  type="checkbox"
                                  id={`active-${guardrail.id}`}
                                  checked={guardrail.enforceActiveVoice || false}
                                  onChange={(e) => updateGuardrail(guardrail.id, { enforceActiveVoice: e.target.checked })}
                                  disabled={!isEditing}
                                />
                                <Label htmlFor={`active-${guardrail.id}`} className="text-sm">
                                  Enforce Active Voice
                                </Label>
                              </div>
                              <div className="flex items-center space-x-2">
                                <input
                                  type="checkbox"
                                  id={`claims-${guardrail.id}`}
                                  checked={guardrail.enforceNoClaimsBeyondPerformanceHistory || false}
                                  onChange={(e) => updateGuardrail(guardrail.id, { enforceNoClaimsBeyondPerformanceHistory: e.target.checked })}
                                  disabled={!isEditing}
                                />
                                <Label htmlFor={`claims-${guardrail.id}`} className="text-sm">
                                  No Claims Beyond Performance History
                                </Label>
                              </div>
                              <div className="flex items-center space-x-2">
                                <input
                                  type="checkbox"
                                  id={`far-${guardrail.id}`}
                                  checked={guardrail.enforceFARAndDFARSTone || false}
                                  onChange={(e) => updateGuardrail(guardrail.id, { enforceFARAndDFARSTone: e.target.checked })}
                                  disabled={!isEditing}
                                />
                                <Label htmlFor={`far-${guardrail.id}`} className="text-sm">
                                  Enforce FAR and DFARS Tone
                                </Label>
                              </div>
                            </div>
                          )}
                        </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <Label>Rules</Label>
                            {isEditing && (
                              <Button variant="outline" size="sm" onClick={() => addRule(guardrail.id)}>
                                <Plus className="h-4 w-4 mr-2" />
                                Add Rule
                              </Button>
                            )}
                          </div>
                          <div className="space-y-2">
                            {guardrail.rules.map((rule, index) => (
                              <div key={index} className="flex items-center gap-2">
                                <Input
                                  value={rule}
                                  onChange={(e) => updateRule(guardrail.id, index, e.target.value)}
                                  disabled={!isEditing}
                                />
                                {isEditing && (
                                  <Button 
                                    variant="destructive" 
                                    size="sm"
                                    onClick={() => removeRule(guardrail.id, index)}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="text-center py-8 text-muted-foreground">
                <Settings className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Select an instruction set to view details</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
