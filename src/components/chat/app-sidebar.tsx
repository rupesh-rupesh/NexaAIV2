
"use client"

import { Trash2, UserCircle, LogOut, Sun, Moon, MessageSquarePlus, X, SquarePen, ChevronDown, LayoutDashboard, User, Zap, Info, Code, GraduationCap, Brain, Pencil, Rocket, Sparkles, Target, CheckCircle2 } from 'lucide-react'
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
import { ScrollArea } from '@/components/ui/scroll-area'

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

  // Global Settings for About Content
  const settingsRef = useMemoFirebase(() => db ? doc(db, 'settings', 'global') : null, [db]);
  const { data: settings } = useDoc(settingsRef);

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
      // Grant admin status automatically for a specific email for testing/first setup
      const isAdminEmail = user.email === 'admin@nexaai.com';
      
      setDocumentNonBlocking(userProfileRef, {
        id: user.uid,
        email: user.email || '',
        displayName: user.displayName || user.email?.split('@')[0] || 'User',
        avatarUrl: user.photoURL || '',
        preferredTheme: theme || 'system',
        isAdmin: isAdminEmail,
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

  // Default about content if not set in admin
  const aboutMission = settings?.aboutMission || "NexaAI is an intelligent AI assistant built to think fast, respond smart, and actually solve real problems. It's not just another chatbot throwing generic replies; it's designed to assist with clarity, structure, and precision.";
  const aboutVision = settings?.aboutVision || "NexaAI is evolving into more than a chatbot. Our future goals include smarter memory systems, multi-agent AI architecture, and developer-grade assistance. This is just the beginning.";
  const aboutDevBio = settings?.aboutDevBio || "Rupesh is a student AI engineer focused on full-stack development and intelligent system design. He builds with a clear mission: to create AI tools that are practical, scalable, and actually useful.";
  const expertiseList = settings?.aboutDevExpertise ? settings.aboutDevExpertise.split(',').map((s: string) => s.trim()) : ["Python Backend", "Angular & TypeScript", "AI Integration", "System Optimization"];

  return (
    <Sidebar collapsible="icon" className="border-r border-border/40 bg-background">
      <SidebarHeader className="p-4 flex flex-col gap-4 border-b border-border/5">
        <div className="relative flex items-center justify-center w-full min-h-[40px]">
          {/* Centered Brand Name */}
          <div className="flex items-center gap-2 group-data-[collapsible=icon]:hidden">
             <span className="font-black text-xl tracking-tighter uppercase italic text-primary">
               {settings?.appName || 'NexaAI'}
             </span>
          </div>

          {/* Collapsed view fallback */}
          <div className="hidden group-data-[collapsible=icon]:flex h-9 w-9 bg-primary rounded-xl items-center justify-center shadow-lg shadow-primary/20">
             <Zap className="h-5 w-5 text-white fill-current" />
          </div>

          {/* Actions - Pushed to the right */}
          <div className="absolute right-0 flex items-center gap-1 group-data-[collapsible=icon]:hidden">
            <Dialog>
              <DialogTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-8 w-8 rounded-lg hover:bg-muted text-muted-foreground shrink-0 transition-all"
                  title="About NexaAI"
                >
                  <Info className="h-4 w-4" />
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl h-[80vh] flex flex-col p-0 rounded-3xl border-none shadow-2xl backdrop-blur-2xl bg-card/90">
                <DialogHeader className="p-8 pb-4">
                  <div className="flex items-center gap-4">
                    <div className="h-14 w-14 bg-primary rounded-2xl flex items-center justify-center shadow-xl shadow-primary/20">
                      <Zap className="h-8 w-8 text-white fill-current" />
                    </div>
                    <div>
                      <DialogTitle className="text-3xl font-black tracking-tight">{settings?.appName || 'NexaAI'}</DialogTitle>
                      <DialogDescription className="text-primary font-bold text-sm">Your Intelligence Co-Pilot</DialogDescription>
                    </div>
                  </div>
                </DialogHeader>
                <ScrollArea className="flex-1 p-8 pt-0">
                  <div className="space-y-8 pb-8">
                    {/* Vision Section */}
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-primary">
                        <Rocket className="h-5 w-5" />
                        <h3 className="font-black uppercase tracking-widest text-xs">What is {settings?.appName || 'NexaAI'}?</h3>
                      </div>
                      <div className="p-6 rounded-2xl bg-primary/5 border border-primary/10 space-y-4">
                        <p className="text-sm font-medium leading-relaxed text-foreground/80">
                          {aboutMission}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {[
                            { icon: <Code className="h-4 w-4" />, text: "Coding a project" },
                            { icon: <GraduationCap className="h-4 w-4" />, text: "Preparing for exams" },
                            { icon: <Brain className="h-4 w-4" />, text: "Learning new concepts" },
                            { icon: <Pencil className="h-4 w-4" />, text: "Creating content" },
                            { icon: <Rocket className="h-4 w-4" />, text: "Building a startup" }
                          ].map((item, i) => (
                            <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-background/50 border border-border/50">
                              <div className="text-primary">{item.icon}</div>
                              <span className="text-xs font-bold">{item.text}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Differentiator Section */}
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-primary">
                        <Sparkles className="h-5 w-5" />
                        <h3 className="font-black uppercase tracking-widest text-xs">What Makes It Different?</h3>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {[
                          "Structured responses", "Practical solutions", "Debugging support",
                          "Code generation", "Clear explanations", "Smart flow"
                        ].map((feat, i) => (
                          <div key={i} className="flex items-center gap-2 p-3 rounded-xl bg-muted/30 border border-border/40">
                            <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                            <span className="text-[11px] font-bold">{feat}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Developer Section */}
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-primary">
                        <User className="h-5 w-5" />
                        <h3 className="font-black uppercase tracking-widest text-xs">About the Developer</h3>
                      </div>
                      <div className="p-6 rounded-2xl bg-muted/20 border border-border/50 space-y-4">
                        <div className="flex items-center gap-4">
                           <Avatar className="h-12 w-12 border-2 border-primary/20">
                             <AvatarImage src="https://picsum.photos/seed/rupesh/100/100" />
                             <AvatarFallback>RD</AvatarFallback>
                           </Avatar>
                           <div>
                             <p className="font-black text-lg">Rupesh</p>
                             <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">AI Engineer & Full-Stack Developer</p>
                           </div>
                        </div>
                        <p className="text-sm font-medium leading-relaxed text-foreground/80">
                          {aboutDevBio}
                        </p>
                        <div className="space-y-2">
                          <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Core Expertise</p>
                          <div className="flex flex-wrap gap-2">
                            {expertiseList.map((skill, i) => (
                              <span key={i} className="px-2.5 py-1 rounded-full bg-primary/10 text-primary text-[10px] font-bold border border-primary/20">
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Vision Section */}
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-primary">
                        <Target className="h-5 w-5" />
                        <h3 className="font-black uppercase tracking-widest text-xs">The Vision</h3>
                      </div>
                      <div className="p-5 rounded-2xl bg-gradient-to-br from-primary/10 to-transparent border border-primary/5">
                        <p className="text-sm font-medium text-foreground/80 leading-relaxed italic">
                          "{aboutVision}"
                        </p>
                      </div>
                    </div>
                  </div>
                </ScrollArea>
              </DialogContent>
            </Dialog>
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={handleCreateNewChat}
              className="h-8 w-8 rounded-lg hover:bg-muted text-muted-foreground shrink-0 transition-all"
              title="New Chat"
            >
              <SquarePen className="h-4 w-4" />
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
    