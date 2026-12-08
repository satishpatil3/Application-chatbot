export type DocumentStatus = 'pending' | 'processed' | 'failed'

export type DocumentFileType = 'txt' | 'md' | 'docx'

export interface UploadedByUser {
  _id: string
  name: string
  email: string
}

export interface KnowledgeDocument {
  _id: string
  title: string
  originalName: string
  fileType: DocumentFileType
  fileSize: number
  status: DocumentStatus
  uploadedBy?: UploadedByUser | string
  createdAt: string
  updatedAt?: string
}

export interface UploadDocumentResponse {
  success: boolean
  message: string
  document: {
    id: string
    title: string
    originalName: string
    fileType: DocumentFileType
    fileSize: number
    status: DocumentStatus
    contentLength: number
    createdAt: string
  }
}

export interface GetDocumentsResponse {
  success: boolean
  count: number
  documents: KnowledgeDocument[]
}

export interface ProcessDocumentResponse {
  success: boolean
  message: string
  documentId: string
  totalChunks: number
  embeddingDimensions: number
  status: DocumentStatus
}
