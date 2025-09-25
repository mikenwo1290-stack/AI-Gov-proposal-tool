'use client'

import React, { useState } from 'react'
import { FileDropzone } from '@/components/file-dropzone'
import { PageHeader } from '@/components/ui/page-header'
import { SectionCard } from '@/components/ui/section-card'
import { EmptyState } from '@/components/ui/empty-state'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Upload, FileText, Database, CheckCircle, RefreshCw, AlertCircle } from 'lucide-react'

interface IngestedDocument {
  id: string
  fileName: string
  chunks: number
  uploadedAt: Date
  status: 'queued' | 'ingesting' | 'embedded' | 'error'
  progress?: number
}

export default function UploadPage() {
  const [ingestedDocs, setIngestedDocs] = useState<IngestedDocument[]>([
    {
      id: '1',
      fileName: 'sample-proposal-2023.pdf',
      chunks: 45,
      uploadedAt: new Date('2024-01-15'),
      status: 'embedded'
    },
    {
      id: '2',
      fileName: 'technical-specifications.docx',
      chunks: 32,
      uploadedAt: new Date('2024-01-14'),
      status: 'embedded'
    },
    {
      id: '3',
      fileName: 'new-proposal-draft.pdf',
      chunks: 0,
      uploadedAt: new Date(),
      status: 'ingesting',
      progress: 65
    }
  ])

  const handleFilesAccepted = (files: File[]) => {
    console.log('Files accepted:', files)
    const newDocs: IngestedDocument[] = files.map((file, index) => ({
      id: `new-${Date.now()}-${index}`,
      fileName: file.name,
      chunks: 0,
      uploadedAt: new Date(),
      status: 'queued'
    }))
    
    setIngestedDocs(prev => [...newDocs, ...prev])
  }

  const retryDocument = (docId: string) => {
    setIngestedDocs(prev => prev.map(doc => 
      doc.id === docId 
        ? { ...doc, status: 'queued' as const, progress: 0 }
        : doc
    ))
  }

  const totalChunks = ingestedDocs.reduce((sum, doc) => sum + doc.chunks, 0)
  const completedDocs = ingestedDocs.filter(doc => doc.status === 'embedded').length
  const processingDocs = ingestedDocs.filter(doc => doc.status === 'ingesting' || doc.status === 'queued').length

  const getStatusColor = (status: IngestedDocument['status']) => {
    switch (status) {
      case 'embedded': return 'bg-success text-white'
      case 'ingesting': return 'bg-warning text-white'
      case 'queued': return 'bg-muted text-foreground'
      case 'error': return 'bg-danger text-white'
      default: return 'bg-muted text-foreground'
    }
  }

  const getStatusIcon = (status: IngestedDocument['status']) => {
    switch (status) {
      case 'embedded': return <CheckCircle className="h-4 w-4" />
      case 'ingesting': return <RefreshCw className="h-4 w-4 animate-spin" />
      case 'queued': return <Database className="h-4 w-4" />
      case 'error': return <AlertCircle className="h-4 w-4" />
      default: return null
    }
  }

  return (
    <div className="space-y-6">
      {/* Skip to content link */}
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>

      <PageHeader
        title="Train on past proposals"
        subtitle="Upload and ingest past proposals to build your knowledge base"
        actions={
          <div className="flex items-center gap-6">
            <div className="text-right">
              <div className="text-2xl font-bold">{totalChunks}</div>
              <div className="text-sm text-muted-foreground">Total Chunks</div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold">{completedDocs}</div>
              <div className="text-sm text-muted-foreground">Documents</div>
            </div>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upload Section */}
        <SectionCard
          title="Upload Documents"
          subtitle="Drag and drop files or click to browse"
        >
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
        </SectionCard>

        {/* Recent Uploads */}
        <SectionCard
          title="Recent Uploads"
          subtitle={`${ingestedDocs.length} documents • ${processingDocs} processing`}
        >
          {ingestedDocs.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-8 w-8 text-muted-foreground" />}
              title="No documents uploaded yet"
              description="Upload your first proposal to get started building your knowledge base"
            />
          ) : (
            <div className="space-y-3">
              {ingestedDocs.map((doc) => (
                <div key={doc.id} className="flex items-center justify-between p-4 border border-border rounded-lg hover:bg-muted/20 transition-colors">
                  <div className="flex items-center gap-3">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <div className="font-medium text-sm">{doc.fileName}</div>
                      <div className="text-xs text-muted-foreground">
                        {doc.chunks} chunks • {doc.uploadedAt.toLocaleDateString()}
                      </div>
                      {doc.progress !== undefined && doc.status === 'ingesting' && (
                        <div className="mt-2">
                          <Progress value={doc.progress} className="h-1" data-testid="progress-bar" />
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={getStatusColor(doc.status)} data-testid="status-chip">
                      <div className="flex items-center gap-1">
                        {getStatusIcon(doc.status)}
                        <span className="capitalize">{doc.status}</span>
                      </div>
                    </Badge>
                    {doc.status === 'error' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => retryDocument(doc.id)}
                      >
                        <RefreshCw className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>

      {/* Quick Actions */}
      <SectionCard
        title="Quick Actions"
        subtitle="Manage your document library and ingestion process"
      >
        <div className="flex flex-wrap gap-3">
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
      </SectionCard>
    </div>
  )
}
