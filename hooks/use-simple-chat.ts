import { useState, useCallback, useRef } from 'react';
import type { UIMessage } from 'ai';
import { generateUUID } from '@/lib/utils';

// Helper function to create UIMessage with required parts
function createUIMessage(role: 'user' | 'assistant', content: string): UIMessage {
  return {
    id: generateUUID(),
    role,
    content,
    parts: [{ type: 'text', text: content }],
    createdAt: new Date(),
  };
}

interface UseSimpleChatOptions {
  id: string;
  initialMessages?: Array<UIMessage>;
  onFinish?: () => void;
  onError?: (error: Error) => void;
}

interface UseSimpleChatReturn {
  messages: Array<UIMessage>;
  setMessages: (messages: Array<UIMessage> | ((prev: Array<UIMessage>) => Array<UIMessage>)) => void;
  input: string;
  setInput: React.Dispatch<React.SetStateAction<string>>;
  handleSubmit: (event?: { preventDefault?: () => void }, chatRequestOptions?: any) => void;
  append: (message: any, chatRequestOptions?: any) => Promise<string | null | undefined>;
  status: 'ready' | 'submitted' | 'error' | 'streaming';
  stop: () => void;
  reload: () => void;
}

export function useSimpleChat({
  id,
  initialMessages = [],
  onFinish,
  onError,
}: UseSimpleChatOptions): UseSimpleChatReturn {
  const [messages, setMessages] = useState<Array<UIMessage>>(initialMessages);
  const [input, setInput] = useState<string>('');
  const [status, setStatus] = useState<'ready' | 'submitted' | 'error' | 'streaming'>('ready');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const append = useCallback(async (message: any, chatRequestOptions?: any) => {
    const role = message.role || 'user';
    const content = message.content || message.parts?.[0]?.text || '';
    const newMessage = createUIMessage(role, content);
    setMessages(prev => [...prev, newMessage]);
    return newMessage.id;
  }, []);

  const handleSubmit = useCallback(async (event?: { preventDefault?: () => void }, chatRequestOptions?: any) => {
    if (event?.preventDefault) {
      event.preventDefault();
    }

    if (!input.trim() || status === 'submitted') return;

    // Add user message
    const userMessage = createUIMessage('user', input);

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setStatus('submitted');

    // Create abort controller for this request
    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch('/api/simple-chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: input,
          sessionId: sessionId
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw new Error('Failed to get response');
      }

      const data = await response.json();
      
      // Add assistant message
      const assistantMessage = createUIMessage('assistant', data.answer);
      assistantMessage.createdAt = new Date(data.timestamp);

      setMessages(prev => [...prev, assistantMessage]);
      setSessionId(data.sessionId);
      setStatus('ready');
      onFinish?.();
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        // Request was aborted, don't show error
        return;
      }
      
      console.error('Error:', error);
      setStatus('error');
      
      const errorMessage = createUIMessage('assistant', 'Sorry, I encountered an error. Please try again.');
      setMessages(prev => [...prev, errorMessage]);
      setStatus('ready');
      onError?.(error instanceof Error ? error : new Error('Unknown error'));
    } finally {
      abortControllerRef.current = null;
    }
  }, [input, status, sessionId, onFinish, onError]);

  const stop = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setStatus('ready');
  }, []);

  const reload = useCallback(async (chatRequestOptions?: any) => {
    // For simple chat, reload just resets the status
    setStatus('ready');
    return null;
  }, []);

  return {
    messages,
    setMessages,
    input,
    setInput,
    handleSubmit,
    append,
    status,
    stop,
    reload,
  };
} 