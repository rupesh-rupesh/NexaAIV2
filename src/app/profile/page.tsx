
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, useFirestore, useDoc, useMemoFirebase, updateDocumentNonBlocking } from '@/firebase';
import { doc, serverTimestamp } from 'firebase/firestore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Save, ArrowLeft, User, Mail, UserCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

export default function ProfilePage() {
  const { user, isUserLoading } = useUser();
  const db = useFirestore();
  const router = useRouter();
  const { toast } = useToast();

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
        gender: profile.gender || ''
      });
    } else if (user && !isProfileLoading) {
        // Fallback to auth data if profile doc doesn't exist yet
        setFormData({
            displayName: user.displayName || '',
            avatarUrl: user.photoURL || '',
            gender: ''
        });
    }
  }, [profile, user, isProfileLoading]);

  // Auth Guard
  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [user, isUserLoading, router]);

  const handleSave = () => {
    if (!userProfileRef) return;
    
    updateDocumentNonBlocking(userProfileRef, {
      ...formData,
      updatedAt: serverTimestamp()
    });

    toast({
      title: "Profile Updated",
      description: "Your profile information has been saved successfully."
    });
  };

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
          <Button variant="ghost" size="icon" onClick={() => router.push('/')} className="rounded-full">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Your Profile</h1>
            <p className="text-muted-foreground font-medium">Manage your personal information.</p>
          </div>
        </div>

        <Card className="border-none shadow-xl overflow-hidden">
          <div className="h-32 bg-gradient-to-r from-primary/20 to-accent/20" />
          <CardHeader className="relative -mt-16 flex flex-col items-center">
            <Avatar className="h-32 w-32 border-4 border-background shadow-xl">
              <AvatarImage src={formData.avatarUrl || user?.photoURL || ''} />
              <AvatarFallback className="bg-primary/10 text-primary">
                <UserCircle className="h-16 w-16" />
              </AvatarFallback>
            </Avatar>
            <div className="text-center mt-4">
              <CardTitle className="text-2xl">{formData.displayName || 'Guest User'}</CardTitle>
              <CardDescription>{user?.email}</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-6 pt-6">
            <div className="grid gap-6">
              <div className="space-y-2">
                <Label htmlFor="displayName" className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    Display Name
                </Label>
                <Input 
                  id="displayName" 
                  value={formData.displayName} 
                  onChange={(e) => setFormData(prev => ({ ...prev, displayName: e.target.value }))}
                  className="bg-muted/50 border-none h-12 rounded-xl"
                  placeholder="Your Name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    Email Address
                </Label>
                <Input 
                  id="email" 
                  value={user?.email || ''} 
                  disabled
                  className="bg-muted/30 border-none h-12 rounded-xl cursor-not-allowed text-muted-foreground"
                />
                <p className="text-[10px] text-muted-foreground italic px-1">Email is managed via your authentication provider.</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="gender">Gender</Label>
                <Select 
                    value={formData.gender} 
                    onValueChange={(val) => setFormData(prev => ({ ...prev, gender: val }))}
                >
                  <SelectTrigger className="bg-muted/50 border-none h-12 rounded-xl">
                    <SelectValue placeholder="Select gender" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Male">Male</SelectItem>
                    <SelectItem value="Female">Female</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                    <SelectItem value="Prefer not to say">Prefer not to say</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="avatarUrl">Avatar URL</Label>
                <Input 
                  id="avatarUrl" 
                  value={formData.avatarUrl} 
                  onChange={(e) => setFormData(prev => ({ ...prev, avatarUrl: e.target.value }))}
                  className="bg-muted/50 border-none h-12 rounded-xl"
                  placeholder="https://example.com/photo.jpg"
                />
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex justify-end border-t bg-muted/10 p-6">
            <Button onClick={handleSave} className="gap-2 px-8 rounded-xl shadow-lg shadow-primary/20">
              <Save className="h-4 w-4" />
              Save Profile
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
