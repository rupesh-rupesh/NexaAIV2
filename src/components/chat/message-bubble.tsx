
"use client"

import { useState, useEffect, useRef } from 'react'
import { Message } from '@/lib/chat-store'
import { cn } from '@/lib/utils'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { Copy, ThumbsUp, ThumbsDown, Volume2, RotateCcw, Check, Loader2, FileIcon, Download, Zap, FileText, Pencil, X as CloseIcon } from 'lucide-react'
import { textToSpeech } from '@/ai/flows/text-to-speech-flow'
import { useToast } from '@/hooks/use-toast'
import { useUser } from '@/firebase'
import { Textarea } from '@/components/ui/textarea'

interface MessageBubbleProps {
  message: Message
  onRegenerate?: (messageId: string) => void
  onEdit?: (messageId: string, newContent: string) => void
}

export function MessageBubble({ message, onRegenerate, onEdit }: MessageBubbleProps) {
  const isAi = message.role === 'model'
  const { user } = useUser()
  const [copied, setCopied] = useState(false)
  const [liked, setLiked] = useState<boolean | null>(null)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [displayedContent, setDisplayedContent] = useState(message.content)
  const [isTyping, setIsTyping] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editContent, setEditContent] = useState(message.content)
  const editRef = useRef<HTMLTextAreaElement>(null)
  const { toast } = useToast()
  
  const userAvatar = user?.photoURL || `https://picsum.photos/seed/${user?.uid || 'guest'}/100/100`
  const userDisplayName = user?.displayName || "You"

  useEffect(() => {
    const isRecent = Date.now() - new Date(message.timestamp).getTime() < 1000
    if (isAi && isRecent) {
      setIsTyping(true)
      setDisplayedContent("")
      let index = 0
      const interval = setInterval(() => {
        setDisplayedContent(message.content.slice(0, index + 1))
        index++
        if (index >= message.content.length) {
          clearInterval(interval)
          setIsTyping(false)
        }
      }, 12)
      return () => clearInterval(interval)
    } else {
      setDisplayedContent(message.content)
      setIsTyping(false)
    }
  }, [isAi, message.content, message.timestamp])

  useEffect(() => {
    if (isEditing && editRef.current) {
      editRef.current.focus()
      editRef.current.style.height = 'auto'
      editRef.current.style.height = `${editRef.current.scrollHeight}px`
    }
  }, [isEditing])

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Copy failed",
        description: "Could not copy message."
      })
    }
  }

  const handleTTS = async () => {
    if (isSpeaking) return
    setIsSpeaking(true)
    try {
      const { media } = await textToSpeech(message.content)
      const audio = new Audio(media)
      audio.onended = () => setIsSpeaking(false)
      audio.onerror = () => setIsSpeaking(false)
      await audio.play()
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Audio failed",
        description: "Could not generate speech."
      })
      setIsSpeaking(false)
    }
  }

  const handleSaveEdit = () => {
    if (editContent.trim() && editContent !== message.content) {
      onEdit?.(message.id, editContent.trim())
    }
    setIsEditing(false)
  }

  return (
    <div className={cn(
      "group flex w-full flex-col gap-2 py-6 transition-colors duration-300",
      isAi ? "bg-muted/5" : "bg-transparent"
    )}>
      <div className="mx-auto flex w-full max-w-3xl gap-4 px-4 sm:px-6">
        <div className="flex-shrink-0 pt-0.5">
          {isAi ? (
            <div className="h-9 w-9 bg-primary rounded-full flex items-center justify-center shadow-lg shadow-primary/20">
              <Zap className="h-5 w-5 text-white fill-current" />
            </div>
          ) : (
            <div className="relative h-9 w-9 overflow-hidden rounded-full border border-border/50 bg-accent shadow-sm">
              <Image
                src={userAvatar}
                alt="User"
                fill
                className="object-cover"
                data-ai-hint="user profile"
              />
            </div>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-center justify-between">
            <div className="text-[13px] font-bold tracking-tight text-foreground/90">
              {isAi ? "NexaAI" : userDisplayName}
            </div>
            {!isAi && !isEditing && (
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => setIsEditing(true)}
                className="h-8 w-8 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:bg-primary/10 hover:text-primary"
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
          
          {message.attachments && message.attachments.length > 0 && !isEditing && (
            <div className="flex flex-wrap gap-2 mt-2 mb-2">
              {message.attachments.map((file, i) => (
                <div key={i} className="relative group max-w-[280px] rounded-xl overflow-hidden border bg-background shadow-sm hover:shadow-md transition-all">
                  {file.type.startsWith('image/') ? (
                    <div className="relative aspect-video w-60">
                      <Image 
                        src={file.url} 
                        alt={file.name} 
                        fill 
                        className="object-cover" 
                      />
                    </div>
                  ) : file.type.startsWith('video/') ? (
                    <div className="w-64 aspect-video bg-black flex items-center justify-center">
                      <video 
                        src={file.url} 
                        controls 
                        className="w-full h-full"
                      />
                    </div>
                  ) : (
                    <div className="flex items-center gap-3 p-3">
                      <div className="p-2 rounded-lg bg-muted">
                        {file.type.includes('pdf') ? (
                          <FileText className="h-4 w-4 text-primary" />
                        ) : (
                          <FileIcon className="h-4 w-4 text-muted-foreground" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-bold truncate">{file.name}</div>
                        <div className="text-[10px] text-muted-foreground uppercase tracking-wider">{file.type.split('/')[1] || 'file'}</div>
                      </div>
                      <a href={file.url} download={file.name} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground">
                        <Download className="h-4 w-4" />
                      </a>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="prose prose-sm dark:prose-invert max-w-none text-[15px] leading-relaxed tracking-normal break-words whitespace-pre-wrap text-foreground/90 font-medium">
            {isEditing ? (
              <div className="mt-2 space-y-3">
                <Textarea
                  ref={editRef}
                  value={editContent}
                  onChange={(e) => {
                    setEditContent(e.target.value)
                    e.target.style.height = 'auto'
                    e.target.style.height = `${e.target.scrollHeight}px`
                  }}
                  className="min-h-[60px] w-full rounded-2xl bg-muted/50 border-primary/20 focus-visible:ring-primary shadow-inner"
                />
                <div className="flex items-center gap-2 justify-end">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => {
                      setIsEditing(false)
                      setEditContent(message.content)
                    }}
                    className="rounded-xl h-9 px-4 font-bold"
                  >
                    Cancel
                  </Button>
                  <Button 
                    size="sm" 
                    onClick={handleSaveEdit}
                    className="rounded-xl h-9 px-4 font-bold shadow-lg shadow-primary/20"
                  >
                    Save & Send
                  </Button>
                </div>
              </div>
            ) : (
              <>
                {displayedContent}
                {isTyping && (
                  <span className="inline-flex w-1.5 h-4 ml-1 bg-primary animate-pulse align-middle rounded-full" />
                )}
              </>
            )}
          </div>

          {isAi && !isTyping && (
            <div className="flex items-center gap-1 mt-4 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-8 w-8 rounded-lg text-muted-foreground hover:bg-primary/10 hover:text-primary"
                onClick={handleCopy}
                title="Copy"
              >
                {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
              </Button>
              <Button 
                variant="ghost" 
                size="icon" 
                className={cn("h-8 w-8 rounded-lg text-muted-foreground hover:bg-primary/10 hover:text-primary", isSpeaking && "animate-pulse text-primary")}
                onClick={handleTTS}
                disabled={isSpeaking}
                title="Speak"
              >
                {isSpeaking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Volume2 className="h-4 w-4" />}
              </Button>
              <Button 
                variant="ghost" 
                size="icon" 
                className={cn("h-8 w-8 rounded-lg text-muted-foreground hover:bg-primary/10 hover:text-primary", liked === true && "text-primary bg-primary/10")}
                onClick={() => setLiked(prev => prev === true ? null : true)}
              >
                <ThumbsUp className={cn("h-4 w-4", liked === true && "fill-current")} />
              </Button>
              <Button 
                variant="ghost" 
                size="icon" 
                className={cn("h-8 w-8 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive", liked === false && "text-destructive bg-destructive/10")}
                onClick={() => setLiked(prev => prev === false ? null : false)}
              >
                <ThumbsDown className={cn("h-4 w-4", liked === false && "fill-current")} />
              </Button>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-8 w-8 rounded-lg text-muted-foreground hover:bg-primary/10 hover:text-primary"
                onClick={() => onRegenerate?.(message.id)}
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
