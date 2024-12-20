import { Toaster } from 'sonner';
import { ThemeProvider } from '@/components/theme-provider';
import { SessionProvider } from 'next-auth/react';
import Script from 'next/script';
import '@/app/globals.css';

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <Toaster position="top-center" />
      <SessionProvider>
        <Script
          src="https://cdn.jsdelivr.net/pyodide/v0.23.4/full/pyodide.js"
          strategy="beforeInteractive"
        />
        <div className="flex h-dvh w-screen items-center justify-center bg-background">
          {children}
        </div>
      </SessionProvider>
    </ThemeProvider>
  );
} 