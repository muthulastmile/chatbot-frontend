'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';

const logos = [
  '/logo/CDLC Logo.JPG',
  '/logo/CDL360 Logo Silver Small.png',
  '/logo/CDL360 Logo Final-02.png',
  '/logo/cdl-manager-M.png',
  '/logo/cdl-manager-M copy.png',
  '/logo/CC Logo Final-01.jpg',
];

export function LogoCarousel() {
  const [currentLogoIndex, setCurrentLogoIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentLogoIndex((prevIndex) => (prevIndex + 1) % logos.length);
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex justify-center items-center mb-4">
      <div className="relative size-48 transition-opacity duration-500">
        <Image
          src={logos[currentLogoIndex]}
          alt="Company Logo"
          fill
          className="object-contain"
          priority
        />
      </div>
    </div>
  );
} 