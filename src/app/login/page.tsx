'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useUser } from '@/firebase';
import { 
  initiateEmailSignIn, 
  initiateEmailSignUp, 
  initiateGoogleSignIn,
  initiateAnonymousSignIn
} from '@/firebase/non-blocking-login';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Zap, Loader2, Chrome, ShieldCheck, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();
  const auth = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isUserLoading && user) {
      router.push('/');
    }
  }, [user, isUserLoading, router]);

  const handleEmailSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    initiateEmailSignIn(auth, email, password);
  };

  const handleEmailSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    initiateEmailSignUp(auth, email, password);
  };

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    try {
      await initiateGoogleSignIn(auth);
    } catch (error: any) {
      console.error("Google Sign-In Error:", error);
      toast({
        variant: "destructive",
        title: "Login Failed",
        description: error.message || "Could not sign in with Google.",
      });
      setIsLoading(false);
    }
  };

  const handleAnonymousSignIn = () => {
    setIsLoading(true);
    initiateAnonymousSignIn(auth);
  };

  if (isUserLoading || user) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="relative group">
             <div className="absolute -inset-1 bg-gradient-to-r from-primary to-accent rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-1000"></div>
             <div className="relative h-14 w-14 bg-primary text-primary-foreground rounded-2xl flex items-center justify-center shadow-xl">
                <Zap className="h-8 w-8 fill-current" />
             </div>
          </div>
          <div className="space-y-1">
            <h1 className="text-4xl font-black tracking-tight">NexaAI</h1>
            <p className="text-sm text-muted-foreground font-medium">Your personal emotionally intelligent companion</p>
          </div>
        </div>

        <Card className="border-none shadow-2xl bg-card/80 backdrop-blur-md rounded-3xl overflow-hidden">
          <Tabs defaultValue="login" className="w-full">
            <CardHeader className="pb-2">
              <TabsList className="grid w-full grid-cols-2 p-1 bg-muted/50 rounded-2xl h-12">
                <TabsTrigger value="login" className="rounded-xl font-bold">Login</TabsTrigger>
                <TabsTrigger value="signup" className="rounded-xl font-bold">Sign Up</TabsTrigger>
              </TabsList>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              <TabsContent value="login" className="mt-0">
                <form onSubmit={handleEmailSignIn} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="email" className="text-xs font-bold text-muted-foreground ml-1">EMAIL / ADMIN USER</Label>
                    <Input 
                      id="email" 
                      type="email" 
                      placeholder="name@example.com" 
                      required 
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={isLoading}
                      className="bg-muted/50 border-none h-12 rounded-2xl px-4 font-medium"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="password" className="text-xs font-bold text-muted-foreground ml-1">PASSWORD</Label>
                    <div className="relative">
                      <Input 
                        id="password" 
                        type={showPassword ? "text" : "password"} 
                        required 
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={isLoading}
                        className="bg-muted/50 border-none h-12 rounded-2xl pl-4 pr-12"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors"
                        tabIndex={-1}
                      >
                        {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>
                  </div>
                  <Button type="submit" className="w-full h-12 rounded-2xl font-black text-md shadow-lg shadow-primary/20 active:scale-[0.98] transition-all" disabled={isLoading}>
                    {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Sign In'}
                  </Button>
                </form>
              </TabsContent>
              <TabsContent value="signup" className="mt-0">
                <form onSubmit={handleEmailSignUp} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="signup-email" className="text-xs font-bold text-muted-foreground ml-1">EMAIL</Label>
                    <Input 
                      id="signup-email" 
                      type="email" 
                      placeholder="name@example.com" 
                      required 
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={isLoading}
                      className="bg-muted/50 border-none h-12 rounded-2xl px-4 font-medium"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="signup-password" className="text-xs font-bold text-muted-foreground ml-1">PASSWORD</Label>
                    <div className="relative">
                      <Input 
                        id="signup-password" 
                        type={showPassword ? "text" : "password"} 
                        required 
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={isLoading}
                        className="bg-muted/50 border-none h-12 rounded-2xl pl-4 pr-12"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors"
                        tabIndex={-1}
                      >
                        {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>
                  </div>
                  <Button type="submit" className="w-full h-12 rounded-2xl font-black text-md shadow-lg shadow-primary/20 active:scale-[0.98] transition-all" disabled={isLoading}>
                    {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Create Account'}
                  </Button>
                </form>
              </TabsContent>
            </CardContent>
          </Tabs>
          
          <div className="relative px-8 py-4">
            <div className="absolute inset-0 flex items-center px-8">
              <span className="w-full border-t border-muted" />
            </div>
            <div className="relative flex justify-center text-[10px] uppercase font-bold tracking-widest text-muted-foreground">
              <span className="bg-card/0 backdrop-blur-0 px-3">or</span>
            </div>
          </div>

          <CardFooter className="flex flex-col gap-3 pb-8 px-6">
            <Button variant="outline" className="w-full h-12 rounded-2xl gap-3 font-bold border-muted-foreground/10 hover:bg-muted active:scale-[0.98] transition-all" onClick={handleGoogleSignIn} disabled={isLoading}>
              <Chrome className="h-5 w-5" />
              Continue with Google
            </Button>

            <Button variant="ghost" className="w-full h-12 rounded-2xl gap-2 font-medium text-muted-foreground hover:text-foreground active:scale-[0.98] transition-all" onClick={handleAnonymousSignIn} disabled={isLoading}>
              Skip for now
              <ArrowRight className="h-4 w-4" />
            </Button>
            
            <div className="flex items-center gap-2 px-4 py-2 bg-primary/5 rounded-xl border border-primary/10">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <p className="text-[10px] text-muted-foreground font-medium">
                Admin users should sign in with their registered email/password.
              </p>
            </div>
          </CardFooter>
        </Card>
        <p className="text-center text-[11px] text-muted-foreground/60 font-medium px-8">
            By continuing, you agree to our Terms of Service and Privacy Policy.
        </p>
      </div>
    </div>
  );
}
