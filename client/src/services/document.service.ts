import api from './api'
import type {
  GetDocumentsResponse,
  ProcessDocumentResponse,
  UploadDocumentResponse,
} from '../types/document.types'

export const getDocuments = async () => {
  const response = await api.get<GetDocumentsResponse>('/documents')
  return response.data
}

export const uploadDocument = async (
  file: File,
  onUploadProgress?: (percent: number) => void
) => {
  const formData = new FormData()
  formData.append('file', file)

  const response = await api.post<UploadDocumentResponse>(
    '/documents/upload',
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (!onUploadProgress || !progressEvent.total) return
        const percent = Math.round(
          (progressEvent.loaded * 100) / progressEvent.total
        )
        onUploadProgress(percent)
      },
    }
  )

  return response.data
}

export const processDocument = async (documentId: string) => {
  const response = await api.post<ProcessDocumentResponse>(
    `/documents/${documentId}/process`
  )
  return response.data
}
