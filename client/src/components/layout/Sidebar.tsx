import { useNavigate } from 'react-router-dom'
import {
  LoaderCircle,
  LogOut,
  MessageSquare,
  PanelLeftClose,
  Plus,
  Trash2,
  User,
} from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import type { Conversation } from '../../types/chat.types'

interface SidebarProps {
  conversations: Conversation[]
  activeConversationId: string | null
  loadingConversations: boolean
  onNewChat: () => void
  onSelectConversation: (id: string) => void
  onDeleteConversation: (id: string) => void
  onClose: () => void
}

const Sidebar = ({
  conversations,
  activeConversationId,
  loadingConversations,
  onNewChat,
  onSelectConversation,
  onDeleteConversation,
  onClose,
}: SidebarProps) => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 z-20 bg-black/30 md:hidden"
        aria-hidden="true"
      />

      <aside className="fixed inset-y-0 left-0 z-30 flex w-68 shrink-0 flex-col border-r border-gray-200 bg-gray-50 p-3 md:static md:w-64">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="px-1 text-lg font-semibold">Knowledge AI</h1>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="rounded-lg p-2 hover:bg-gray-200"
          >
            <PanelLeftClose size={19} />
          </button>
        </div>

        <button
          type="button"
          onClick={onNewChat}
          className="flex items-center gap-3 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-medium hover:bg-gray-100"
        >
          <Plus size={18} />
          <span>New chat</span>
        </button>

        <div className="mt-6 flex min-h-0 flex-1 flex-col">
          <p className="mb-2 px-2 text-xs font-semibold tracking-wide text-gray-500">
            RECENT CHATS
          </p>

          <div className="flex-1 space-y-1 overflow-y-auto pr-1">
            {loadingConversations ? (
              <div className="flex items-center gap-2 px-3 py-2 text-xs text-gray-500">
                <LoaderCircle size={14} className="animate-spin" />
                <span>Loading chats...</span>
              </div>
            ) : conversations.length === 0 ? (
              <p className="px-3 py-2 text-xs text-gray-400">
                No conversations yet.
              </p>
            ) : (
              conversations.map((chat) => {
                const isActive = chat.id === activeConversationId
                return (
                  <div
                    key={chat.id}
                    className={`group flex items-center gap-1 rounded-lg transition ${
                      isActive
                        ? 'bg-gray-200 text-gray-900'
                        : 'text-gray-700 hover:bg-gray-200/70'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectConversation(chat.id)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2 text-left text-sm"
                    >
                      <MessageSquare size={15} className="shrink-0" />
                      <span className="truncate">{chat.title}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteConversation(chat.id)}
                      title="Delete conversation"
                      aria-label={`Delete ${chat.title}`}
                      className="mr-1 rounded p-1.5 text-gray-400 opacity-0 transition hover:bg-gray-300/70 hover:text-red-600 group-hover:opacity-100 focus:opacity-100"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )
              })
            )}
          </div>
        </div>

        <div className="mt-3 border-t border-gray-200 pt-3">
          <div className="flex items-center gap-2.5 rounded-lg p-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-200 text-gray-700">
              <User size={16} />
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">
                {user?.name || 'User Account'}
              </p>
              <p className="truncate text-xs text-gray-500">
                {user?.email || 'Knowledge Assistant'}
              </p>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              title="Logout"
              aria-label="Logout"
              className="rounded-lg p-2 text-gray-600 hover:bg-gray-200 hover:text-gray-900"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}

export default Sidebar
