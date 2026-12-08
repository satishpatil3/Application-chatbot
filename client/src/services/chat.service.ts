import api from './api'
import type {
  GetConversationsResponse,
  GetMessagesResponse,
  SendChatRequest,
  SendChatResponse,
} from '../types/chat.types'

export const sendChatMessage = async (payload: SendChatRequest) => {
  const response = await api.post<SendChatResponse>('/chat', payload)
  return response.data
}

export const getConversations = async () => {
  const response = await api.get<GetConversationsResponse>('/conversations')
  return response.data
}

export const getConversationMessages = async (conversationId: string) => {
  const response = await api.get<GetMessagesResponse>(
    `/conversations/${conversationId}/messages`
  )
  return response.data
}

export const deleteConversation = async (conversationId: string) => {
  const response = await api.delete<{ success: boolean; message?: string }>(
    `/conversations/${conversationId}`
  )
  return response.data
}
