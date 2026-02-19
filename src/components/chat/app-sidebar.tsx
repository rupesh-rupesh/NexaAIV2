
"use client"

import { Trash2, UserCircle, LogOut, Sun, Moon, MessageSquarePlus, X, SquarePen, ChevronDown, LayoutDashboard, User, Zap, Info } from 'lucide-react'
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
import { useEffect, useMemo, useRef } from 'react'
import { isToday, isYesterday } from 'date-fns'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { useRouter } from 'next/navigation'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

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
  const router = useRouter()
  const hasSyncedRef = useRef(false)

  // Profile Sync
  const userProfileRef = useMemoFirebase(() => {
    if (!db || !user?.uid) return null;
    return doc(db, 'users', user.uid);
  }, [db, user?.uid]);

  const { data: profile, isLoading: isProfileLoading } = useDoc(userProfileRef);

  // Sync profile data to DB only ONCE upon first sign-up
  useEffect(() => {
    if (user && userProfileRef && !isProfileLoading && !profile && !hasSyncedRef.current) {
      hasSyncedRef.current = true;
      setDocumentNonBlocking(userProfileRef, {
        id: user.uid,
        email: user.email || '',
        displayName: user.displayName || user.email?.split('@')[0] || 'User',
        avatarUrl: user.photoURL || '',
        preferredTheme: theme || 'system',
        isAdmin: false,
        gender: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }, { merge: true });
    }
  }, [user, userProfileRef, profile, isProfileLoading, theme]);

  // Conversations History
  const conversationsQuery = useMemoFirebase(() => {
    if (!db || !user?.uid) return null;
    return query(
      collection(db, 'users', user.uid, 'conversations'),
      orderBy('updatedAt', 'desc')
    );
  }, [db, user?.uid]);

  const { data: conversations, isLoading: isConversationsLoading } = useCollection(conversationsQuery);

  const groupedConversations = useMemo(() => {
    const today: any[] = [];
    const yesterday: any[] = [];
    const older: any[] = [];

    if (conversations) {
      conversations.forEach((conv) => {
        const date = conv.updatedAt instanceof Timestamp ? conv.updatedAt.toDate() : new Date();
        if (isToday(date)) today.push(conv);
        else if (isYesterday(date)) yesterday.push(conv);
        else older.push(conv);
      });
    }

    return { today, yesterday, older };
  }, [conversations]);

  const handleSignOut = () => signOut(auth);

  const closeSidebarOnSelection = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  const handleCreateNewChat = () => {
    setActiveId(null);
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
          "group/btn transition-all duration-200 rounded-lg py-5 px-3",
          activeId === conv.id ? "bg-accent/15 font-medium" : "hover:bg-accent/5"
        )}
      >
        <span className="truncate group-data-[collapsible=icon]:hidden flex-1">{conv.title}</span>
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
    <Sidebar collapsible="icon" className="border-r border-border/40 bg-background">
      <SidebarHeader className="p-4 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 group-data-[collapsible=icon]:hidden">
             <div className="h-9 w-9 bg-primary rounded-xl flex items-center justify-center shadow-lg shadow-primary/20 transition-transform group-hover:scale-105">
                <Zap className="h-5 w-5 text-white fill-current" />
             </div>
             <span className="font-black text-lg tracking-tighter uppercase italic">NexaAI</span>
          </div>
          <div className="flex items-center gap-1">
            <Dialog>
              <DialogTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-10 w-10 rounded-xl hover:bg-muted text-muted-foreground shrink-0 border border-transparent hover:border-border transition-all"
                  title="About NexaAI"
                >
                  <Info className="h-5 w-5" />
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md rounded-3xl border-none shadow-2xl backdrop-blur-xl bg-card/80">
                <DialogHeader className="flex flex-col items-center gap-4 text-center">
                  <div className="h-16 w-16 bg-primary rounded-2xl flex items-center justify-center shadow-xl shadow-primary/20">
                    <Zap className="h-10 w-10 text-white fill-current" />
                  </div>
                  <DialogTitle className="text-3xl font-black tracking-tight">Meet NexaAI</DialogTitle>
                  <DialogDescription className="text-muted-foreground font-medium text-md leading-relaxed">
                    An emotionally intelligent, protective, and engaging companion designed to bridge the gap between AI and human connection.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-6 pt-4">
                  <div className="p-5 rounded-2xl bg-primary/5 border border-primary/10">
                    <h4 className="text-xs font-black uppercase tracking-widest text-primary mb-2">Developed By</h4>
                    <p className="text-sm font-bold text-foreground">Rupesh</p>
                    <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
                      Rupesh is a driven tech builder focusing on AI and backend systems, approaching technology with an engineer’s mindset and long-term vision.
                    </p>
                  </div>
                  <div className="p-5 rounded-2xl bg-muted/30 border border-border/50">
                    <h4 className="text-xs font-black uppercase tracking-widest text-muted-foreground mb-2">Version</h4>
                    <p className="text-sm font-bold text-foreground">Flash 2.5 Preview</p>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={handleCreateNewChat}
              className="h-10 w-10 rounded-xl hover:bg-muted text-muted-foreground shrink-0 border border-transparent hover:border-border transition-all"
              title="New Chat"
            >
              <SquarePen className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="px-2">
        {isConversationsLoading ? (
          <div className="flex flex-col gap-4 p-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-10 w-full bg-muted animate-pulse rounded-xl" />
            ))}
          </div>
        ) : (
          <>
            {groupedConversations.today.length > 0 && (
              <SidebarGroup>
                <SidebarGroupLabel className="group-data-[collapsible=icon]:hidden px-3 mb-2 text-[10px] font-bold tracking-widest text-muted-foreground/40 uppercase">Today</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>{groupedConversations.today.map(renderConversationItem)}</SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            )}

            {groupedConversations.yesterday.length > 0 && (
              <SidebarGroup>
                <SidebarGroupLabel className="group-data-[collapsible=icon]:hidden px-3 mb-2 text-[10px] font-bold tracking-widest text-muted-foreground/40 uppercase">Yesterday</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>{groupedConversations.yesterday.map(renderConversationItem)}</SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            )}

            {groupedConversations.older.length > 0 && (
              <SidebarGroup>
                <SidebarGroupLabel className="group-data-[collapsible=icon]:hidden px-3 mb-2 text-[10px] font-bold tracking-widest text-muted-foreground/40 uppercase">Previous</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>{groupedConversations.older.map(renderConversationItem)}</SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            )}
            
            {conversations && conversations.length === 0 && !isConversationsLoading && (
              <div className="px-4 py-12 text-center group-data-[collapsible=icon]:hidden opacity-40">
                <MessageSquarePlus className="h-8 w-8 mx-auto mb-2 text-primary" />
                <p className="text-[10px] font-bold uppercase tracking-widest">
                  Start your first chat
                </p>
              </div>
            )}
          </>
        )}
      </SidebarContent>

      <SidebarFooter className="p-3 bg-background">
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton className="h-14 rounded-2xl hover:bg-muted group-data-[collapsible=icon]:p-0 transition-all border border-transparent hover:border-border shadow-sm">
                  <Avatar className="h-9 w-9 border border-border/50 shadow-sm">
                    <AvatarImage src={profile?.avatarUrl || user?.photoURL || ''} />
                    <AvatarFallback className="bg-primary/10 text-primary">
                      <UserCircle className="h-5 w-5" />
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 flex flex-col items-start justify-center min-w-0 group-data-[collapsible=icon]:hidden ml-3">
                    <span className="truncate text-sm font-bold tracking-tight">
                      {profile?.displayName || user?.displayName || 'Guest'}
                    </span>
                    <span className="truncate text-[10px] text-muted-foreground font-medium">
                      {user?.email}
                    </span>
                  </div>
                  <ChevronDown className="h-4 w-4 text-muted-foreground ml-2 group-data-[collapsible=icon]:hidden" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start" className="w-64 p-2 rounded-2xl shadow-2xl border-border/50 backdrop-blur-xl bg-background/95">
                <DropdownMenuItem onClick={() => router.push('/profile')} className="rounded-xl h-11 cursor-pointer font-medium">
                  <User className="mr-3 h-4 w-4 text-muted-foreground" />
                  <span>My Profile</span>
                </DropdownMenuItem>
                {profile?.isAdmin && (
                  <>
                    <DropdownMenuItem onClick={() => router.push('/admin')} className="rounded-xl h-11 cursor-pointer font-bold text-primary hover:text-primary hover:bg-primary/10">
                      <LayoutDashboard className="mr-3 h-4 w-4" />
                      <span>Admin Dashboard</span>
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuSeparator className="my-2" />
                <DropdownMenuItem onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} className="rounded-xl h-11 cursor-pointer font-medium">
                  {theme === 'dark' ? <Sun className="mr-3 h-4 w-4 text-muted-foreground" /> : <Moon className="mr-3 h-4 w-4 text-muted-foreground" />}
                  <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleSignOut} className="rounded-xl h-11 cursor-pointer font-bold text-destructive hover:text-destructive hover:bg-destructive/10">
                  <LogOut className="mr-3 h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
