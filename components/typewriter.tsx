'use client';

import { useEffect, useState } from 'react';
import { Markdown } from './markdown';

interface TypewriterProps {
  text: string;
  speed?: number;
  isTyping?: boolean;
  onComplete?: () => void;
}

export const Typewriter = ({ 
  text, 
  speed = 30, 
  isTyping = true,
  onComplete 
}: TypewriterProps) => {
  const [displayedText, setDisplayedText] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (!isTyping) {
      setDisplayedText(text);
      setCurrentIndex(text.length);
      onComplete?.();
      return;
    }

    // For streaming, show text immediately but animate new additions
    if (text.length > displayedText.length) {
      // New text has been added, animate the new part
      const newText = text.slice(displayedText.length);
      let newIndex = 0;
      
      const animateNewText = () => {
        if (newIndex < newText.length) {
          setDisplayedText(text.slice(0, displayedText.length + newIndex + 1));
          newIndex++;
          setTimeout(animateNewText, speed);
        }
      };
      
      animateNewText();
    } else if (currentIndex < text.length) {
      // Initial animation
      const timer = setTimeout(() => {
        setDisplayedText(text.slice(0, currentIndex + 1));
        setCurrentIndex(currentIndex + 1);
      }, speed);

      return () => clearTimeout(timer);
    } else {
      onComplete?.();
    }
  }, [currentIndex, text, speed, isTyping, onComplete, displayedText]);

  // Reset when text changes completely
  useEffect(() => {
    if (text.length < displayedText.length) {
      setDisplayedText('');
      setCurrentIndex(0);
    }
  }, [text, displayedText]);

  return (
    <div className="typewriter-content">
      <Markdown>{displayedText}</Markdown>
      {isTyping && currentIndex < text.length && (
        <span className="inline-block w-0.5 h-4 bg-foreground animate-pulse ml-0.5" />
      )}
    </div>
  );
}; 