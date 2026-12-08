import { PanelLeftOpen, Plus } from 'lucide-react'

interface ChatHeaderProps {
  sidebarOpen: boolean
  onOpenSidebar: () => void
  onNewChat: () => void
}

const ChatHeader = ({
  sidebarOpen,
  onOpenSidebar,
  onNewChat,
}: ChatHeaderProps) => {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-gray-200 bg-white px-4 sm:px-5">
      <div className="flex items-center gap-2">
        {!sidebarOpen && (
          <button
            type="button"
            onClick={onOpenSidebar}
            aria-label="Open sidebar"
            className="rounded-lg p-2 hover:bg-gray-100"
          >
            <PanelLeftOpen size={19} />
          </button>
        )}

        <h2 className="text-sm font-semibold text-gray-800">
          Application Knowledge Assistant
        </h2>
      </div>

      {!sidebarOpen && (
        <button
          type="button"
          onClick={onNewChat}
          className="flex items-center gap-1.5 rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
        >
          <Plus size={14} />
          <span>New chat</span>
        </button>
      )}
    </header>
  )
}

export default ChatHeader
