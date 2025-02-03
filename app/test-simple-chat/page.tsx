'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { generateUUID } from '@/lib/utils';
import { SimpleChatMain } from '@/components/simple-chat-main';
import { useSession } from 'next-auth/react';

export default function TestSimpleChatPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [id] = useState(() => generateUUID());

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/welcome');
    }
  }, [status, router]);

  if (status === 'loading' || !session) {
    return <div>Loading...</div>;
  }

  return (
    <div>
      <div className="p-4 bg-blue-100 border-b">
        <h1 className="text-lg font-bold">Simple Chat Test Page</h1>
        <p className="text-sm text-gray-600">
          This page tests the simple chat integration with the main chat interface.
        </p>
      </div>
      <SimpleChatMain
        id={id}
        initialMessages={[]}
        selectedChatModel="simple-chat"
        selectedVisibilityType="private"
        isReadonly={false}
        session={session}
      />
    </div>
  );
} 