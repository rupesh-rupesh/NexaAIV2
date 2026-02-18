
"use client"

import { Plus, MessageSquare, Trash2, UserCircle, LogOut, Sun, Moon, Loader2 } from 'lucide-react'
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
} from '@/components/ui/sidebar'
import { Button } from '@/components/ui/button'
import { useTheme } from 'next-themes'
import { cn } from '@/lib/utils'
import { useAuth, useUser, useFirestore, useCollection, useDoc, useMemoFirebase, setDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase'
import { signOut } from 'firebase/auth'
import { collection, doc, query, orderBy, serverTimestamp } from 'firebase/firestore'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { useEffect } from 'react'

const CATCHY_PREFIXES = [
  "Stellar", "Neon", "Cyber", "Lunar", "Aether", "Void", "Crystal", "Prism", 
  "Quantum", "Digital", "Cosmic", "Zenith", "Omega", "Echo", "Flux", "Nova"
]

const CATCHY_SUFFIXES = [
  "Synthesis", "Nexus", "Soul", "Logic", "Ask", "Vision", "Core", "Pulse", 
  "Quip", "Dreamer", "Query", "Flow", "Mind", "Bridge", "Vault", "Spark"
]

export function generateCatchyTitle() {
  const prefix = CATCHY_PREFIXES[Math.floor(Math.random() * CATCHY_PREFIXES.length)]
  const suffix = CATCHY_SUFFIXES[Math.floor(Math.random() * CATCHY_SUFFIXES.length)]
  return `${prefix} ${suffix}`
}

interface AppSidebarProps {
  activeId: string | null
  setActiveId: (id: string | null) => void
}

export function AppSidebar({ activeId, setActiveId }: AppSidebarProps) {
  const { theme, setTheme } = useTheme()
  const auth = useAuth()
  const db = useFirestore()
  const { user } = useUser()

  // Profile Sync
  const userProfileRef = useMemoFirebase(() => {
    if (!db || !user?.uid) return null;
    return doc(db, 'users', user.uid);
  }, [db, user?.uid]);

  const { data: profile } = useDoc(userProfileRef);

  useEffect(() => {
    if (user && userProfileRef && !profile) {
      setDocumentNonBlocking(userProfileRef, {
        id: user.uid,
        email: user.email || '',
        displayName: user.displayName || 'Guest User',
        avatarUrl: user.photoURL || '',
        preferredTheme: theme || 'system',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }, { merge: true });
    }
  }, [user, userProfileRef, profile, theme]);

  // Conversations History
  const conversationsQuery = useMemoFirebase(() => {
    if (!db || !user?.uid) return null;
    return query(
      collection(db, 'users', user.uid, 'conversations'),
      orderBy('updatedAt', 'desc')
    );
  }, [db, user?.uid]);

  const { data: conversations, isLoading } = useCollection(conversationsQuery);

  const handleSignOut = () => {
    signOut(auth);
  }

  const handleCreateNewChat = () => {
    if (!db || !user?.uid) return;
    const newConvRef = doc(collection(db, 'users', user.uid, 'conversations'));
    const catchyTitle = generateCatchyTitle();
    setDocumentNonBlocking(newConvRef, {
      id: newConvRef.id,
      userId: user.uid,
      title: catchyTitle,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }, { merge: true });
    setActiveId(newConvRef.id);
  }

  const handleDeleteConversation = (id: string) => {
    if (!db || !user?.uid) return;
    const convRef = doc(db, 'users', user.uid, 'conversations', id);
    deleteDocumentNonBlocking(convRef);
    if (activeId === id) setActiveId(null);
  }

  return (
    <Sidebar collapsible="icon" className="border-r shadow-sm">
      <SidebarHeader className="p-4">
        <Button 
          onClick={handleCreateNewChat}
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
              {isLoading ? (
                <div className="flex justify-center p-4">
                  <Loader2 className="h-4 w-4 animate-spin opacity-50" />
                </div>
              ) : (
                conversations?.map((conv) => (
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
                      onClick={() => handleDeleteConversation(conv.id)}
                      showOnHover
                      className="group-data-[collapsible=icon]:hidden text-muted-foreground hover:text-destructive transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </SidebarMenuAction>
                  </SidebarMenuItem>
                ))
              )}
              {!isLoading && conversations?.length === 0 && (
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
            <SidebarMenuButton className="h-12">
              <Avatar className="h-6 w-6">
                <AvatarImage src={profile?.avatarUrl || user?.photoURL || ''} />
                <AvatarFallback>
                  <UserCircle className="h-4 w-4" />
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col min-w-0 group-data-[collapsible=icon]:hidden">
                <span className="truncate font-medium">
                  {profile?.displayName || user?.displayName || 'Guest'}
                </span>
                <span className="truncate text-[10px] text-muted-foreground">
                  {user?.email || 'Anonymous'}
                </span>
              </div>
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
