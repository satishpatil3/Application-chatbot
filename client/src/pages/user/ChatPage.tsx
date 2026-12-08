import { useCallback, useEffect, useState } from 'react'
import axios from 'axios'
import Sidebar from '../../components/layout/Sidebar'
import ChatHeader from '../../components/layout/ChatHeader'
import ChatMessages from '../../components/chat/ChatMessages'
import ChatInput from '../../components/chat/ChatInput'
import {
  deleteConversation,
  getConversationMessages,
  getConversations,
  sendChatMessage,
} from '../../services/chat.service'
import type { Conversation, Message } from '../../types/chat.types'

const ChatPage = () => {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [activeConversationId, setActiveConversationId] = useState<
    string | null
  >(null)
  const [messagesByChat, setMessagesByChat] = useState<
    Record<string, Message[]>
  >({})
  const [draftMessages, setDraftMessages] = useState<Message[]>([])
  const [loadingConversations, setLoadingConversations] = useState(true)
  const [isSending, setIsSending] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  )

  const currentMessages = activeConversationId
    ? messagesByChat[activeConversationId] || []
    : draftMessages

  const loadConversations = useCallback(async () => {
    try {
      setLoadingConversations(true)
      const data = await getConversations()
      const mapped: Conversation[] = (data.conversations || []).map((c) => ({
        id: c.id || c._id || '',
        title: c.title || 'Untitled chat',
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
      }))
      setConversations(mapped.filter((c) => c.id))
    } catch {
      // If /api/conversations is not yet mounted on the backend, keep local list
    } finally {
      setLoadingConversations(false)
    }
  }, [])

  useEffect(() => {
    loadConversations()
  }, [loadConversations])

  const handleSelectConversation = async (id: string) => {
    setActiveConversationId(id)
    if (window.innerWidth < 768) {
      setSidebarOpen(false)
    }

    if (messagesByChat[id]) return

    try {
      const data = await getConversationMessages(id)
      const mapped: Message[] = (data.messages || []).map((m, idx) => ({
        id: m.id || m._id || `${id}-${idx}`,
        role: m.role,
        content: m.content,
        sources: m.sources,
        createdAt: m.createdAt,
      }))
      setMessagesByChat((prev) => ({ ...prev, [id]: mapped }))
    } catch {
      // Keep empty/local messages if endpoint is unavailable
    }
  }

  const handleDeleteConversation = async (id: string) => {
    try {
      await deleteConversation(id)
    } catch {
      // Remove locally even if backend route is not mounted
    }

    setConversations((prev) => prev.filter((c) => c.id !== id))
    setMessagesByChat((prev) => {
      const next = { ...prev }
      delete next[id]
      return next
    })

    if (activeConversationId === id) {
      setActiveConversationId(null)
      setDraftMessages([])
    }
  }

  const handleNewChat = () => {
    setActiveConversationId(null)
    setDraftMessages([])
    if (window.innerWidth < 768) {
      setSidebarOpen(false)
    }
  }

  const handleSend = async (content: string) => {
    if (isSending) return

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content,
      createdAt: new Date().toISOString(),
    }

    const targetChatId = activeConversationId

    if (targetChatId) {
      setMessagesByChat((prev) => ({
        ...prev,
        [targetChatId]: [...(prev[targetChatId] || []), userMsg],
      }))
    } else {
      setDraftMessages((prev) => [...prev, userMsg])
    }

    try {
      setIsSending(true)
      const response = await sendChatMessage({
        conversationId: targetChatId,
        message: content,
      })

      const assistantMsg: Message = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: response.answer,
        sources: response.sources,
        createdAt: new Date().toISOString(),
      }

      const resolvedChatId = response.conversationId

      if (!targetChatId && resolvedChatId) {
        setActiveConversationId(resolvedChatId)
        setMessagesByChat((prev) => ({
          ...prev,
          [resolvedChatId]: [userMsg, assistantMsg],
        }))
        setDraftMessages([])
        setConversations((prev) => [
          {
            id: resolvedChatId,
            title: response.title || content.slice(0, 40),
            updatedAt: new Date().toISOString(),
          },
          ...prev.filter((c) => c.id !== resolvedChatId),
        ])
      } else if (targetChatId) {
        setMessagesByChat((prev) => ({
          ...prev,
          [targetChatId]: [...(prev[targetChatId] || []), assistantMsg],
        }))
      }
    } catch (err) {
      let errorText = 'Unable to get a response. Please try again.'
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 404) {
          errorText =
            'The chat endpoint (/api/chat) is not yet available on the backend server. Your message has been recorded locally.'
        } else {
          errorText = err.response?.data?.message || errorText
        }
      }

      const errorMsg: Message = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        content: errorText,
        isError: true,
        createdAt: new Date().toISOString(),
      }

      if (targetChatId) {
        setMessagesByChat((prev) => ({
          ...prev,
          [targetChatId]: [...(prev[targetChatId] || []), errorMsg],
        }))
      } else {
        const localId = `local-${Date.now()}`
        setActiveConversationId(localId)
        setMessagesByChat((prev) => ({
          ...prev,
          [localId]: [userMsg, errorMsg],
        }))
        setDraftMessages([])
        setConversations((prev) => [
          {
            id: localId,
            title: content.slice(0, 40),
            updatedAt: new Date().toISOString(),
          },
          ...prev,
        ])
      }
    } finally {
      setIsSending(false)
    }
  }

  return (
    <div className="flex h-screen bg-white text-gray-900">
      {sidebarOpen && (
        <Sidebar
          conversations={conversations}
          activeConversationId={activeConversationId}
          loadingConversations={loadingConversations}
          onNewChat={handleNewChat}
          onSelectConversation={handleSelectConversation}
          onDeleteConversation={handleDeleteConversation}
          onClose={() => setSidebarOpen(false)}
        />
      )}

      <main className="flex min-w-0 flex-1 flex-col">
        <ChatHeader
          sidebarOpen={sidebarOpen}
          onOpenSidebar={() => setSidebarOpen(true)}
          onNewChat={handleNewChat}
        />

        <ChatMessages
          messages={currentMessages}
          isSending={isSending}
          onSuggestionClick={handleSend}
        />

        <ChatInput onSend={handleSend} disabled={isSending} />
      </main>
    </div>
  )
}

export default ChatPage
