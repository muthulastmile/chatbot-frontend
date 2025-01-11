"use client";

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { LogoCarousel } from '@/components/LogoCarousel';

export default function WelcomePage() {
  const router = useRouter();
  const { data: session, status } = useSession();

  useEffect(() => {
    if (status === 'authenticated') {
      router.push('/');
    }
  }, [status, router]);

  return (
    <div className="flex h-dvh w-screen items-center justify-center bg-background">
      <div className="w-full max-w-md overflow-hidden rounded-2xl flex flex-col gap-12">
        <div className="flex flex-col items-center justify-center gap-2 px-4 text-center sm:px-16">
          <LogoCarousel />
          <h1 className="text-3xl font-bold dark:text-zinc-50">Welcome to AI Chat</h1>
          <p className="text-sm text-gray-500 dark:text-zinc-400">
            Sign in to start chatting with AI
          </p>
        </div>
        <div className="flex flex-col gap-4 px-4 sm:px-16">
          <Link
            href="/login"
            className="flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Sign In
          </Link>
          <Link
            href="/register"
            className="flex h-10 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-semibold hover:bg-accent hover:text-accent-foreground"
          >
            Create Account
          </Link>
        </div>
      </div>
    </div>
  );
} 