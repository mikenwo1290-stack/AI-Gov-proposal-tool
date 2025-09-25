// API integration utilities for the frontend
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'

export interface ApiResponse<T> {
  data: T
  success: boolean
  message?: string
}

export interface UploadProgress {
  fileName: string
  status: 'uploading' | 'processing' | 'completed' | 'error'
  progress: number
  chunks?: number
  error?: string
}

export interface Document {
  id: string
  fileName: string
  chunks: number
  uploadedAt: Date
  status: 'processing' | 'completed' | 'error'
}

export interface Template {
  id: string
  name: string
  fileName: string
  uploadedAt: Date
  placeholders: string[]
}

export interface InstructionSet {
  id: string
  name: string
  description: string
  systemPrompt: string
  guardrails: Guardrail[]
  createdAt: Date
  updatedAt: Date
}

export interface Guardrail {
  id: string
  name: string
  description: string
  type: 'content' | 'format' | 'compliance'
  rules: string[]
  // New compliance-specific fields
  forbidPIILeakage?: boolean
  enforceActiveVoice?: boolean
  enforceNoClaimsBeyondPerformanceHistory?: boolean
  enforceFARAndDFARSTone?: boolean
  patterns?: {
    forbidden?: string[]  // Regex patterns to detect violations
    required?: string[]  // Regex patterns that must be present
    suggestions?: string[] // Suggested replacements
  }
}

export interface ProposalSection {
  id: string
  title: string
  content: string
  evidence: string[]
}

export interface ProposalDraft {
  sections: ProposalSection[]
}

// Generic API call function with authentication
async function apiCall<T>(
  endpoint: string,
  options: RequestInit = {},
  token?: string
): Promise<ApiResponse<T>> {
  try {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    }

    // Add authentication header if token is provided
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(errorData.message || `API call failed: ${response.statusText}`)
    }

    const data = await response.json()
    return {
      data,
      success: true,
    }
  } catch (error) {
    console.error('API call error:', error)
    return {
      data: null as T,
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

// Document upload and management
export const documentApi = {
  // Upload documents
  async uploadDocuments(files: File[], token?: string): Promise<ApiResponse<UploadProgress[]>> {
    const formData = new FormData()
    files.forEach(file => formData.append('files', file))

    return apiCall<UploadProgress[]>('/api/documents/upload', {
      method: 'POST',
      body: formData,
      headers: {}, // Let browser set Content-Type for FormData
    }, token)
  },

  // Get all documents
  async getDocuments(token?: string): Promise<ApiResponse<Document[]>> {
    return apiCall<Document[]>('/api/documents', {}, token)
  },

  // Get document by ID
  async getDocument(id: string, token?: string): Promise<ApiResponse<Document>> {
    return apiCall<Document>(`/api/documents/${id}`, {}, token)
  },

  // Delete document
  async deleteDocument(id: string, token?: string): Promise<ApiResponse<void>> {
    return apiCall<void>(`/api/documents/${id}`, {
      method: 'DELETE',
    }, token)
  },

  // Re-index document
  async reindexDocument(id: string, token?: string): Promise<ApiResponse<void>> {
    return apiCall<void>(`/api/documents/${id}/reindex`, {
      method: 'POST',
    }, token)
  },
}

// Template management
export const templateApi = {
  // Upload template
  async uploadTemplate(file: File, token?: string): Promise<ApiResponse<Template>> {
    const formData = new FormData()
    formData.append('template', file)

    return apiCall<Template>('/api/templates/upload', {
      method: 'POST',
      body: formData,
      headers: {},
    }, token)
  },

  // Get all templates
  async getTemplates(token?: string): Promise<ApiResponse<Template[]>> {
    return apiCall<Template[]>('/api/templates', {}, token)
  },

  // Get template by ID
  async getTemplate(id: string, token?: string): Promise<ApiResponse<Template>> {
    return apiCall<Template>(`/api/templates/${id}`, {}, token)
  },

  // Delete template
  async deleteTemplate(id: string, token?: string): Promise<ApiResponse<void>> {
    return apiCall<void>(`/api/templates/${id}`, {
      method: 'DELETE',
    }, token)
  },

  // Generate test document
  async generateTestDocument(templateId: string, testData: Record<string, string>, token?: string): Promise<ApiResponse<Blob>> {
    const response = await fetch(`${API_BASE_URL}/api/templates/${templateId}/test`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify(testData),
    })

    if (!response.ok) {
      throw new Error('Failed to generate test document')
    }

    return {
      data: await response.blob(),
      success: true,
    }
  },
}

// Instruction set management
export const instructionApi = {
  // Get all instruction sets
  async getInstructionSets(token?: string): Promise<ApiResponse<InstructionSet[]>> {
    return apiCall<InstructionSet[]>('/api/instructions', {}, token)
  },

  // Get instruction set by ID
  async getInstructionSet(id: string, token?: string): Promise<ApiResponse<InstructionSet>> {
    return apiCall<InstructionSet>(`/api/instructions/${id}`, {}, token)
  },

  // Create instruction set
  async createInstructionSet(data: Omit<InstructionSet, 'id' | 'createdAt' | 'updatedAt'>, token?: string): Promise<ApiResponse<InstructionSet>> {
    return apiCall<InstructionSet>('/api/instructions', {
      method: 'POST',
      body: JSON.stringify(data),
    }, token)
  },

  // Update instruction set
  async updateInstructionSet(id: string, data: Partial<InstructionSet>, token?: string): Promise<ApiResponse<InstructionSet>> {
    return apiCall<InstructionSet>(`/api/instructions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }, token)
  },

  // Delete instruction set
  async deleteInstructionSet(id: string, token?: string): Promise<ApiResponse<void>> {
    return apiCall<void>(`/api/instructions/${id}`, {
      method: 'DELETE',
    }, token)
  },
}

// Proposal generation
export const proposalApi = {
  // Generate proposal draft
  async generateDraft(data: {
    title: string
    client: string
    brief: string
    instructionSetId: string
    attachmentIds?: string[]
  }, token?: string): Promise<ApiResponse<ProposalDraft>> {
    return apiCall<ProposalDraft>('/api/proposals/draft', {
      method: 'POST',
      body: JSON.stringify(data),
    }, token)
  },

  // Regenerate section
  async regenerateSection(sectionId: string, data: {
    instructionSetId: string
    context?: string
  }, token?: string): Promise<ApiResponse<ProposalSection>> {
    return apiCall<ProposalSection>(`/api/proposals/sections/${sectionId}/regenerate`, {
      method: 'POST',
      body: JSON.stringify(data),
    }, token)
  },

  // Generate final documents
  async generateDocuments(data: {
    sections: ProposalSection[]
    templateId: string
    placeholderMapping: Record<string, string>
  }, token?: string): Promise<ApiResponse<{ docxUrl: string; pdfUrl: string }>> {
    return apiCall<{ docxUrl: string; pdfUrl: string }>('/api/proposals/generate', {
      method: 'POST',
      body: JSON.stringify(data),
    }, token)
  },

  // Download document
  async downloadDocument(url: string, token?: string): Promise<Blob> {
    const response = await fetch(url, {
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    })
    if (!response.ok) {
      throw new Error('Failed to download document')
    }
    return response.blob()
  },
}

// Utility functions
export const utils = {
  // Download blob as file
  downloadBlob(blob: Blob, filename: string) {
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)
  },

  // Format file size
  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  },

  // Validate file type
  isValidFileType(file: File, allowedTypes: string[]): boolean {
    return allowedTypes.includes(file.type)
  },

  // Validate file size
  isValidFileSize(file: File, maxSizeBytes: number): boolean {
    return file.size <= maxSizeBytes
  },
}
