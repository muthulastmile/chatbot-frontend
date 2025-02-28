"use client";

import { useEffect, useState, useRef } from "react";
import { Markdown } from "./markdown";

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
  onComplete,
}: TypewriterProps) => {
  const [displayedText, setDisplayedText] = useState("");
  const [currentIndex, setCurrentIndex] = useState(0);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (text.length < displayedText.length) {
      setDisplayedText("");
      setCurrentIndex(0);
    }
  }, [text, displayedText.length]);

  useEffect(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    if (!isTyping) {
      setDisplayedText(text);
      setCurrentIndex(text.length);
      onComplete?.();
      return;
    }

    if (text.length > displayedText.length) {
      const newText = text.slice(displayedText.length);
      let newIndex = 0;

      const animateNewText = () => {
        if (newIndex < newText.length) {
          setDisplayedText((prev) => text.slice(0, prev.length + newIndex + 1));
          newIndex++;
          timeoutRef.current = setTimeout(animateNewText, speed);
        }
      };

      animateNewText();
    } else if (currentIndex < text.length) {
      timeoutRef.current = setTimeout(() => {
        setDisplayedText(text.slice(0, currentIndex + 1));
        setCurrentIndex(currentIndex + 1);
      }, speed);
    } else {
      onComplete?.();
    }

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [currentIndex, text, speed, isTyping, onComplete]);
  
  return (
    <div className="typewriter-content">
      <Markdown>{displayedText}</Markdown>
      {isTyping && currentIndex < text.length && (
        <span className="inline-block w-0.5 h-4 bg-foreground animate-pulse ml-0.5" />
      )}
    </div>
  );
};
