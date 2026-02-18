
'use client';

import { useEffect, useState } from 'react';
import './globals.css';
import { ThemeProvider } from '@/components/theme-provider';
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';

function GlobalSettingsHandler({ children }: { children: React.ReactNode }) {
  const db = useFirestore();
  const settingsRef = useMemoFirebase(() => db ? doc(db, 'settings', 'global') : null, [db]);
  const { data: settings } = useDoc(settingsRef);

  useEffect(() => {
    if (settings) {
      // Apply App Name
      if (settings.appName) {
        document.title = settings.appName;
      }
      
      // Apply Primary Color dynamically
      if (settings.primaryColor) {
        document.documentElement.style.setProperty('--primary', settings.primaryColor);
        document.documentElement.style.setProperty('--ring', settings.primaryColor);
      }
    }
  }, [settings]);

  return (
    <>
      {settings?.showAlert && settings.alertMessage && (
        <div className="bg-primary text-primary-foreground py-2 px-4 text-center text-sm font-bold z-50 relative">
          {settings.alertMessage}
        </div>
      )}
      {children}
    </>
  );
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased">
        <FirebaseClientProvider>
          <GlobalSettingsHandler>
            <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
              {children}
            </ThemeProvider>
          </GlobalSettingsHandler>
        </FirebaseClientProvider>
      </body>
    </html>
  );
}
