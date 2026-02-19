
"use client"

import { Trash2, UserCircle, LogOut, Sun, Moon, MessageSquarePlus, X, SquarePen, ChevronDown, LayoutDashboard, User } from 'lucide-react'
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
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { useRouter } from 'next/navigation'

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

  // Profile Sync
  const userProfileRef = useMemoFirebase(() => {
    if (!db || !user?.uid) return null;
    return doc(db, 'users', user.uid);
  }, [db, user?.uid]);

  const { data: profile, isLoading: isProfileLoading } = useDoc(userProfileRef);

  useEffect(() => {
    if (user && userProfileRef && !isProfileLoading && !profile) {
      setDocumentNonBlocking(userProfileRef, {
        id: user.uid,
        email: user.email || '',
        displayName: user.displayName || 'Guest User',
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
             <div className="h-8 w-8 bg-primary rounded-lg flex items-center justify-center">
                <MessageSquarePlus className="h-5 w-5 text-white" />
             </div>
             <span className="font-bold text-sm">Conversations</span>
          </div>
          <div className="flex items-center gap-1">
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={handleCreateNewChat}
              className="h-9 w-9 rounded-lg hover:bg-muted text-muted-foreground shrink-0"
              title="New Chat"
            >
              <SquarePen className="h-5 w-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => isMobile ? setOpenMobile(false) : setOpen(false)}
              className="hidden group-data-[collapsible=icon]:hidden h-9 w-9 rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground shrink-0"
              title="Close sidebar"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="px-2">
        {isConversationsLoading ? (
          <div className="flex flex-col gap-4 p-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-8 w-full bg-muted animate-pulse rounded-md" />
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
              <div className="px-4 py-8 text-center group-data-[collapsible=icon]:hidden opacity-40">
                <MessageSquarePlus className="h-8 w-8 mx-auto mb-2" />
                <p className="text-[10px] italic">
                  Start a new conversation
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
                <SidebarMenuButton className="h-12 rounded-xl hover:bg-muted group-data-[collapsible=icon]:p-0">
                  <Avatar className="h-8 w-8 border border-border/50">
                    <AvatarImage src={profile?.avatarUrl || user?.photoURL || ''} />
                    <AvatarFallback className="bg-primary/10 text-primary">
                      <UserCircle className="h-5 w-5" />
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 flex items-center justify-between min-w-0 group-data-[collapsible=icon]:hidden ml-2">
                    <span className="truncate text-sm font-medium">
                      {profile?.displayName || user?.displayName || 'Guest'}
                    </span>
                    <ChevronDown className="h-4 w-4 text-muted-foreground ml-2" />
                  </div>
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start" className="w-56 rounded-xl shadow-xl border-border/50">
                <DropdownMenuItem onClick={() => router.push('/profile')} className="rounded-lg h-10">
                  <User className="mr-2 h-4 w-4" />
                  <span>My Profile</span>
                </DropdownMenuItem>
                {profile?.isAdmin && (
                  <>
                    <DropdownMenuItem onClick={() => router.push('/admin')} className="rounded-lg h-10 font-bold text-primary">
                      <LayoutDashboard className="mr-2 h-4 w-4" />
                      <span>Admin Dashboard</span>
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} className="rounded-lg h-10">
                  {theme === 'dark' ? <Sun className="mr-2 h-4 w-4" /> : <Moon className="mr-2 h-4 w-4" />}
                  <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleSignOut} className="rounded-lg h-10 text-destructive focus:text-destructive">
                  <LogOut className="mr-2 h-4 w-4" />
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
