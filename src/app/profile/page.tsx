
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Loader2, ArrowLeft, User, Mail, UserCircle, ShieldCheck, Lock } from 'lucide-react';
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
            <h1 className="text-3xl font-black tracking-tight">Your Profile</h1>
            <p className="text-muted-foreground font-medium">Your account details synced from your provider.</p>
          </div>
        </div>

        <Card className="border-none shadow-xl overflow-hidden bg-card/50 backdrop-blur-sm rounded-3xl">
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
          <CardContent className="space-y-6 pt-6 px-8">
            <div className="grid gap-6">
              <div className="space-y-2">
                <Label htmlFor="displayName" className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted-foreground/60">
                    <div className="flex items-center gap-2">
                        <User className="h-3.5 w-3.5" />
                        Display Name
                    </div>
                    <Lock className="h-3 w-3" />
                </Label>
                <Input 
                  id="displayName" 
                  value={formData.displayName} 
                  disabled
                  className="bg-muted/30 border-none h-12 rounded-xl cursor-not-allowed text-muted-foreground/80 font-medium"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted-foreground/60">
                    <div className="flex items-center gap-2">
                        <Mail className="h-3.5 w-3.5" />
                        Email Address
                    </div>
                    <Lock className="h-3 w-3" />
                </Label>
                <Input 
                  id="email" 
                  value={user?.email || ''} 
                  disabled
                  className="bg-muted/30 border-none h-12 rounded-xl cursor-not-allowed text-muted-foreground/80 font-mono text-sm"
                />
              </div>

              <div className="space-y-2">
                <Label className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted-foreground/60">
                    <div className="flex items-center gap-2">
                        <User className="h-3.5 w-3.5" />
                        Gender
                    </div>
                    <Lock className="h-3 w-3" />
                </Label>
                <Input 
                  value={formData.gender} 
                  disabled
                  className="bg-muted/30 border-none h-12 rounded-xl cursor-not-allowed text-muted-foreground/80 font-medium"
                />
              </div>
            </div>

            <div className="mt-8 p-5 rounded-2xl bg-primary/5 border border-primary/10 flex items-start gap-4">
                <ShieldCheck className="h-6 w-6 text-primary shrink-0 mt-0.5" />
                <div className="space-y-1">
                    <p className="text-xs font-bold uppercase tracking-tighter text-primary">Identity Protection</p>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                        Your profile data is managed by your authentication provider. To update your name, email, or photo, please change them in your Google Account or external provider settings.
                    </p>
                </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
