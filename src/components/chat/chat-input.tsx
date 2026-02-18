
"use client"

import { useState, useRef, useEffect } from 'react'
import { SendHorizontal, Paperclip, Mic, X, FileIcon, ImageIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Attachment } from '@/lib/chat-store'
import Image from 'next/image'

interface ChatInputProps {
  onSend: (message: string, attachments?: Attachment[]) => void
  disabled?: boolean
}

export function ChatInput({ onSend, disabled }: ChatInputProps) {
  const [input, setInput] = useState('')
  const [attachments, setAttachments] = useState<Attachment[]>([])
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleSend = () => {
    if ((input.trim() || attachments.length > 0) && !disabled) {
      onSend(input.trim(), attachments.length > 0 ? attachments : undefined)
      setInput('')
      setAttachments([])
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files) return

    const newAttachments: Attachment[] = []
    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      const reader = new FileReader()
      
      const fileData = await new Promise<string>((resolve) => {
        reader.onload = (e) => resolve(e.target?.result as string)
        reader.readAsDataURL(file)
      })

      newAttachments.push({
        name: file.name,
        type: file.type,
        url: fileData
      })
    }

    setAttachments(prev => [...prev, ...newAttachments])
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index))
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
      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-2 p-2 rounded-xl bg-card border shadow-sm animate-in fade-in slide-in-from-bottom-2">
          {attachments.map((file, i) => (
            <div key={i} className="relative group rounded-lg overflow-hidden border bg-muted w-20 h-20">
              {file.type.startsWith('image/') ? (
                <Image 
                  src={file.url} 
                  alt={file.name} 
                  fill 
                  className="object-cover" 
                />
              ) : (
                <div className="flex flex-col items-center justify-center h-full p-2 text-center">
                  <FileIcon className="h-6 w-6 text-muted-foreground mb-1" />
                  <span className="text-[10px] truncate w-full">{file.name}</span>
                </div>
              )}
              <button 
                onClick={() => removeAttachment(i)}
                className="absolute top-1 right-1 p-0.5 rounded-full bg-background/80 text-foreground opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="relative flex items-end gap-2 rounded-2xl border bg-card p-2 shadow-lg focus-within:ring-2 focus-within:ring-primary/20 transition-all duration-300">
        <input 
          type="file" 
          multiple 
          className="hidden" 
          ref={fileInputRef} 
          onChange={handleFileChange}
        />
        <Button 
          variant="ghost" 
          size="icon" 
          className="h-10 w-10 shrink-0 text-muted-foreground hover:text-primary"
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled}
        >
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
          {input.trim() || attachments.length > 0 ? (
            <Button 
              onClick={handleSend} 
              disabled={disabled || (!input.trim() && attachments.length === 0)}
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
