"use client"

import { Message } from '@/lib/chat-store'
import { cn } from '@/lib/utils'
import Image from 'next/image'
import { PlaceHolderImages } from '@/lib/placeholder-images'

interface MessageBubbleProps {
  message: Message
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isAi = message.role === 'model'
  
  const userAvatar = PlaceHolderImages.find(img => img.id === 'user-avatar')?.imageUrl || "https://picsum.photos/seed/user/100/100"
  const aiAvatar = PlaceHolderImages.find(img => img.id === 'ai-avatar')?.imageUrl || "https://picsum.photos/seed/ai/100/100"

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
          <div className="text-sm font-semibold opacity-80">
            {isAi ? "Chatty" : "You"}
          </div>
          <div className="prose prose-sm dark:prose-invert max-w-none text-base leading-relaxed break-words whitespace-pre-wrap">
            {message.content}
          </div>
          <div className="mt-2 text-[10px] text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity">
            {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </div>
        </div>
      </div>
    </div>
  )
}
