import { Toaster } from 'sonner';
import { ThemeProvider } from '@/components/theme-provider';
import { SessionProvider } from 'next-auth/react';
import Script from 'next/script';
import '@/app/globals.css';

// Create a client component for the Toaster
function ToastProvider() {
  return <Toaster position="top-center" />;
}

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <ToastProvider />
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