
"use client"

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { SidebarProvider, SidebarInset, SidebarTrigger } from '@/components/ui/sidebar'
import { AppSidebar } from '@/components/chat/app-sidebar'
import { MessageBubble } from '@/components/chat/message-bubble'
import { ChatInput } from '@/components/chat/chat-input'
import { useChatStore, Attachment } from '@/lib/chat-store'
import { aiConversationalResponse } from '@/ai/flows/ai-conversational-response-flow'
import { Sparkles, MessageSquarePlus, Zap, Info, Loader2 } from 'lucide-react'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Card } from '@/components/ui/card'
import { Toaster } from '@/components/ui/toaster'
import { useUser } from '@/firebase'

export default function ChatPage() {
  const { user, isUserLoading } = useUser()
  const router = useRouter()
  const { conversations, activeId, addMessage, deleteMessage, isLoaded, createConversation } = useChatStore()
  const [isTyping, setIsTyping] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  const activeConversation = conversations.find(c => c.id === activeId)
  const messages = activeConversation?.messages || []

  // Auth Guard
  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login')
    }
  }, [user, isUserLoading, router])

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth'
      })
    }
  }, [messages, isTyping])

  const handleSendMessage = async (content: string, attachments?: Attachment[]) => {
    let targetId = activeId
    if (!targetId) {
      targetId = createConversation()
    }

    // Add user message
    addMessage(targetId, { role: 'user', content, attachments })
    await generateAIResponse(targetId, content, attachments)
  }

  const generateAIResponse = async (conversationId: string, userMessage: string, attachments?: Attachment[]) => {
    setIsTyping(true)
    try {
      const history = (conversations.find(c => c.id === conversationId)?.messages || [])
        .map(m => ({
          role: m.role,
          content: m.content
        }))

      const result = await aiConversationalResponse({
        message: userMessage,
        conversationHistory: history,
        attachments: attachments?.map(a => ({ url: a.url, type: a.type }))
      })

      addMessage(conversationId, { role: 'model', content: result.response })
    } catch (error) {
      console.error('AI Response failed', error)
      addMessage(conversationId, { 
        role: 'model', 
        content: "I'm sorry, I encountered an error processing your request. Please try again." 
      })
    } finally {
      setIsTyping(false)
    }
  }

  const handleRegenerate = async (messageId: string) => {
    if (!activeId) return
    
    // Find the message to regenerate
    const messageIndex = messages.findIndex(m => m.id === messageId)
    if (messageIndex === -1) return

    // Find the last user message before this AI message
    let lastUserMessage = ""
    let lastAttachments: Attachment[] | undefined
    for (let i = messageIndex - 1; i >= 0; i--) {
      if (messages[i].role === 'user') {
        lastUserMessage = messages[i].content
        lastAttachments = messages[i].attachments
        break
      }
    }

    if (!lastUserMessage) return

    // Remove the current AI message and everything after it
    const messagesToRemove = messages.slice(messageIndex).map(m => m.id)
    messagesToRemove.forEach(id => deleteMessage(activeId, id))

    // Re-trigger AI response
    await generateAIResponse(activeId, lastUserMessage, lastAttachments)
  }

  if (isUserLoading || !user || !isLoaded) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="flex flex-col h-screen overflow-hidden bg-background">
        <header className="flex h-14 items-center gap-4 border-b bg-card/50 px-4 backdrop-blur-md sticky top-0 z-10">
          <SidebarTrigger />
          <div className="flex-1">
            <h1 className="text-sm font-semibold truncate max-w-[200px] sm:max-w-md">
              {activeConversation?.title || "Chatty Clone"}
            </h1>
          </div>
        </header>

        <main className="flex-1 overflow-hidden flex flex-col relative">
          <ScrollArea ref={scrollRef} className="flex-1">
            <div className="flex flex-col min-h-full">
              {messages.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center p-8 gap-12 mt-12 sm:mt-24">
                  <div className="flex flex-col items-center gap-4 animate-in fade-in slide-in-from-bottom-4 duration-1000">
                    <div className="relative h-16 w-16 bg-primary rounded-3xl flex items-center justify-center shadow-2xl shadow-primary/20">
                      <Zap className="h-8 w-8 text-primary-foreground" />
                    </div>
                    <h2 className="text-3xl font-bold tracking-tight text-center">
                      How can I help you today?
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-2xl px-4 animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-300">
                    {[
                      { icon: <Sparkles className="h-4 w-4" />, title: "Summarize this article", desc: "Paste your link here" },
                      { icon: <MessageSquarePlus className="h-4 w-4" />, title: "Brainstorm ideas", desc: "For a new content strategy" },
                      { icon: <Zap className="h-4 w-4" />, title: "Write a poem", desc: "About a sunset on Mars" },
                      { icon: <Info className="h-4 w-4" />, title: "Code assistance", desc: "Help me debug this React component" }
                    ].map((card, i) => (
                      <Card 
                        key={i} 
                        className="group p-4 bg-card hover:bg-accent/5 cursor-pointer border-border/50 hover:border-primary/30 transition-all duration-300"
                        onClick={() => handleSendMessage(card.title)}
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                            {card.icon}
                          </div>
                          <div>
                            <h3 className="font-medium text-sm">{card.title}</h3>
                            <p className="text-xs text-muted-foreground">{card.desc}</p>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="py-4">
                  {messages.map((m) => (
                    <MessageBubble key={m.id} message={m} onRegenerate={handleRegenerate} />
                  ))}
                  {isTyping && (
                    <div className="group flex w-full flex-col gap-2 py-8 bg-muted/30">
                      <div className="mx-auto flex w-full max-w-3xl gap-4 px-4">
                        <div className="flex-shrink-0">
                          <div className="h-8 w-8 bg-primary rounded-full animate-pulse flex items-center justify-center shadow-sm" />
                        </div>
                        <div className="flex items-center gap-1.5 pt-2">
                          <span className="w-1.5 h-1.5 bg-primary/40 rounded-full animate-bounce [animation-delay:-0.3s]" />
                          <span className="w-1.5 h-1.5 bg-primary/40 rounded-full animate-bounce [animation-delay:-0.15s]" />
                          <span className="w-1.5 h-1.5 bg-primary/40 rounded-full animate-bounce" />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </ScrollArea>

          <div className="bg-gradient-to-t from-background via-background/95 to-transparent pt-12">
            <ChatInput onSend={handleSendMessage} disabled={isTyping} />
          </div>
        </main>
      </SidebarInset>
      <Toaster />
    </SidebarProvider>
  )
}
