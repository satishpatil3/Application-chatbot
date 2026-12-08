import { useState } from 'react'
import { Send } from 'lucide-react'

interface ChatInputProps {
  onSend: (message: string) => void
  disabled?: boolean
}

const ChatInput = ({ onSend, disabled = false }: ChatInputProps) => {
  const [input, setInput] = useState('')

  const handleSend = () => {
    if (disabled) return
    const message = input.trim()

    if (!message) return

    onSend(message)
    setInput('')
  }

  return (
    <div className="w-full px-4 pb-5">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-end gap-3 rounded-2xl border border-gray-300 bg-white p-3 shadow-sm focus-within:border-gray-500">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleSend()
              }
            }}
            disabled={disabled}
            placeholder="Ask anything about your documents..."
            rows={1}
            className="max-h-32 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-sm outline-none disabled:opacity-60"
          />

          <button
            type="button"
            onClick={handleSend}
            disabled={disabled || !input.trim()}
            aria-label="Send message"
            className="rounded-xl bg-gray-900 p-3 text-white hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-30"
          >
            <Send size={17} />
          </button>
        </div>

        <p className="mt-3 text-center text-xs text-gray-400">
          Answers are generated using uploaded documents only.
        </p>
      </div>
    </div>
  )
}

export default ChatInput
