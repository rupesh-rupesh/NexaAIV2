
"use client"

import { useState, useEffect } from 'react'
import { Message } from '@/lib/chat-store'
import { cn } from '@/lib/utils'
import Image from 'next/image'
import { PlaceHolderImages } from '@/lib/placeholder-images'
import { Button } from '@/components/ui/button'
import { Copy, ThumbsUp, ThumbsDown, Volume2, RotateCcw, Check, Loader2, FileIcon, Download } from 'lucide-react'
import { textToSpeech } from '@/ai/flows/text-to-speech-flow'
import { useToast } from '@/hooks/use-toast'

interface MessageBubbleProps {
  message: Message
  onRegenerate?: (messageId: string) => void
}

export function MessageBubble({ message, onRegenerate }: MessageBubbleProps) {
  const isAi = message.role === 'model'
  const [copied, setCopied] = useState(false)
  const [liked, setLiked] = useState<boolean | null>(null)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [displayedContent, setDisplayedContent] = useState(message.content)
  const [isTyping, setIsTyping] = useState(false)
  const { toast } = useToast()
  
  const userAvatarObj = PlaceHolderImages.find(img => img.id === 'user-avatar')
  const aiAvatarObj = PlaceHolderImages.find(img => img.id === 'ai-avatar')
  
  const userAvatar = userAvatarObj?.imageUrl || "https://picsum.photos/seed/user/100/100"
  const aiAvatar = aiAvatarObj?.imageUrl || "https://picsum.photos/seed/ai/100/100"

  // Typewriter effect for AI messages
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
      }, 15) // Speed of typing
      return () => clearInterval(interval)
    } else {
      setDisplayedContent(message.content)
      setIsTyping(false)
    }
  }, [isAi, message.content, message.timestamp])

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Copy failed",
        description: "Could not copy message to clipboard."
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
      console.error('TTS failed', err)
      toast({
        variant: "destructive",
        title: "Audio failed",
        description: "Could not generate speech for this message."
      })
      setIsSpeaking(false)
    }
  }

  const handleLike = () => setLiked(prev => prev === true ? null : true)
  const handleDislike = () => setLiked(prev => prev === false ? null : false)

  return (
    <div className={cn(
      "group flex w-full flex-col gap-2 py-8 transition-colors duration-200",
      isAi ? "bg-muted/30" : "bg-transparent"
    )}>
      <div className="mx-auto flex w-full max-w-3xl gap-4 px-4">
        <div className="flex-shrink-0">
          <div className={cn(
            "relative h-8 w-8 overflow-hidden rounded-full border shadow-sm",
            isAi ? "bg-primary" : "bg-accent"
          )}>
            <Image
              src={isAi ? aiAvatar : userAvatar}
              alt={isAi ? "AI" : "User"}
              fill
              className="object-cover"
              data-ai-hint={isAi ? "ai robot" : "user profile"}
            />
          </div>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold opacity-80">
              {isAi ? "Chatty" : "You"}
            </div>
            <div className="text-[10px] text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity">
              {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </div>
          </div>
          
          {message.attachments && message.attachments.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {message.attachments.map((file, i) => (
                <div key={i} className="relative group max-w-[240px] rounded-lg overflow-hidden border bg-background shadow-sm transition-transform hover:scale-[1.02]">
                  {file.type.startsWith('image/') ? (
                    <div className="relative aspect-video w-60">
                      <Image 
                        src={file.url} 
                        alt={file.name} 
                        fill 
                        className="object-cover" 
                      />
                    </div>
                  ) : (
                    <div className="flex items-center gap-3 p-3">
                      <div className="p-2 rounded-md bg-muted">
                        <FileIcon className="h-5 w-5 text-muted-foreground" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-medium truncate">{file.name}</div>
                        <div className="text-[10px] text-muted-foreground uppercase">{file.type.split('/')[1] || file.type}</div>
                      </div>
                      <a 
                        href={file.url} 
                        download={file.name}
                        className="p-1.5 rounded-md hover:bg-muted text-muted-foreground transition-colors"
                      >
                        <Download className="h-4 w-4" />
                      </a>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="prose prose-sm dark:prose-invert max-w-none text-base leading-relaxed break-words whitespace-pre-wrap relative">
            {displayedContent}
            {isTyping && (
              <span className="inline-block w-1.5 h-4 ml-1 bg-primary animate-pulse align-middle" />
            )}
          </div>

          {isAi && !isTyping && (
            <div className="flex items-center gap-1 mt-4 opacity-0 group-hover:opacity-100 transition-opacity animate-in fade-in slide-in-from-top-1 duration-300">
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-8 w-8 text-muted-foreground hover:text-primary"
                onClick={handleCopy}
                title="Copy to clipboard"
              >
                {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
              </Button>
              <Button 
                variant="ghost" 
                size="icon" 
                className={cn("h-8 w-8 text-muted-foreground hover:text-primary", isSpeaking && "animate-pulse text-primary")}
                onClick={handleTTS}
                disabled={isSpeaking}
                title="Read aloud"
              >
                {isSpeaking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Volume2 className="h-4 w-4" />}
              </Button>
              <Button 
                variant="ghost" 
                size="icon" 
                className={cn("h-8 w-8 text-muted-foreground hover:text-primary", liked === true && "text-primary bg-primary/10")}
                onClick={handleLike}
                title="Like"
              >
                <ThumbsUp className={cn("h-4 w-4", liked === true && "fill-current")} />
              </Button>
              <Button 
                variant="ghost" 
                size="icon" 
                className={cn("h-8 w-8 text-muted-foreground hover:text-destructive", liked === false && "text-destructive bg-destructive/10")}
                onClick={handleDislike}
                title="Dislike"
              >
                <ThumbsDown className={cn("h-4 w-4", liked === false && "fill-current")} />
              </Button>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-8 w-8 text-muted-foreground hover:text-primary"
                onClick={() => onRegenerate?.(message.id)}
                title="Regenerate"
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
