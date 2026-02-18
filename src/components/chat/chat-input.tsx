
"use client"

import { useState, useRef, useEffect } from 'react'
import { SendHorizontal, Paperclip, Mic } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'

interface ChatInputProps {
  onSend: (message: string) => void
  disabled?: boolean
}

export function ChatInput({ onSend, disabled }: ChatInputProps) {
  const [input, setInput] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const handleSend = () => {
    if (input.trim() && !disabled) {
      onSend(input.trim())
      setInput('')
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`
    }
  }, [input])

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-8">
      <div className="relative flex items-end gap-2 rounded-2xl border bg-card p-2 shadow-lg focus-within:ring-2 focus-within:ring-primary/20 transition-all duration-300">
        <Button variant="ghost" size="icon" className="h-10 w-10 shrink-0 text-muted-foreground hover:text-primary">
          <Paperclip className="h-5 w-5" />
        </Button>
        
        <Textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Message Chatty..."
          className="min-h-[44px] max-h-48 flex-1 border-none bg-transparent py-3 focus-visible:ring-0 shadow-none resize-none px-0"
          rows={1}
          disabled={disabled}
        />

        <div className="flex items-center gap-1 shrink-0 pb-1 pr-1">
          {input.trim() ? (
            <Button 
              onClick={handleSend} 
              disabled={disabled || !input.trim()}
              className="h-9 w-9 rounded-xl bg-primary hover:bg-primary/90 transition-all active:scale-95"
              size="icon"
            >
              <SendHorizontal className="h-5 w-5" />
            </Button>
          ) : (
            <Button variant="ghost" size="icon" className="h-10 w-10 text-muted-foreground hover:text-primary">
              <Mic className="h-5 w-5" />
            </Button>
          )}
        </div>
      </div>
      <p className="mt-2 text-center text-[10px] text-muted-foreground">
        Chatty Clone can make mistakes. Check important info.
      </p>
    </div>
  )
}
