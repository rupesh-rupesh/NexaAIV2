"use client"

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { SidebarProvider, SidebarInset, SidebarTrigger, useSidebar } from '@/components/ui/sidebar'
import { AppSidebar } from '@/components/chat/app-sidebar'
import { MessageBubble } from '@/components/chat/message-bubble'
import { ChatInput } from '@/components/chat/chat-input'
import { Attachment } from '@/lib/chat-store'
import { aiConversationalResponse } from '@/ai/flows/ai-conversational-response-flow'
import { generateChatTitle } from '@/ai/flows/generate-chat-title-flow'
import { Sparkles, MessageSquarePlus, Zap, Code, Search, ArrowRight, Loader2 } from 'lucide-react'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Toaster } from '@/components/ui/toaster'
import { useUser, useFirestore, useCollection, useMemoFirebase, addDocumentNonBlocking, updateDocumentNonBlocking, setDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase'
import { collection, query, orderBy, doc, serverTimestamp } from 'firebase/firestore'
import { useToast } from '@/hooks/use-toast'

function ChatPageContent() {
  const { user, isUserLoading } = useUser()
  const router = useRouter()
  const db = useFirestore()
  const { toast } = useToast()
  const { isMobile, openMobile, setOpenMobile, open, setOpen } = useSidebar()
  const [activeId, setActiveId] = useState<string | null>(null)
  const [isTyping, setIsTyping] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  // Auth Guard
  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login')
    }
  }, [user, isUserLoading, router])

  // Conversations Subscription for titles and sidebar
  const conversationsQuery = useMemoFirebase(() => {
    if (!db || !user?.uid) return null;
    return query(
      collection(db, 'users', user.uid, 'conversations'),
      orderBy('updatedAt', 'desc')
    );
  }, [db, user?.uid]);

  const { data: conversations } = useCollection(conversationsQuery);

  // Messages Subscription
  const messagesQuery = useMemoFirebase(() => {
    if (!db || !user?.uid || !activeId) return null;
    return query(
      collection(db, 'users', user.uid, 'conversations', activeId, 'messages'),
      orderBy('timestamp', 'asc')
    );
  }, [db, user?.uid, activeId]);

  const { data: messages } = useCollection(messagesQuery);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      const scrollContainer = scrollRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTo({
          top: scrollContainer.scrollHeight,
          behavior: 'smooth'
        })
      }
    }
  }, [messages, isTyping])

  const handleSendMessage = async (content: string, attachments?: Attachment[]) => {
    if (!db || !user?.uid) return;
    
    let currentActiveId = activeId;
    let isNewChat = false;

    // Create conversation shell if it doesn't exist
    if (!currentActiveId) {
      isNewChat = true;
      const newConvRef = doc(collection(db, 'users', user.uid, 'conversations'));
      currentActiveId = newConvRef.id;
      
      setDocumentNonBlocking(newConvRef, {
        id: currentActiveId,
        userId: user.uid,
        title: 'New Chat',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }, { merge: true });
      
      setActiveId(currentActiveId);
    }

    const messagesRef = collection(db, 'users', user.uid, 'conversations', currentActiveId, 'messages');
    
    // Add user message
    addDocumentNonBlocking(messagesRef, {
      conversationId: currentActiveId,
      userId: user.uid,
      senderType: 'user',
      content,
      timestamp: new Date().toISOString(),
      attachments: attachments?.map(a => ({ name: a.name, type: a.type, url: a.url })) || []
    });

    // Update conversation timestamp
    updateDocumentNonBlocking(doc(db, 'users', user.uid, 'conversations', currentActiveId), {
      updatedAt: serverTimestamp()
    });

    // Generate relevant title if this is the first message
    if (isNewChat) {
      generateChatTitle({ message: content }).then(res => {
        if (db && user?.uid && currentActiveId) {
          updateDocumentNonBlocking(doc(db, 'users', user.uid, 'conversations', currentActiveId), {
            title: res.title
          });
        }
      }).catch(err => console.error('Failed to generate title:', err));
    }

    await generateAIResponse(currentActiveId, content, attachments);
  }

  const generateAIResponse = async (conversationId: string, userMessage: string, attachments?: Attachment[]) => {
    setIsTyping(true)
    try {
      const history = (messages || [])
        .map(m => ({
          role: m.senderType === 'user' ? 'user' : 'model' as 'user' | 'model',
          content: m.content
        }))

      const result = await aiConversationalResponse({
        message: userMessage,
        conversationHistory: history,
        attachments: attachments?.map(a => ({ 
          url: a.url, 
          type: a.type,
          isImage: a.type.startsWith('image/')
        }))
      })

      if (db && user?.uid) {
        const messagesRef = collection(db, 'users', user.uid, 'conversations', conversationId, 'messages');
        
        addDocumentNonBlocking(messagesRef, {
          conversationId,
          userId: user.uid,
          senderType: 'ai',
          content: result.response,
          timestamp: new Date().toISOString()
        });
        
        updateDocumentNonBlocking(doc(db, 'users', user.uid, 'conversations', conversationId), {
          updatedAt: serverTimestamp()
        });
      }
    } catch (error: any) {
      console.error('AI Flow Error:', error);
      
      const errorMsg = error.message || "";
      const isQuotaError = errorMsg.includes('429') || 
                           errorMsg.includes('RESOURCE_EXHAUSTED') || 
                           errorMsg.includes('quota') ||
                           errorMsg.includes('Too Many Requests') ||
                           errorMsg.includes('QUOTA_EXCEEDED');
      
      toast({
        variant: "destructive",
        title: isQuotaError ? "NexaAI is catching its breath" : "AI Response Error",
        description: isQuotaError 
          ? "We've hit the free tier limit. Please wait a minute before sending another message." 
          : "Failed to get a response from NexaAI. Please check your connection."
      });
    } finally {
      setIsTyping(false)
    }
  }

  const handleRegenerate = async (messageId: string) => {
    if (!activeId || !db || !user?.uid || !messages) return
    
    const messageIndex = messages.findIndex(m => m.id === messageId)
    if (messageIndex === -1) return

    let lastUserMessage = ""
    let lastAttachments: Attachment[] | undefined
    for (let i = messageIndex - 1; i >= 0; i--) {
      if (messages[i].senderType === 'user') {
        lastUserMessage = messages[i].content
        lastAttachments = messages[i].attachments
        break
      }
    }

    if (!lastUserMessage) return

    // Remove the current AI message and everything after it
    for (let i = messageIndex; i < messages.length; i++) {
      deleteDocumentNonBlocking(doc(db, 'users', user.uid, 'conversations', activeId, 'messages', messages[i].id));
    }

    await generateAIResponse(activeId, lastUserMessage, lastAttachments)
  }

  const handleContainerClick = () => {
    if (isMobile && openMobile) {
      setOpenMobile(false)
    } else if (!isMobile && open) {
      setOpen(false)
    }
  }

  if (isUserLoading || !user) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  const activeTitle = conversations?.find(c => c.id === activeId)?.title || "NexaAI";

  return (
    <>
      <AppSidebar activeId={activeId} setActiveId={setActiveId} />
      <SidebarInset className="flex flex-col h-screen overflow-hidden bg-background">
        <header 
          className="flex h-14 items-center gap-4 border-b bg-card/30 px-4 backdrop-blur-md sticky top-0 z-10 cursor-pointer"
          onClick={handleContainerClick}
        >
          <SidebarTrigger onClick={(e) => e.stopPropagation()} />
          <div className="flex-1 min-w-0">
            <h1 className="text-sm font-bold truncate">
              {activeId ? activeTitle : "New Conversation"}
            </h1>
          </div>
          <div className="flex items-center gap-2">
             <div className="hidden sm:flex h-6 w-6 items-center justify-center rounded-md bg-primary/10 text-primary">
                <Zap className="h-3.5 w-3.5" />
             </div>
             <span className="hidden sm:inline text-xs font-semibold text-muted-foreground">Pro Model</span>
          </div>
        </header>

        <main 
          className="flex-1 overflow-hidden flex flex-col relative"
          onClick={handleContainerClick}
        >
          <ScrollArea ref={scrollRef} className="flex-1">
            <div className="flex flex-col min-h-full">
              {!messages || messages.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center p-8 gap-12 max-w-4xl mx-auto w-full mt-8 sm:mt-16">
                  <div className="flex flex-col items-center gap-6 text-center animate-in fade-in slide-in-from-bottom-4 duration-1000">
                    <div className="relative h-20 w-20 bg-primary/10 rounded-3xl flex items-center justify-center shadow-2xl border border-primary/20">
                      <Zap className="h-10 w-10 text-primary" />
                    </div>
                    <div className="space-y-2">
                      <h2 className="text-4xl font-extrabold tracking-tight text-foreground">
                        What can I help with?
                      </h2>
                      <p className="text-muted-foreground text-lg max-w-lg">
                        Ask NexaAI anything, from coding questions to creative brainstorming.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-300">
                    {[
                      { icon: <Code className="h-5 w-5" />, title: "Code assistance", desc: "Help me debug this React component", prompt: "Can you help me debug a React useEffect hook?" },
                      { icon: <Sparkles className="h-5 w-5" />, title: "Creative Writing", desc: "Write a poem about a digital soul", prompt: "Write a short poem about a digital soul in a silicon world." },
                      { icon: <Search className="h-5 w-5" />, title: "Deep Research", desc: "Summarize the history of AI", prompt: "Can you give me a brief summary of the history of Artificial Intelligence?" },
                      { icon: <MessageSquarePlus className="h-5 w-5" />, title: "Brainstorming", desc: "Ideas for a new app project", prompt: "I need some ideas for a weekend coding project." }
                    ].map((card, i) => (
                      <button 
                        key={i} 
                        className="group flex items-start gap-4 p-5 text-left bg-card hover:bg-accent/40 rounded-2xl border border-border/50 hover:border-primary/30 transition-all duration-300 shadow-sm hover:shadow-md"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSendMessage(card.prompt);
                        }}
                      >
                        <div className="p-2.5 rounded-xl bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                          {card.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-sm mb-0.5">{card.title}</h3>
                          <p className="text-xs text-muted-foreground">{card.desc}</p>
                        </div>
                        <ArrowRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0" />
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="py-4 pb-12">
                  {messages.map((m) => (
                    <MessageBubble 
                      key={m.id} 
                      message={{
                        id: m.id,
                        role: m.senderType === 'user' ? 'user' : 'model',
                        content: m.content,
                        timestamp: m.timestamp,
                        attachments: m.attachments
                      }} 
                      onRegenerate={handleRegenerate} 
                    />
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

          <div 
            className="bg-gradient-to-t from-background via-background/95 to-transparent pt-12 pb-4"
            onClick={(e) => e.stopPropagation()}
          >
            <ChatInput onSend={handleSendMessage} disabled={isTyping} />
          </div>
        </main>
      </SidebarInset>
      <Toaster />
    </>
  )
}

export default function ChatPage() {
  return (
    <SidebarProvider>
      <ChatPageContent />
    </SidebarProvider>
  )
}
