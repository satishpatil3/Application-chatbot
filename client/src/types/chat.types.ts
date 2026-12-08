export interface SourceCitation {
  documentId?: string
  filename: string
  chunkId?: string
  section?: string
  excerpt?: string
}

export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  sources?: SourceCitation[]
  createdAt?: string
  isError?: boolean
}

export interface Conversation {
  id: string
  title: string
  createdAt?: string
  updatedAt?: string
}

export interface SendChatRequest {
  conversationId: string | null
  message: string
}

export interface SendChatResponse {
  success: boolean
  conversationId: string
  title?: string
  answer: string
  sources?: SourceCitation[]
}

export interface GetConversationsResponse {
  success: boolean
  conversations: Array<{
    _id?: string
    id?: string
    title: string
    createdAt?: string
    updatedAt?: string
  }>
}

export interface GetMessagesResponse {
  success: boolean
  messages: Array<{
    _id?: string
    id?: string
    role: 'user' | 'assistant'
    content: string
    sources?: SourceCitation[]
    createdAt?: string
  }>
}
