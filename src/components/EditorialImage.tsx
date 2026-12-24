import React, { useState } from 'react';
import { Newspaper } from 'lucide-react';

interface EditorialImageProps {
  src?: string;
  alt: string;
  category?: string;
  className?: string;
}

export function EditorialImage({ src, alt, category, className = '' }: EditorialImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`bg-[#F2EEE7] border border-[#E4DED4] flex flex-col items-center justify-center p-6 text-center select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <Newspaper className="w-7 h-7 text-[#6B655D] mb-2" strokeWidth={1.5} />
        {category && (
          <span className="text-xs font-medium text-[#524E48] tracking-wide">
            {category}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover bg-[#F2EEE7] ${className}`}
    />
  );
}
