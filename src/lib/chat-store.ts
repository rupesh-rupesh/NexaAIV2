
"use client"

import { useState, useEffect } from 'react'

export type Attachment = {
  name: string
  type: string
  url: string // data URI or URL
}

export type Message = {
  id: string
  role: 'user' | 'model'
  content: string
  timestamp: string
  attachments?: Attachment[]
}

export type Conversation = {
  id: string
  title: string
  messages: Message[]
  lastUpdate: string
}

const STORAGE_KEY = 'chatty_clone_conversations'

export function useChatStore() {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [isLoaded, setIsLoaded] = useState(false)

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        setConversations(parsed)
      } catch (e) {
        console.error('Failed to parse conversations', e)
      }
    }
    setIsLoaded(true)
  }, [])

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations))
    }
  }, [conversations, isLoaded])

  const createConversation = () => {
    const newId = Math.random().toString(36).substring(7)
    const newConv: Conversation = {
      id: newId,
      title: 'New Chat',
      messages: [],
      lastUpdate: new Date().toISOString()
    }
    setConversations(prev => [newConv, ...prev])
    setActiveId(newId)
    return newId
  }

  const deleteConversation = (id: string) => {
    setConversations(prev => prev.filter(c => c.id !== id))
    if (activeId === id) setActiveId(null)
  }

  const addMessage = (conversationId: string, message: Omit<Message, 'id' | 'timestamp'>) => {
    const fullMessage: Message = {
      ...message,
      id: Math.random().toString(36).substring(7),
      timestamp: new Date().toISOString()
    }

    setConversations(prev => prev.map(conv => {
      if (conv.id === conversationId) {
        const updatedMessages = [...conv.messages, fullMessage]
        // Auto-update title if it's the first message
        const title = conv.messages.length === 0 && message.role === 'user' 
          ? message.content.substring(0, 30) + (message.content.length > 30 ? '...' : '')
          : conv.title

        return {
          ...conv,
          messages: updatedMessages,
          title,
          lastUpdate: new Date().toISOString()
        }
      }
      return conv
    }))
  }

  const deleteMessage = (conversationId: string, messageId: string) => {
    setConversations(prev => prev.map(conv => {
      if (conv.id === conversationId) {
        return {
          ...conv,
          messages: conv.messages.filter(m => m.id !== messageId),
          lastUpdate: new Date().toISOString()
        }
      }
      return conv
    }))
  }

  return {
    conversations,
    activeId,
    setActiveId,
    createConversation,
    deleteConversation,
    addMessage,
    deleteMessage,
    isLoaded
  }
}
