'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { DEFAULT_CHAT_MODEL } from '@/lib/ai/models';
import { generateUUID } from '@/lib/utils';
import { Chat } from '@/components/chat';
import { DataStreamHandler } from '@/components/data-stream-handler';
import { useSession } from 'next-auth/react';

export default function Page() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [id] = useState(() => generateUUID());
  const [selectedModel, setSelectedModel] = useState(DEFAULT_CHAT_MODEL);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/welcome');
    }
  }, [status, router]);

  useEffect(() => {
    const modelId = document.cookie
      .split('; ')
      .find(row => row.startsWith('chat-model='))
      ?.split('=')[1];
    
    if (modelId) {
      setSelectedModel(modelId);
    }
  }, []);

  if (status === 'loading' || !session) {
    return <div>Loading...</div>;
  }

  return (
    <>
      <Chat
        key={id}
        id={id}
        initialMessages={[]}
        selectedChatModel={selectedModel}
        selectedVisibilityType="private"
        isReadonly={false}
        session={session}
      />
      <DataStreamHandler id={id} />
    </>
  );
} 