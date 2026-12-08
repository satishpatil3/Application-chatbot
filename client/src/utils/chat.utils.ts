export const formatChatTitle = (message: string): string => {
  const title = message.trim()

  if (title.length > 30) {
    return `${title.substring(0, 30)}...`
  }

  return title || 'New Chat'
}

export const formatMessageDate = (date: string): string => {
  return new Date(date).toLocaleDateString()
}