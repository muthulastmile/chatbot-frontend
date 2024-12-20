'use client';

import dynamic from 'next/dynamic';
import type { Session } from 'next-auth';

const Chat = dynamic(() => import('@/components/chat').then(mod => mod.Chat), {
  ssr: false,
  loading: () => <div>Loading chat...</div>,
});

const DataStreamHandler = dynamic(() => import('@/components/data-stream-handler').then(mod => mod.DataStreamHandler), {
  ssr: false,
});

interface ChatWrapperProps {
  id: string;
  selectedChatModel: string;
  session: Session;
}

export function ChatWrapper({ id, selectedChatModel, session }: ChatWrapperProps) {
  return (
    <>
      <Chat
        key={id}
        id={id}
        initialMessages={[]}
        selectedChatModel={selectedChatModel}
        selectedVisibilityType="private"
        isReadonly={false}
        session={session}
      />
      <DataStreamHandler id={id} />
    </>
  );
} 