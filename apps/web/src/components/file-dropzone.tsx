import React, { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, File, CheckCircle, AlertCircle } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'

interface FileUploadProps {
  onFilesAccepted: (files: File[]) => void
  accept?: Record<string, string[]>
  maxFiles?: number
  maxSize?: number
  className?: string
}

interface UploadProgress {
  fileName: string
  status: 'uploading' | 'processing' | 'completed' | 'error'
  progress: number
  chunks?: number
  error?: string
}

export function FileDropzone({ 
  onFilesAccepted, 
  accept = { 'application/pdf': ['.pdf'], 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'] },
  maxFiles = 10,
  maxSize = 50 * 1024 * 1024, // 50MB
  className 
}: FileUploadProps) {
  const [uploadProgress, setUploadProgress] = useState<UploadProgress[]>([])

  const onDrop = useCallback((acceptedFiles: File[]) => {
    onFilesAccepted(acceptedFiles)
    
    // Initialize progress tracking
    const initialProgress: UploadProgress[] = acceptedFiles.map(file => ({
      fileName: file.name,
      status: 'uploading',
      progress: 0
    }))
    setUploadProgress(initialProgress)

    // Simulate upload progress (replace with actual API calls)
    acceptedFiles.forEach((file, index) => {
      simulateUpload(file, index)
    })
  }, [onFilesAccepted])

  const simulateUpload = async (file: File, index: number) => {
    // Simulate upload progress
    for (let progress = 0; progress <= 100; progress += 10) {
      await new Promise(resolve => setTimeout(resolve, 200))
      setUploadProgress(prev => 
        prev.map((item, i) => 
          i === index 
            ? { ...item, progress, status: progress === 100 ? 'processing' : 'uploading' }
            : item
        )
      )
    }

    // Simulate processing
    await new Promise(resolve => setTimeout(resolve, 1000))
    const chunks = Math.floor(Math.random() * 50) + 10 // Random chunk count
    
    setUploadProgress(prev => 
      prev.map((item, i) => 
        i === index 
          ? { ...item, status: 'completed', chunks }
          : item
      )
    )
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept,
    maxFiles,
    maxSize,
    multiple: true
  })

  return (
    <div className={className}>
      <Card>
        <CardContent className="p-6">
          <div
            {...getRootProps()}
            className={`
              border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors
              ${isDragActive ? 'border-primary bg-primary/5' : 'border-muted-foreground/25'}
              hover:border-primary hover:bg-primary/5
            `}
            data-testid="file-dropzone"
          >
            <input {...getInputProps()} />
            <Upload className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-lg font-medium mb-2">
              {isDragActive ? 'Drop files here' : 'Drag & drop files here'}
            </p>
            <p className="text-sm text-muted-foreground mb-4">
              or click to select files
            </p>
            <p className="text-xs text-muted-foreground">
              Supports PDF and DOCX files up to 50MB each
            </p>
          </div>

          {uploadProgress.length > 0 && (
            <div className="mt-6 space-y-4">
              <h3 className="text-lg font-semibold">Upload Progress</h3>
              {uploadProgress.map((item, index) => (
                <div key={index} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <File className="h-4 w-4" />
                      <span className="text-sm font-medium">{item.fileName}</span>
                      {item.status === 'completed' && (
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      )}
                      {item.status === 'error' && (
                        <AlertCircle className="h-4 w-4 text-red-500" />
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {item.chunks && (
                        <Badge variant="secondary">
                          {item.chunks} chunks
                        </Badge>
                      )}
                      <Badge 
                        variant={
                          item.status === 'completed' ? 'success' : 
                          item.status === 'error' ? 'destructive' : 
                          'secondary'
                        }
                      >
                        {item.status}
                      </Badge>
                    </div>
                  </div>
                  <Progress value={item.progress} />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
