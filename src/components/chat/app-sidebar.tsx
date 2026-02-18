"use client"

import { Plus, MessageSquare, Trash2, UserCircle, LogOut, Sun, Moon, MessageSquarePlus, X } from 'lucide-react'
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
  useSidebar,
} from '@/components/ui/sidebar'
import { Button } from '@/components/ui/button'
import { useTheme } from 'next-themes'
import { cn } from '@/lib/utils'
import { useAuth, useUser, useFirestore, useCollection, useDoc, useMemoFirebase, setDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase'
import { signOut } from 'firebase/auth'
import { collection, doc, query, orderBy, serverTimestamp, Timestamp } from 'firebase/firestore'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { useEffect, useMemo } from 'react'
import { isToday, isYesterday } from 'date-fns'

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
  const { setOpen, setOpenMobile, isMobile, open, openMobile } = useSidebar()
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

  // Grouping logic for history
  const groupedConversations = useMemo(() => {
    if (!conversations) return { today: [], yesterday: [], older: [] };
    
    const today: any[] = [];
    const yesterday: any[] = [];
    const older: any[] = [];

    conversations.forEach((conv) => {
      const date = conv.updatedAt instanceof Timestamp ? conv.updatedAt.toDate() : new Date();
      if (isToday(date)) today.push(conv);
      else if (isYesterday(date)) yesterday.push(conv);
      else older.push(conv);
    });

    return { today, yesterday, older };
  }, [conversations]);

  const handleSignOut = () => signOut(auth);

  const closeSidebarOnSelection = () => {
    if (isMobile) {
      setOpenMobile(false);
    } else {
      setOpen(false);
    }
  };

  const handleCreateNewChat = () => {
    if (!db || !user?.uid) return;
    
    const newConvRef = doc(collection(db, 'users', user.uid, 'conversations'));
    const newId = newConvRef.id;
    const catchyTitle = generateCatchyTitle();
    
    setDocumentNonBlocking(newConvRef, {
      id: newId,
      userId: user.uid,
      title: catchyTitle,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }, { merge: true });
    
    setActiveId(newId);
    closeSidebarOnSelection();
  }

  const handleDeleteConversation = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!db || !user?.uid) return;
    const convRef = doc(db, 'users', user.uid, 'conversations', id);
    deleteDocumentNonBlocking(convRef);
    if (activeId === id) setActiveId(null);
  }

  const renderConversationItem = (conv: any) => (
    <SidebarMenuItem key={conv.id}>
      <SidebarMenuButton 
        isActive={activeId === conv.id}
        onClick={() => {
          setActiveId(conv.id);
          closeSidebarOnSelection();
        }}
        className={cn(
          "group/btn transition-all duration-200 rounded-lg py-5",
          activeId === conv.id ? "bg-accent/10 font-semibold" : "hover:bg-accent/5"
        )}
      >
        <MessageSquare className={cn("h-4 w-4 shrink-0", activeId === conv.id ? "text-primary" : "text-muted-foreground")} />
        <span className="truncate group-data-[collapsible=icon]:hidden">{conv.title}</span>
      </SidebarMenuButton>
      <SidebarMenuAction 
        onClick={(e) => handleDeleteConversation(conv.id, e)}
        showOnHover
        className="group-data-[collapsible=icon]:hidden text-muted-foreground hover:text-destructive transition-colors mr-1"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </SidebarMenuAction>
    </SidebarMenuItem>
  );

  return (
    <Sidebar collapsible="icon" className="border-r border-border/40 bg-card/50 backdrop-blur-xl">
      <SidebarHeader className="p-4 flex flex-row items-center gap-2">
        <Button 
          onClick={handleCreateNewChat}
          className="flex-1 justify-start gap-3 rounded-xl shadow-sm hover:shadow-md transition-all active:scale-95 bg-primary text-primary-foreground font-semibold h-11"
        >
          <Plus className="h-5 w-5" />
          <span className="group-data-[collapsible=icon]:hidden">New chat</span>
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => isMobile ? setOpenMobile(false) : setOpen(false)}
          className="group-data-[collapsible=icon]:hidden h-11 w-11 rounded-xl text-muted-foreground hover:bg-accent hover:text-foreground shrink-0"
          title="Close sidebar"
        >
          <X className="h-5 w-5" />
        </Button>
      </SidebarHeader>

      <SidebarContent className="px-2">
        {isLoading ? (
          <div className="flex flex-col gap-4 p-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-8 w-full bg-muted animate-pulse rounded-md" />
            ))}
          </div>
        ) : (
          <>
            {groupedConversations.today.length > 0 && (
              <SidebarGroup>
                <SidebarGroupLabel className="group-data-[collapsible=icon]:hidden px-2 mb-2 text-[10px] font-bold tracking-widest text-muted-foreground/60 uppercase">Today</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>{groupedConversations.today.map(renderConversationItem)}</SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            )}

            {groupedConversations.yesterday.length > 0 && (
              <SidebarGroup>
                <SidebarGroupLabel className="group-data-[collapsible=icon]:hidden px-2 mb-2 text-[10px] font-bold tracking-widest text-muted-foreground/60 uppercase">Yesterday</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>{groupedConversations.yesterday.map(renderConversationItem)}</SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            )}

            {groupedConversations.older.length > 0 && (
              <SidebarGroup>
                <SidebarGroupLabel className="group-data-[collapsible=icon]:hidden px-2 mb-2 text-[10px] font-bold tracking-widest text-muted-foreground/60 uppercase">Previous</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>{groupedConversations.older.map(renderConversationItem)}</SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            )}
            
            {(!conversations || conversations.length === 0) && (
              <div className="px-4 py-8 text-center group-data-[collapsible=icon]:hidden opacity-40">
                <MessageSquarePlus className="h-8 w-8 mx-auto mb-2" />
                <p className="text-[10px] italic">Start a new conversation</p>
              </div>
            )}
          </>
        )}
      </SidebarContent>

      <SidebarFooter className="border-t border-border/40 p-3 bg-card/20">
        <SidebarMenu>
           <SidebarMenuItem>
            <SidebarMenuButton 
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="rounded-lg hover:bg-accent/10"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              <span className="group-data-[collapsible=icon]:hidden">
                {theme === 'dark' ? 'Light mode' : 'Dark mode'}
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <div className="flex items-center gap-3 p-2 rounded-xl bg-accent/5 group-data-[collapsible=icon]:p-1">
              <Avatar className="h-8 w-8 border-2 border-background shadow-sm">
                <AvatarImage src={profile?.avatarUrl || user?.photoURL || ''} />
                <AvatarFallback className="bg-primary/10 text-primary">
                  <UserCircle className="h-5 w-5" />
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col min-w-0 group-data-[collapsible=icon]:hidden flex-1">
                <span className="truncate text-xs font-bold leading-none mb-1">
                  {profile?.displayName || user?.displayName || 'Guest'}
                </span>
                <span className="truncate text-[9px] text-muted-foreground leading-none">
                  {user?.email || 'Anonymous Guest'}
                </span>
              </div>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-7 w-7 rounded-lg hover:text-destructive group-data-[collapsible=icon]:hidden"
                onClick={handleSignOut}
              >
                <LogOut className="h-3.5 w-3.5" />
              </Button>
            </div>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
