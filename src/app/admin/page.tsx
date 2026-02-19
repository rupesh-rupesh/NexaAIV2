
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, useFirestore, useDoc, useMemoFirebase, setDocumentNonBlocking } from '@/firebase';
import { doc, serverTimestamp } from 'firebase/firestore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Save, RotateCcw, ShieldAlert, Palette, LayoutDashboard, ArrowLeft, Settings2, Info } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function AdminDashboard() {
  const { user, isUserLoading } = useUser();
  const db = useFirestore();
  const router = useRouter();
  const { toast } = useToast();

  const userProfileRef = useMemoFirebase(() => (db && user?.uid) ? doc(db, 'users', user.uid) : null, [db, user?.uid]);
  const { data: profile, isLoading: isProfileLoading } = useDoc(userProfileRef);

  const settingsRef = useMemoFirebase(() => db ? doc(db, 'settings', 'global') : null, [db]);
  const { data: settings, isLoading: isSettingsLoading } = useDoc(settingsRef);

  const [formData, setFormData] = useState({
    appName: '',
    primaryColor: '',
    logoUrl: '',
    alertMessage: '',
    showAlert: false,
    aboutMission: '',
    aboutVision: '',
    aboutDevBio: '',
    aboutDevExpertise: ''
  });

  useEffect(() => {
    if (settings) {
      setFormData({
        appName: settings.appName || 'NexaAI',
        primaryColor: settings.primaryColor || '262 83% 58%',
        logoUrl: settings.logoUrl || '',
        alertMessage: settings.alertMessage || '',
        showAlert: settings.showAlert || false,
        aboutMission: settings.aboutMission || '',
        aboutVision: settings.aboutVision || '',
        aboutDevBio: settings.aboutDevBio || '',
        aboutDevExpertise: settings.aboutDevExpertise || ''
      });
    }
  }, [settings]);

  // Auth Guard: Only let admins stay
  useEffect(() => {
    if (!isUserLoading && !isProfileLoading) {
      if (!user) {
        router.push('/login');
      } else if (profile && !profile.isAdmin) {
        toast({
          variant: "destructive",
          title: "Access Denied",
          description: "You do not have permission to access the Admin Dashboard."
        });
        router.push('/');
      }
    }
  }, [user, profile, isUserLoading, isProfileLoading, router, toast]);

  const handleSave = () => {
    if (!settingsRef) return;
    
    setDocumentNonBlocking(settingsRef, {
      ...formData,
      updatedAt: serverTimestamp()
    }, { merge: true });

    toast({
      title: "Settings Saved",
      description: "Application configuration has been updated successfully."
    });
  };

  const resetTheme = () => {
    setFormData(prev => ({
      ...prev,
      primaryColor: '262 83% 58%', // Default indigo
      appName: 'NexaAI'
    }));
  };

  if (isUserLoading || isProfileLoading || isSettingsLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30 p-4 sm:p-8">
      <div className="mx-auto max-w-4xl space-y-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => router.push('/')} className="rounded-full">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-black tracking-tight">Admin Dashboard</h1>
              <p className="text-muted-foreground font-medium">Manage NexaAI branding, content, and system settings.</p>
            </div>
          </div>
          <Button onClick={handleSave} className="gap-2 shadow-lg shadow-primary/20 h-11 px-6 rounded-2xl">
            <Save className="h-4 w-4" />
            Save Changes
          </Button>
        </div>

        <Tabs defaultValue="branding" className="w-full">
          <TabsList className="grid w-full grid-cols-4 mb-8 h-14 p-1 bg-card/50 backdrop-blur-md border rounded-2xl shadow-sm">
            <TabsTrigger value="branding" className="rounded-xl gap-2 font-bold h-11">
              <Palette className="h-4 w-4" />
              Branding
            </TabsTrigger>
            <TabsTrigger value="about" className="rounded-xl gap-2 font-bold h-11">
              <Info className="h-4 w-4" />
              About Content
            </TabsTrigger>
            <TabsTrigger value="general" className="rounded-xl gap-2 font-bold h-11">
              <LayoutDashboard className="h-4 w-4" />
              System
            </TabsTrigger>
            <TabsTrigger value="alerts" className="rounded-xl gap-2 font-bold h-11">
              <ShieldAlert className="h-4 w-4" />
              Alerts
            </TabsTrigger>
          </TabsList>

          <TabsContent value="branding">
            <div className="grid gap-6">
              <Card className="border-none shadow-xl bg-card/50 backdrop-blur-sm rounded-3xl">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Palette className="h-5 w-5 text-primary" />
                    Look & Feel
                  </CardTitle>
                  <CardDescription>Customize the visual identity of your application.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="appName" className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Application Name</Label>
                    <Input 
                      id="appName" 
                      value={formData.appName} 
                      onChange={(e) => setFormData(prev => ({ ...prev, appName: e.target.value }))}
                      className="bg-muted/50 border-none h-12 rounded-xl font-medium"
                      placeholder="NexaAI"
                    />
                  </div>
                  <div className="space-y-4">
                    <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Primary Color (HSL)</Label>
                    <div className="flex items-center gap-4">
                      <Input 
                        value={formData.primaryColor} 
                        onChange={(e) => setFormData(prev => ({ ...prev, primaryColor: e.target.value }))}
                        placeholder="262 83% 58%"
                        className="font-mono bg-muted/50 border-none h-12 rounded-xl"
                      />
                      <div 
                        className="h-12 w-12 rounded-xl shadow-inner border border-white/10 shrink-0" 
                        style={{ backgroundColor: `hsl(${formData.primaryColor})` }}
                      />
                      <Button variant="outline" size="icon" onClick={resetTheme} className="h-12 w-12 rounded-xl shrink-0" title="Reset to Defaults">
                        <RotateCcw className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="about">
            <Card className="border-none shadow-xl bg-card/50 backdrop-blur-sm rounded-3xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Info className="h-5 w-5 text-primary" />
                  About Content
                </CardTitle>
                <CardDescription>Update the information displayed in the "About NexaAI" section.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Mission Statement</Label>
                  <Textarea 
                    value={formData.aboutMission} 
                    onChange={(e) => setFormData(prev => ({ ...prev, aboutMission: e.target.value }))}
                    placeholder="What is NexaAI? Describe its core purpose."
                    className="bg-muted/50 border-none rounded-xl min-h-[100px]"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">The Vision</Label>
                  <Textarea 
                    value={formData.aboutVision} 
                    onChange={(e) => setFormData(prev => ({ ...prev, aboutVision: e.target.value }))}
                    placeholder="Where is NexaAI heading? Describe long-term goals."
                    className="bg-muted/50 border-none rounded-xl min-h-[100px]"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Developer Bio</Label>
                    <Textarea 
                      value={formData.aboutDevBio} 
                      onChange={(e) => setFormData(prev => ({ ...prev, aboutDevBio: e.target.value }))}
                      placeholder="About the creator."
                      className="bg-muted/50 border-none rounded-xl min-h-[100px]"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Core Expertise (Comma Separated)</Label>
                    <Input 
                      value={formData.aboutDevExpertise} 
                      onChange={(e) => setFormData(prev => ({ ...prev, aboutDevExpertise: e.target.value }))}
                      placeholder="E.g. Python Backend, AI Integration, Next.js"
                      className="bg-muted/50 border-none h-12 rounded-xl"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="general">
            <Card className="border-none shadow-xl bg-card/50 backdrop-blur-sm rounded-3xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings2 className="h-5 w-5 text-primary" />
                  System Config
                </CardTitle>
                <CardDescription>Control core assets and system behaviors.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="logoUrl" className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Logo URL</Label>
                  <Input 
                    id="logoUrl" 
                    value={formData.logoUrl} 
                    onChange={(e) => setFormData(prev => ({ ...prev, logoUrl: e.target.value }))}
                    placeholder="https://example.com/logo.png"
                    className="bg-muted/50 border-none h-12 rounded-xl font-medium"
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="alerts">
            <Card className="border-none shadow-xl bg-card/50 backdrop-blur-sm rounded-3xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShieldAlert className="h-5 w-5 text-primary" />
                  Global Announcements
                </CardTitle>
                <CardDescription>Broadcast messages to all users in real-time.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between space-x-2 p-5 bg-primary/5 border border-primary/10 rounded-2xl">
                  <div className="space-y-0.5">
                    <Label className="font-bold text-sm">Show Alert Banner</Label>
                    <p className="text-xs text-muted-foreground">Toggle visibility for the site-wide announcement banner.</p>
                  </div>
                  <Switch 
                    checked={formData.showAlert} 
                    onCheckedChange={(val) => setFormData(prev => ({ ...prev, showAlert: val }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="alertMessage" className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Banner Message</Label>
                  <Input 
                    id="alertMessage" 
                    value={formData.alertMessage} 
                    onChange={(e) => setFormData(prev => ({ ...prev, alertMessage: e.target.value }))}
                    placeholder="E.g., System maintenance scheduled for Sunday at 2 PM PST."
                    className="bg-muted/50 border-none h-12 rounded-xl font-medium"
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
