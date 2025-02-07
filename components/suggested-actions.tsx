'use client';

import { motion } from 'framer-motion';
import { Button } from './ui/button';
import { memo } from 'react';
import type { UseChatHelpers } from '@ai-sdk/react';

interface SuggestedActionsProps {
  append: UseChatHelpers['append'];
  status: UseChatHelpers['status'] | 'thinking';
}

function PureSuggestedActions({ append, status }: SuggestedActionsProps) {
  const suggestedActions = [
    {
      title: 'What are the best practices',
      label: 'for long-haul trucking?',
      action: 'What are the best practices for long-haul trucking?',
    },
    {
      title: 'How to maintain',
      label: 'a commercial truck engine?',
      action: 'How to maintain a commercial truck engine?',
    },
    {
      title: 'What are the regulations',
      label: 'for truck drivers in the US?',
      action: 'What are the regulations for truck drivers in the US?',
    },
    {
      title: 'How to calculate',
      label: 'truck fuel efficiency?',
      action: 'How to calculate truck fuel efficiency?',
    },
  ];

  const handleSuggestedAction = (action: string) => {
    console.log('🎯 Suggested action clicked:', action);
    console.log('📊 Current status:', status);
    console.log('🔧 Append function:', append);
    
    // Don't trigger if chat is not ready
    if (status !== 'ready') {
      console.log('❌ Chat not ready, status:', status);
      return;
    }
    
    // Use append to add the message directly, which should trigger the chat response
    console.log('📝 Appending message:', action);
    try {
      append({
        role: 'user',
        content: action,
      }).then((messageId) => {
        console.log('✅ Message appended successfully with ID:', messageId);
      }).catch((error) => {
        console.error('❌ Error appending message:', error);
      });
    } catch (error) {
      console.error('❌ Error calling append:', error);
    }
  };

  return (
    <div
      data-testid="suggested-actions"
      className="grid sm:grid-cols-2 gap-2 w-full"
    >
      {suggestedActions.map((suggestedAction, index) => (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ delay: 0.05 * index }}
          key={`suggested-action-${suggestedAction.title}-${index}`}
          className={index > 1 ? 'hidden sm:block' : 'block'}
        >
          <Button
            variant="ghost"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              console.log('🔘 Button clicked for action:', suggestedAction.action);
              handleSuggestedAction(suggestedAction.action);
            }}
            disabled={status !== 'ready'}
            className="text-left border rounded-xl px-4 py-3.5 text-sm flex-1 gap-1 sm:flex-col w-full h-auto justify-start items-start"
          >
            <span className="font-medium">{suggestedAction.title}</span>
            <span className="text-muted-foreground">
              {suggestedAction.label}
            </span>
          </Button>
        </motion.div>
      ))}
    </div>
  );
}

export const SuggestedActions = memo(PureSuggestedActions, (prevProps, nextProps) => {
  // Only re-render if status or append function changes
  return prevProps.status === nextProps.status && prevProps.append === nextProps.append;
});
