import { useState, useCallback, useRef, useEffect } from 'react';
import type { Message, UIMessage } from 'ai';
import { generateUUID } from '@/lib/utils';

// Helper function to convert Message to UIMessage
function convertMessageToUIMessage(message: Message): UIMessage {
  return {
    id: message.id,
    role: message.role,
    content: message.content || '',
    parts: message.parts || [{ type: 'text', text: message.content || '' }],
    createdAt: message.createdAt || new Date(),
  };
}

// Helper function to convert UIMessage to Message
function convertUIMessageToMessage(uiMessage: UIMessage): Message {
  return {
    id: uiMessage.id,
    role: uiMessage.role,
    content: uiMessage.content,
    parts: uiMessage.parts,
    createdAt: uiMessage.createdAt,
  };
}

interface UseSimpleStreamingChatOptions {
  id: string;
  initialMessages?: Array<UIMessage>;
  onFinish?: () => void;
  onError?: (error: Error) => void;
}

interface UseSimpleStreamingChatReturn {
  messages: Array<UIMessage>;
  setMessages: (messages: Array<Message> | ((prev: Array<Message>) => Array<Message>)) => void;
  input: string;
  setInput: React.Dispatch<React.SetStateAction<string>>;
  handleSubmit: (event?: { preventDefault?: () => void }, chatRequestOptions?: any) => void;
  append: (message: any, chatRequestOptions?: any) => Promise<string | null | undefined>;
  status: 'ready' | 'submitted' | 'error' | 'streaming' | 'thinking';
  stop: () => void;
  reload: (chatRequestOptions?: any) => Promise<string | null | undefined>;
}

export function useSimpleStreamingChat({
  id,
  initialMessages = [],
  onFinish,
  onError,
}: UseSimpleStreamingChatOptions): UseSimpleStreamingChatReturn {
  const [messages, setMessages] = useState<Array<UIMessage>>(initialMessages);
  const [input, setInput] = useState<string>('');
  const [status, setStatus] = useState<'ready' | 'submitted' | 'error' | 'streaming' | 'thinking'>('ready');
  const abortControllerRef = useRef<AbortController | null>(null);

  // Wrapper for setMessages that handles type conversion
  const setMessagesWrapper = useCallback((newMessages: Array<Message> | ((prev: Array<Message>) => Array<Message>)) => {
    if (typeof newMessages === 'function') {
      setMessages(prev => {
        const messageArray = newMessages(prev.map(convertUIMessageToMessage));
        return messageArray.map(convertMessageToUIMessage);
      });
    } else {
      setMessages(newMessages.map(convertMessageToUIMessage));
    }
  }, []);

  // Utility function to validate and fix duplicate IDs
  const validateAndFixMessageIds = useCallback((messages: Array<UIMessage>): Array<UIMessage> => {
    const seenIds = new Set<string>();
    const fixedMessages = messages.map(msg => {
      if (seenIds.has(msg.id)) {
        console.error('❌ Duplicate message ID found:', msg.id);
        const newId = generateUUID();
        console.log('🔄 Fixed duplicate ID:', msg.id, '->', newId);
        seenIds.add(newId);
        return { ...msg, id: newId };
      }
      seenIds.add(msg.id);
      return msg;
    });
    return fixedMessages;
  }, []);

  // Validate messages whenever they change
  useEffect(() => {
    const validatedMessages = validateAndFixMessageIds(messages);
    if (validatedMessages.length !== messages.length || 
        validatedMessages.some((msg, i) => msg.id !== messages[i].id)) {
      console.log('🔧 Fixed duplicate IDs in messages');
      setMessages(validatedMessages);
    }
  }, [messages, validateAndFixMessageIds]);

  const append = useCallback(async (message: any, chatRequestOptions?: any) => {
    const role = message.role || 'user';
    const content = message.content || message.parts?.[0]?.text || '';
    const newMessage: UIMessage = {
      id: generateUUID(),
      role,
      content,
      parts: [{ type: 'text', text: content }],
      createdAt: new Date(),
    };
    
    // Add the message to local state
    setMessages(prev => [...prev, newMessage]);
    
    // If it's a user message, trigger the chat API call
    if (role === 'user') {
      setStatus('thinking');
      
      // Create abort controller for this request
      abortControllerRef.current = new AbortController();

      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            id,
            message: newMessage,
            selectedChatModel: 'simple-chat',
            timestamp: Date.now(),
            cacheBuster: Math.random(),
          }),
          signal: abortControllerRef.current.signal,
        });

        if (!response.ok) {
          throw new Error('Failed to get response');
        }

        const reader = response.body?.getReader();
        if (!reader) {
          throw new Error('No response body');
        }

        let assistantMessage: UIMessage | null = null;
        let streamedText = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = new TextDecoder().decode(value);
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6);
              if (data === '[DONE]') {
                setStatus('ready');
                onFinish?.();
                return newMessage.id;
              }

              try {
                const parsed = JSON.parse(data);
                
                if (parsed.type === 'text-delta') {
                  streamedText += parsed.textDelta;
                  
                  // Update or create assistant message
                  if (!assistantMessage) {
                    assistantMessage = {
                      id: generateUUID(),
                      role: 'assistant',
                      content: streamedText,
                      parts: [{ type: 'text', text: streamedText }],
                      createdAt: new Date(),
                    };
                    setMessages(prev => {
                      if (!assistantMessage) return prev;
                      return [...prev, assistantMessage];
                    });
                  } else if (assistantMessage) {
                    const messageId = assistantMessage.id;
                    setMessages(prev => prev.map(msg => 
                      msg.id === messageId 
                        ? { ...msg, content: streamedText, parts: [{ type: 'text', text: streamedText }] }
                        : msg
                    ));
                  }
                } else if (parsed.type === 'message' && parsed.message) {
                  // Final message received - update the existing assistant message
                  if (assistantMessage) {
                    const finalMessageId = parsed.message.id || assistantMessage.id;
                    const assistantMessageId = assistantMessage.id;
                    setMessages(prev => prev.map(msg => 
                      msg.id === assistantMessageId
                        ? {
                            ...msg,
                            id: finalMessageId,
                            content: parsed.message.content,
                            parts: parsed.message.parts,
                            createdAt: new Date(parsed.message.createdAt),
                          }
                        : msg
                    ));
                    assistantMessage.id = finalMessageId;
                  }
                }
              } catch (e) {
                console.error('Error parsing stream data:', e);
              }
            }
          }
        }

        setStatus('ready');
        onFinish?.();
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') {
          return newMessage.id;
        }
        
        console.error('Error:', error);
        setStatus('error');
        
        const errorMessage: UIMessage = {
          id: generateUUID(),
          role: 'assistant',
          content: 'Sorry, I encountered an error. Please try again.',
          parts: [{ type: 'text', text: 'Sorry, I encountered an error. Please try again.' }],
          createdAt: new Date(),
        };
        setMessages(prev => [...prev, errorMessage]);
        setStatus('ready');
        onError?.(error instanceof Error ? error : new Error('Unknown error'));
      } finally {
        abortControllerRef.current = null;
      }
    }
    
    return newMessage.id;
  }, [id, onFinish, onError]);

  const handleSubmit = useCallback(async (event?: { preventDefault?: () => void }, chatRequestOptions?: any) => {
    if (event?.preventDefault) {
      event.preventDefault();
    }

    if (!input.trim() || status === 'submitted') return;

    // Add user message
    const userMessage: UIMessage = {
      id: generateUUID(),
      role: 'user',
      content: input,
      parts: [{ type: 'text', text: input }],
      createdAt: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setStatus('thinking');

    // Create abort controller for this request
    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id,
          message: userMessage,
          selectedChatModel: 'simple-chat',
          timestamp: Date.now(),
          cacheBuster: Math.random(),
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw new Error('Failed to get response');
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No response body');
      }

      let assistantMessage: UIMessage | null = null;
      let streamedText = '';

      while (true) {
        const { done, value } = await reader.read();
        
        if (done) break;

        const chunk = new TextDecoder().decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            
            if (data === '[DONE]') {
              break;
            }

            try {
              const parsed = JSON.parse(data);
              
              if (parsed.type === 'thinking') {
                // Show thinking state
                setStatus('thinking');
                console.log('🤔 Thinking state received:', parsed.message);
              } else if (parsed.type === 'text-delta') {
                // Start streaming state
                setStatus('streaming');
                
                streamedText += parsed.textDelta;
                console.log('📝 Streaming text delta:', parsed.textDelta, 'Total:', streamedText);
                
                // Update or create assistant message
                if (!assistantMessage) {
                  assistantMessage = {
                    id: generateUUID(),
                    role: 'assistant',
                    content: streamedText,
                    parts: [{ type: 'text', text: streamedText }],
                    createdAt: new Date(),
                  };
                  console.log('🆔 Creating new assistant message with ID:', assistantMessage.id);
                  setMessages(prev => {
                    if (!assistantMessage) return prev;
                    // Check for duplicate IDs
                    const existingIds = prev.map(msg => msg.id);
                    if (existingIds.includes(assistantMessage.id)) {
                      console.error('❌ Duplicate ID detected:', assistantMessage.id);
                      assistantMessage.id = generateUUID();
                      console.log('🔄 Generated new ID:', assistantMessage.id);
                    }
                    return [...prev, assistantMessage];
                  });
                } else {
                  console.log('📝 Updating existing assistant message:', assistantMessage.id);
                  const assistantMessageId = assistantMessage.id;
                  setMessages(prev => prev.map(msg => 
                    msg.id === assistantMessageId 
                      ? { ...msg, content: streamedText, parts: [{ type: 'text', text: streamedText }] }
                      : msg
                  ));
                }
              } else if (parsed.type === 'message') {
                // Final message received - update the existing assistant message
                if (assistantMessage) {
                  // Use the backend's message ID if provided, otherwise keep the current one
                  const finalMessageId = parsed.message.id || assistantMessage.id;
                  const assistantMessageId = assistantMessage.id;
                  setMessages(prev => {
                    // Check if we already have a message with the final ID
                    const existingMessage = prev.find(msg => msg.id === finalMessageId);
                    if (existingMessage && existingMessage.id !== assistantMessageId) {
                      console.error('❌ Conflict: Message with final ID already exists:', finalMessageId);
                      // Remove the existing message to avoid duplicates
                      return prev.filter(msg => msg.id !== existingMessage.id).map(msg => 
                        msg.id === assistantMessageId 
                          ? {
                              ...msg,
                              id: finalMessageId,
                              content: parsed.message.content,
                              parts: parsed.message.parts,
                              createdAt: new Date(parsed.message.createdAt),
                            }
                          : msg
                      );
                    }
                    return prev.map(msg => 
                      msg.id === assistantMessageId 
                        ? {
                            ...msg,
                            id: finalMessageId,
                            content: parsed.message.content,
                            parts: parsed.message.parts,
                            createdAt: new Date(parsed.message.createdAt),
                          }
                        : msg
                    );
                  });
                  assistantMessage.id = finalMessageId;
                }
              }
            } catch (e) {
              console.error('Error parsing stream data:', e);
            }
          }
        }
      }

      setStatus('ready');
      onFinish?.();
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        // Request was aborted, don't show error
        return;
      }
      
      console.error('Error:', error);
      setStatus('error');
      
      const errorMessage: UIMessage = {
        id: generateUUID(),
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        parts: [{ type: 'text', text: 'Sorry, I encountered an error. Please try again.' }],
        createdAt: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
      setStatus('ready');
      onError?.(error instanceof Error ? error : new Error('Unknown error'));
    } finally {
      abortControllerRef.current = null;
    }
  }, [input, status, id, onFinish, onError]);

  const stop = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setStatus('ready');
  }, []);

  const reload = useCallback(async (chatRequestOptions?: any) => {
    setStatus('ready');
    return null;
  }, []);

  return {
    messages,
    setMessages: setMessagesWrapper,
    input,
    setInput,
    handleSubmit,
    append,
    status,
    stop,
    reload,
  };
} 