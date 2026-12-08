import { useEffect, useRef, useState } from 'react'
import { Bot, FileText, LoaderCircle, User } from 'lucide-react'
import type { Message, SourceCitation } from '../../types/chat.types'

interface ChatMessagesProps {
  messages: Message[]
  isSending: boolean
  onSuggestionClick?: (text: string) => void
}

const SUGGESTED_QUESTIONS = [
  'How do I reset my password?',
  'Who can manage user roles and permissions?',
  'Where can I find application reports?',
]

const SourceChips = ({ sources }: { sources: SourceCitation[] }) => {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null)

  if (sources.length === 0) return null

  return (
    <div className="mt-3 border-t border-gray-100 pt-2.5">
      <p className="mb-1.5 text-xs font-medium text-gray-500">Sources</p>
      <div className="flex flex-wrap gap-1.5">
        {sources.map((src, idx) => {
          const isExpanded = expandedIndex === idx
          return (
            <button
              key={`${src.filename}-${src.chunkId || idx}`}
              type="button"
              onClick={() =>
                setExpandedIndex(isExpanded ? null : idx)
              }
              className="inline-flex items-center gap-1.5 rounded-md border border-gray-200 bg-gray-50 px-2 py-1 text-xs text-gray-700 hover:bg-gray-100"
            >
              <FileText size={12} className="shrink-0 text-gray-500" />
              <span className="font-medium">{src.filename}</span>
              {src.section && (
                <span className="text-gray-500">· {src.section}</span>
              )}
            </button>
          )
        })}
      </div>

      {expandedIndex !== null && sources[expandedIndex]?.excerpt && (
        <div className="mt-2 rounded-lg border border-gray-200 bg-gray-50 p-2.5 text-xs text-gray-600">
          {sources[expandedIndex].excerpt}
        </div>
      )}
    </div>
  )
}

const ChatMessages = ({
  messages,
  isSending,
  onSuggestionClick,
}: ChatMessagesProps) => {
  const bottomRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isSending])

  return (
    <section className="flex flex-1 flex-col overflow-y-auto">
      {messages.length === 0 && !isSending ? (
        <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
          <div className="mb-5 rounded-2xl bg-gray-100 p-4">
            <Bot size={32} className="text-gray-700" />
          </div>

          <h2 className="text-2xl font-semibold">How can I help you?</h2>

          <p className="mt-2 max-w-md text-sm text-gray-500">
            Ask questions about the approved application documentation.
            Answers include source references when available.
          </p>

          {onSuggestionClick && (
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onSuggestionClick(q)}
                  className="rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-medium text-gray-700 hover:border-gray-300 hover:bg-gray-50"
                >
                  {q}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8">
          {messages.map((message) => {
            const isUser = message.role === 'user'
            return (
              <div
                key={message.id}
                className={`flex items-start gap-3 ${
                  isUser ? 'justify-end' : 'justify-start'
                }`}
              >
                {!isUser && (
                  <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700">
                    <Bot size={16} />
                  </div>
                )}

                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-7 ${
                    isUser
                      ? 'bg-gray-900 text-white'
                      : message.isError
                        ? 'border border-amber-200 bg-amber-50 text-amber-900'
                        : 'border border-gray-200 bg-white text-gray-900'
                  }`}
                >
                  <div className="whitespace-pre-wrap">{message.content}</div>

                  {!isUser && message.sources && message.sources.length > 0 && (
                    <SourceChips sources={message.sources} />
                  )}
                </div>

                {isUser && (
                  <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-200 text-gray-700">
                    <User size={16} />
                  </div>
                )}
              </div>
            )
          })}

          {isSending && (
            <div className="flex items-start gap-3">
              <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700">
                <Bot size={16} />
              </div>
              <div className="flex items-center gap-2 rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-500">
                <LoaderCircle size={15} className="animate-spin" />
                <span>Searching documentation...</span>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      )}
    </section>
  )
}

export default ChatMessages
