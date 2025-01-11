'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { AuthForm } from '@/components/auth-form';
import { SubmitButton } from '@/components/submit-button';
import { LogoCarousel } from '@/components/LogoCarousel';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (formData: FormData) => {
    setIsLoading(true);
    const email = formData.get('email') as string;
    setEmail(email);

    try {
      const response = await fetch('/api/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to send OTP');
      }

      toast.success('OTP sent to your email');
      router.push(`/verify-otp?email=${encodeURIComponent(email)}`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Failed to send OTP',
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-dvh w-screen items-start pt-12 md:pt-0 md:items-center justify-center bg-background">
      <div className="w-full max-w-md overflow-hidden rounded-2xl gap-12 flex flex-col">
        <div className="flex flex-col items-center justify-center gap-2 px-4 text-center sm:px-16">
          <LogoCarousel />
          <h3 className="text-xl font-semibold dark:text-zinc-50">
            Forgot Password
          </h3>
          <p className="text-sm text-gray-500 dark:text-zinc-400">
            Enter your email to receive a verification code
          </p>
        </div>
        <AuthForm
          action={handleSubmit}
          defaultEmail={email}
          showForgotPassword={false}
          showPasswordField={false}
        >
          <SubmitButton isSuccessful={isLoading}>Send OTP</SubmitButton>
        </AuthForm>
      </div>
    </div>
  );
}
