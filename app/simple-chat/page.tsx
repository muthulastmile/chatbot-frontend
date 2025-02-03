'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { generateUUID } from '@/lib/utils';
import { SimpleChat } from '@/components/simple-chat';
import { useSession } from 'next-auth/react';

export default function SimpleChatPage() {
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

  return <SimpleChat id={id} session={session} />;
} 