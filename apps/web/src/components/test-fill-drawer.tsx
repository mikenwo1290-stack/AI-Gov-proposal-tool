'use client'

import React, { useState } from 'react'
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription, DrawerBody, DrawerFooter } from '@/components/ui/drawer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { AlertCircle, CheckCircle, Download, FileText, Loader2 } from 'lucide-react'

interface Placeholder {
  name: string
  type: 'text' | 'number' | 'date' | 'boolean'
  required: boolean
  description?: string
  example?: string
}

interface UnresolvedPlaceholder {
  placeholder: string
  suggestions: Array<{
    field: string
    distance: number
    confidence: number
  }>
}

interface TestFillResult {
  success: boolean
  docxPath?: string
  unresolvedPlaceholders?: UnresolvedPlaceholder[]
  error?: string
}

interface TestFillDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  templateId: string
  templateName: string
  placeholders: Placeholder[]
}

export function TestFillDrawer({ 
  open, 
  onOpenChange, 
  templateId, 
  templateName, 
  placeholders 
}: TestFillDrawerProps) {
  const [jsonPatch, setJsonPatch] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [result, setResult] = useState<TestFillResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleGenerate = async () => {
    if (!jsonPatch.trim()) {
      setError('Please provide JSON patch data')
      return
    }

    setIsGenerating(true)
    setError(null)
    setResult(null)

    try {
      // Validate JSON
      const patchData = JSON.parse(jsonPatch)
      
      const response = await fetch('/api/templates/test-fill', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          templateId,
          patchData,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to generate test document')
      }

      const testResult = await response.json()
      setResult(testResult)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleDownload = () => {
    if (result?.docxPath) {
      // Create a temporary download link
      const link = document.createElement('a')
      link.href = result.docxPath
      link.download = `test-fill-${templateName}.docx`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    }
  }

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'bg-green-100 text-green-800'
    if (confidence >= 0.6) return 'bg-yellow-100 text-yellow-800'
    return 'bg-red-100 text-red-800'
  }

  const getConfidenceLabel = (confidence: number) => {
    if (confidence >= 0.8) return 'High'
    if (confidence >= 0.6) return 'Medium'
    return 'Low'
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent side="right" className="w-[600px]">
        <DrawerHeader>
          <DrawerTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Test Fill - {templateName}
          </DrawerTitle>
          <DrawerDescription>
            Test template filling with JSON patch data and see unresolved placeholders
          </DrawerDescription>
        </DrawerHeader>

        <DrawerBody className="space-y-6">
          {/* JSON Patch Input */}
          <div className="space-y-2">
            <Label htmlFor="json-patch">JSON Patch Data</Label>
            <Textarea
              id="json-patch"
              placeholder={`{
  "company_name": "Acme Corporation",
  "project_title": "Digital Transformation",
  "budget_amount": "$500,000",
  "contact_email": "contact@acme.com"
}`}
              value={jsonPatch}
              onChange={(e) => setJsonPatch(e.target.value)}
              className="min-h-[200px] font-mono text-sm"
            />
            <p className="text-xs text-muted-foreground">
              Enter JSON data to fill template placeholders. Use field names that match template placeholders.
            </p>
          </div>

          {/* Template Placeholders Reference */}
          <div className="space-y-2">
            <Label>Template Placeholders ({placeholders.length})</Label>
            <div className="max-h-[150px] overflow-y-auto space-y-1">
              {placeholders.map((placeholder, index) => (
                <div key={index} className="flex items-center gap-2 text-sm">
                  <code className="bg-muted px-2 py-1 rounded text-xs">
                    {`{{${placeholder.name}}}`}
                  </code>
                  <Badge variant={placeholder.required ? 'destructive' : 'secondary'} className="text-xs">
                    {placeholder.type}
                  </Badge>
                  {placeholder.required && (
                    <Badge variant="outline" className="text-xs">
                      Required
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Error Display */}
          {error && (
            <Card className="border-red-200 bg-red-50">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-red-800">
                  <AlertCircle className="h-4 w-4" />
                  <span className="font-medium">Error</span>
                </div>
                <p className="text-red-700 text-sm mt-1">{error}</p>
              </CardContent>
            </Card>
          )}

          {/* Results Display */}
          {result && (
            <div className="space-y-4">
              {result.success ? (
                <Card className="border-green-200 bg-green-50">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 text-green-800">
                      <CheckCircle className="h-4 w-4" />
                      <span className="font-medium">Test Document Generated Successfully</span>
                    </div>
                    <p className="text-green-700 text-sm mt-1">
                      Document saved to temporary location
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <Card className="border-red-200 bg-red-50">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 text-red-800">
                      <AlertCircle className="h-4 w-4" />
                      <span className="font-medium">Generation Failed</span>
                    </div>
                    <p className="text-red-700 text-sm mt-1">{result.error}</p>
                  </CardContent>
                </Card>
              )}

              {/* Unresolved Placeholders */}
              {result.unresolvedPlaceholders && result.unresolvedPlaceholders.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Unresolved Placeholders</CardTitle>
                    <CardDescription>
                      {result.unresolvedPlaceholders.length} placeholders couldn't be filled
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {result.unresolvedPlaceholders.map((item, index) => (
                      <div key={index} className="border rounded-lg p-3">
                        <div className="flex items-center gap-2 mb-2">
                          <code className="bg-muted px-2 py-1 rounded text-sm">
                            {`{{${item.placeholder}}}`}
                          </code>
                          <Badge variant="destructive" className="text-xs">
                            Unresolved
                          </Badge>
                        </div>
                        
                        {item.suggestions.length > 0 && (
                          <div className="space-y-1">
                            <p className="text-sm font-medium text-muted-foreground">Suggestions:</p>
                            {item.suggestions.map((suggestion, suggestionIndex) => (
                              <div key={suggestionIndex} className="flex items-center gap-2 text-sm">
                                <code className="bg-muted px-2 py-1 rounded text-xs">
                                  {suggestion.field}
                                </code>
                                <Badge 
                                  variant="outline" 
                                  className={`text-xs ${getConfidenceColor(suggestion.confidence)}`}
                                >
                                  {getConfidenceLabel(suggestion.confidence)} ({Math.round(suggestion.confidence * 100)}%)
                                </Badge>
                                <span className="text-xs text-muted-foreground">
                                  Distance: {suggestion.distance}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </DrawerBody>

        <DrawerFooter>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            {result?.success && result.docxPath && (
              <Button onClick={handleDownload}>
                <Download className="h-4 w-4 mr-2" />
                Download DOCX
              </Button>
            )}
            <Button 
              onClick={handleGenerate} 
              disabled={isGenerating || !jsonPatch.trim()}
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                'Generate Test Document'
              )}
            </Button>
          </div>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}
