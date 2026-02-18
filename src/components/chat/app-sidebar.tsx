
"use client"

import { Plus, MessageSquare, Trash2, Settings, UserCircle, LogOut, Sun, Moon } from 'lucide-react'
import { 
  Sidebar, 
  SidebarHeader, 
  SidebarContent, 
  SidebarFooter, 
  SidebarGroup, 
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuAction,
  useSidebar
} from '@/components/ui/sidebar'
import { Button } from '@/components/ui/button'
import { useChatStore } from '@/lib/chat-store'
import { useTheme } from 'next-themes'
import { cn } from '@/lib/utils'
import { useAuth, useUser } from '@/firebase'
import { signOut } from 'firebase/auth'

export function AppSidebar() {
  const { conversations, activeId, setActiveId, createConversation, deleteConversation } = useChatStore()
  const { theme, setTheme } = useTheme()
  const auth = useAuth()
  const { user } = useUser()

  const handleSignOut = () => {
    signOut(auth);
  }

  return (
    <Sidebar collapsible="icon" className="border-r shadow-sm">
      <SidebarHeader className="p-4">
        <Button 
          onClick={() => createConversation()}
          className="w-full justify-start gap-3 rounded-xl shadow-sm hover:shadow-md transition-all active:scale-95 bg-primary text-primary-foreground font-semibold"
        >
          <Plus className="h-4 w-4" />
          <span className="group-data-[collapsible=icon]:hidden">New chat</span>
        </Button>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="group-data-[collapsible=icon]:hidden px-2 mb-2 font-bold tracking-tight text-xs uppercase opacity-60">History</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {conversations.map((conv) => (
                <SidebarMenuItem key={conv.id}>
                  <SidebarMenuButton 
                    isActive={activeId === conv.id}
                    onClick={() => setActiveId(conv.id)}
                    className={cn(
                      "group/btn transition-colors duration-200",
                      activeId === conv.id ? "bg-accent/10" : "hover:bg-accent/5"
                    )}
                  >
                    <MessageSquare className="h-4 w-4" />
                    <span className="truncate group-data-[collapsible=icon]:hidden">{conv.title}</span>
                  </SidebarMenuButton>
                  <SidebarMenuAction 
                    onClick={() => deleteConversation(conv.id)}
                    showOnHover
                    className="group-data-[collapsible=icon]:hidden text-muted-foreground hover:text-destructive transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </SidebarMenuAction>
                </SidebarMenuItem>
              ))}
              {conversations.length === 0 && (
                <div className="px-4 py-8 text-center group-data-[collapsible=icon]:hidden">
                  <p className="text-xs text-muted-foreground italic">No conversations yet</p>
                </div>
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t p-2">
        <SidebarMenu>
           <SidebarMenuItem>
            <SidebarMenuButton onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              <span className="group-data-[collapsible=icon]:hidden">
                {theme === 'dark' ? 'Light mode' : 'Dark mode'}
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton>
              <UserCircle className="h-4 w-4" />
              <span className="group-data-[collapsible=icon]:hidden truncate">
                {user?.email || (user?.isAnonymous ? 'Guest User' : 'My Profile')}
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton 
              className="text-destructive hover:text-destructive hover:bg-destructive/10"
              onClick={handleSignOut}
            >
              <LogOut className="h-4 w-4" />
              <span className="group-data-[collapsible=icon]:hidden">Log out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
