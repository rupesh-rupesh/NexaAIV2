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
import { Sparkles, MessageSquarePlus, Zap, Code, Search, ArrowRight, Loader2, Bot, GraduationCap, Brain, Pencil, Rocket } from 'lucide-react'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Toaster } from '@/components/ui/toaster'
import { useUser, useFirestore, useCollection, useDoc, useMemoFirebase, addDocumentNonBlocking, updateDocumentNonBlocking, setDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase'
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

  // Fetch User Profile for AI context
  const userProfileRef = useMemoFirebase(() => (db && user?.uid) ? doc(db, 'users', user.uid) : null, [db, user?.uid]);
  const { data: profile } = useDoc(userProfileRef);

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
    if (!user) {
      toast({
        title: "Guest Mode",
        description: "Please log in to save your chat history and use AI features.",
        variant: "destructive"
      });
      return;
    }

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

      // Use the profile name or the auth name
      const userName = profile?.displayName || user?.displayName || 'Friend';

      const result = await aiConversationalResponse({
        userName,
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
      const isQuotaError = errorMsg.includes('429') || errorMsg.includes('RESOURCE_EXHAUSTED') || errorMsg.includes('quota') || errorMsg.includes('QUOTA_EXCEEDED');
      
      toast({
        variant: "destructive",
        title: isQuotaError ? "NexaAI is catching its breath" : "AI Response Error",
        description: isQuotaError 
          ? "We've hit the API limit. Please wait a minute before sending another message." 
          : "Failed to get a response. Please check your connection."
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

  const handleEditMessage = async (messageId: string, newContent: string) => {
    if (!activeId || !db || !user?.uid || !messages) return
    const messageIndex = messages.findIndex(m => m.id === messageId)
    if (messageIndex === -1) return

    // Update the message content
    updateDocumentNonBlocking(doc(db, 'users', user.uid, 'conversations', activeId, 'messages', messageId), {
      content: newContent,
      timestamp: new Date().toISOString()
    });

    // Delete all subsequent messages
    for (let i = messageIndex + 1; i < messages.length; i++) {
      deleteDocumentNonBlocking(doc(db, 'users', user.uid, 'conversations', activeId, 'messages', messages[i].id));
    }

    // Trigger new AI response
    await generateAIResponse(activeId, newContent, messages[messageIndex].attachments)
  }

  const handleContainerClick = () => {
    if (isMobile && openMobile) setOpenMobile(false)
    else if (!isMobile && open) setOpen(false)
  }

  if (isUserLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  const activeTitle = conversations?.find(c => c.id === activeId)?.title || "New Chat";

  return (
    <>
      <AppSidebar activeId={activeId} setActiveId={setActiveId} />
      <SidebarInset className="flex flex-col h-screen overflow-hidden bg-background">
        <header 
          className="flex h-14 items-center gap-4 border-b border-border/40 bg-background/50 px-4 backdrop-blur-xl sticky top-0 z-20"
          onClick={handleContainerClick}
        >
          <SidebarTrigger onClick={(e) => e.stopPropagation()} />
          <div className="flex-1 min-w-0">
            <h1 className="text-sm font-bold tracking-tight truncate">
              {activeTitle}
            </h1>
          </div>
          <div className="flex items-center gap-3">
             <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/20">
                <Zap className="h-3 w-3 fill-current" />
                <span className="text-[10px] font-bold uppercase tracking-wider">Flash 2.5</span>
             </div>
          </div>
        </header>

        <main 
          className="flex-1 overflow-hidden flex flex-col relative"
          onClick={handleContainerClick}
        >
          <ScrollArea ref={scrollRef} className="flex-1">
            <div className="flex flex-col min-h-full">
              {!messages || messages.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center p-6 gap-12 max-w-5xl mx-auto w-full mt-12 sm:mt-24">
                  <div className="flex flex-col items-center gap-6 text-center animate-in fade-in zoom-in-95 duration-1000">
                    <div className="relative group">
                      <div className="absolute -inset-1 bg-gradient-to-r from-primary to-accent rounded-full blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
                      <div className="relative h-20 w-20 bg-background rounded-full flex items-center justify-center shadow-xl border border-border">
                        <Zap className="h-10 w-10 text-primary fill-current" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <h2 className="text-4xl sm:text-5xl font-black tracking-tighter text-foreground">
                        Hello, I'm <span className="text-primary">NexaAI</span>.
                      </h2>
                      <p className="text-muted-foreground text-lg sm:text-xl max-w-lg font-medium leading-relaxed">
                        Your intelligent companion for coding, exams, startups, and beyond.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 w-full animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-300">
                    {[
                      { 
                        icon: <Code className="h-5 w-5" />, 
                        title: "Coding a project", 
                        desc: "Architect or refactor your code", 
                        prompt: "I want to start a new web project using Next.js and Tailwind. Can you help me architect the file structure and core components?" 
                      },
                      { 
                        icon: <GraduationCap className="h-5 w-5" />, 
                        title: "Preparing for exams", 
                        desc: "Study plans and knowledge quizzes", 
                        prompt: "I have a big exam coming up. Can you help me create a study plan and quiz me on the key concepts of my subject?" 
                      },
                      { 
                        icon: <Brain className="h-5 w-5" />, 
                        title: "Learning concepts", 
                        desc: "Roadmaps for mastering topics", 
                        prompt: "I want to learn a new complex topic. Can you explain it to me using simple analogies and provide a roadmap for mastery?" 
                      },
                      { 
                        icon: <Pencil className="h-5 w-5" />, 
                        title: "Creating content", 
                        desc: "Blog posts, scripts, and brainstorms", 
                        prompt: "Help me brainstorm and outline an engaging blog post or video script about a specific topic." 
                      },
                      { 
                        icon: <Rocket className="h-5 w-5" />, 
                        title: "Building a startup", 
                        desc: "Refine ideas and identify challenges", 
                        prompt: "I have a startup idea. Can you help me refine the value proposition and identify potential market challenges?" 
                      }
                    ].map((card, i) => (
                      <button 
                        key={i} 
                        className="group flex items-start gap-4 p-5 text-left bg-card hover:bg-muted/50 rounded-2xl border border-border transition-all duration-300 shadow-sm hover:shadow-md hover:-translate-y-0.5"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSendMessage(card.prompt);
                        }}
                      >
                        <div className="p-3 rounded-xl bg-muted group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                          {card.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-sm text-foreground mb-0.5">{card.title}</h3>
                          <p className="text-xs text-muted-foreground font-medium line-clamp-2">{card.desc}</p>
                        </div>
                        <ArrowRight className="h-4 w-4 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300 text-primary" />
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="py-4 pb-16">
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
                      onEdit={handleEditMessage}
                    />
                  ))}
                  {isTyping && (
                    <div className="group flex w-full flex-col gap-2 py-6 bg-muted/5">
                      <div className="mx-auto flex w-full max-w-3xl gap-4 px-4 sm:px-6">
                        <div className="flex-shrink-0 pt-0.5">
                          <div className="h-9 w-9 bg-primary rounded-full flex items-center justify-center shadow-lg shadow-primary/20">
                            <Zap className="h-5 w-5 text-white fill-current animate-pulse" />
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 pt-3">
                          <span className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-bounce [animation-delay:-0.3s]" />
                          <span className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-bounce [animation-delay:-0.15s]" />
                          <span className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-bounce" />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </ScrollArea>

          <div 
            className="bg-gradient-to-t from-background via-background/80 to-transparent pt-12 pb-6"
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