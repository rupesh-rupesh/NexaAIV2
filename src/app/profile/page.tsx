
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Loader2, ArrowLeft, User, Mail, UserCircle, ShieldCheck } from 'lucide-react';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';

export default function ProfilePage() {
  const { user, isUserLoading } = useUser();
  const db = useFirestore();
  const router = useRouter();

  const userProfileRef = useMemoFirebase(() => (db && user?.uid) ? doc(db, 'users', user.uid) : null, [db, user?.uid]);
  const { data: profile, isLoading: isProfileLoading } = useDoc(userProfileRef);

  const [formData, setFormData] = useState({
    displayName: '',
    avatarUrl: '',
    gender: ''
  });

  useEffect(() => {
    if (profile) {
      setFormData({
        displayName: profile.displayName || '',
        avatarUrl: profile.avatarUrl || '',
        gender: profile.gender || 'Not Specified'
      });
    } else if (user && !isProfileLoading) {
        setFormData({
            displayName: user.displayName || user.email?.split('@')[0] || '',
            avatarUrl: user.photoURL || '',
            gender: 'Not Specified'
        });
    }
  }, [profile, user, isProfileLoading]);

  // Auth Guard
  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [user, isUserLoading, router]);

  if (isUserLoading || isProfileLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30 p-4 sm:p-8">
      <div className="mx-auto max-w-2xl space-y-8">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push('/')} className="rounded-full hover:bg-background shadow-sm">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Your Profile</h1>
            <p className="text-muted-foreground font-medium">Your identity on NexaAI, managed by your login provider.</p>
          </div>
        </div>

        <Card className="border-none shadow-xl overflow-hidden bg-card/50 backdrop-blur-sm">
          <div className="h-32 bg-gradient-to-r from-primary/30 to-accent/30" />
          <CardHeader className="relative -mt-16 flex flex-col items-center">
            <div className="relative group">
              <Avatar className="h-32 w-32 border-4 border-background shadow-2xl">
                <AvatarImage src={formData.avatarUrl || user?.photoURL || ''} />
                <AvatarFallback className="bg-primary/10 text-primary">
                  <UserCircle className="h-16 w-16" />
                </AvatarFallback>
              </Avatar>
            </div>
            <div className="text-center mt-4">
              <CardTitle className="text-2xl font-black">{formData.displayName || 'Unnamed User'}</CardTitle>
              <CardDescription className="font-medium text-muted-foreground/70">{user?.email}</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-6 pt-6">
            <div className="grid gap-6">
              <div className="space-y-2">
                <Label htmlFor="displayName" className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground/60">
                    <User className="h-3.5 w-3.5" />
                    Display Name
                </Label>
                <Input 
                  id="displayName" 
                  value={formData.displayName} 
                  disabled
                  className="bg-muted/30 border-none h-12 rounded-xl cursor-not-allowed text-muted-foreground font-medium"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground/60">
                    <Mail className="h-3.5 w-3.5" />
                    Email Address
                </Label>
                <Input 
                  id="email" 
                  value={user?.email || ''} 
                  disabled
                  className="bg-muted/30 border-none h-12 rounded-xl cursor-not-allowed text-muted-foreground font-mono text-sm"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground/60">Gender</Label>
                <Input 
                  value={formData.gender} 
                  disabled
                  className="bg-muted/30 border-none h-12 rounded-xl cursor-not-allowed text-muted-foreground font-medium"
                />
              </div>
            </div>

            <div className="mt-8 p-4 rounded-2xl bg-primary/5 border border-primary/10 flex items-start gap-3">
                <ShieldCheck className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <p className="text-xs text-muted-foreground leading-relaxed">
                    This profile information is synchronized with your authentication provider. To change these details, please update them directly in your Google or account settings.
                </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
