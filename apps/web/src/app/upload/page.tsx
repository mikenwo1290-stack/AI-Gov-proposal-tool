'use client'

import React, { useState } from 'react'
import { FileDropzone } from '@/components/file-dropzone'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Upload, FileText, Database, CheckCircle } from 'lucide-react'

interface IngestedDocument {
  id: string
  fileName: string
  chunks: number
  uploadedAt: Date
  status: 'processing' | 'completed' | 'error'
}

export default function UploadPage() {
  const [ingestedDocs, setIngestedDocs] = useState<IngestedDocument[]>([
    {
      id: '1',
      fileName: 'sample-proposal-2023.pdf',
      chunks: 45,
      uploadedAt: new Date('2024-01-15'),
      status: 'completed'
    },
    {
      id: '2',
      fileName: 'technical-specifications.docx',
      chunks: 32,
      uploadedAt: new Date('2024-01-14'),
      status: 'completed'
    }
  ])

  const handleFilesAccepted = (files: File[]) => {
    console.log('Files accepted:', files)
    // Here you would typically upload files to your API
    // For now, we'll simulate adding them to the ingested docs
    const newDocs: IngestedDocument[] = files.map((file, index) => ({
      id: `new-${Date.now()}-${index}`,
      fileName: file.name,
      chunks: 0,
      uploadedAt: new Date(),
      status: 'processing'
    }))
    
    setIngestedDocs(prev => [...newDocs, ...prev])
  }

  const totalChunks = ingestedDocs.reduce((sum, doc) => sum + doc.chunks, 0)
  const completedDocs = ingestedDocs.filter(doc => doc.status === 'completed').length

  return (
    <div className="container mx-auto py-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Upload Past Proposals</h1>
          <p className="text-muted-foreground mt-2">
            Upload and ingest past proposals to build your knowledge base
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-2xl font-bold">{totalChunks}</div>
            <div className="text-sm text-muted-foreground">Total Chunks</div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold">{completedDocs}</div>
            <div className="text-sm text-muted-foreground">Documents</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Upload Section */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Upload Documents
          </h2>
          <FileDropzone 
            onFilesAccepted={handleFilesAccepted}
            accept={{
              'application/pdf': ['.pdf'],
              'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
              'application/msword': ['.doc']
            }}
            maxFiles={20}
            maxSize={100 * 1024 * 1024} // 100MB
          />
        </div>

        {/* Ingested Documents */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Database className="h-5 w-5" />
            Ingested Documents
          </h2>
          
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Document Library</CardTitle>
              <CardDescription>
                {ingestedDocs.length} documents with {totalChunks} total chunks
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {ingestedDocs.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No documents uploaded yet</p>
                    <p className="text-sm">Upload your first proposal to get started</p>
                  </div>
                ) : (
                  ingestedDocs.map((doc) => (
                    <div key={doc.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <FileText className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <div className="font-medium text-sm">{doc.fileName}</div>
                          <div className="text-xs text-muted-foreground">
                            {doc.chunks} chunks • {doc.uploadedAt.toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge 
                          variant={
                            doc.status === 'completed' ? 'success' : 
                            doc.status === 'error' ? 'destructive' : 
                            'secondary'
                          }
                        >
                          {doc.status}
                        </Badge>
                        {doc.status === 'completed' && (
                          <CheckCircle className="h-4 w-4 text-green-500" />
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>
            Manage your document library and ingestion process
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <Button variant="outline">
              <Database className="h-4 w-4 mr-2" />
              Re-index All Documents
            </Button>
            <Button variant="outline">
              <FileText className="h-4 w-4 mr-2" />
              Export Document List
            </Button>
            <Button variant="outline">
              <CheckCircle className="h-4 w-4 mr-2" />
              Check Processing Status
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
