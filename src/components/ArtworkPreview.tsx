import { useState } from 'react';
import { Palette } from 'lucide-react';
import { svgToDataUrl } from '../utils/svgSanitizer';

interface ArtworkPreviewProps {
  title: string;
  svgContent?: string;
  imageUrl?: string;
  className?: string;
}

export function ArtworkPreview({ title, svgContent, imageUrl, className = '' }: ArtworkPreviewProps) {
  const [failed, setFailed] = useState(false);

  const src = imageUrl || (svgContent ? svgToDataUrl(svgContent) : '');

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-indigo-50/40 to-rose-50/40 dark:from-slate-800 dark:via-slate-800 dark:to-slate-900 text-slate-400 dark:text-slate-500 p-4 text-center ${className}`}
      >
        <Palette className="w-8 h-8 mb-2 opacity-60" aria-hidden="true" />
        <span className="text-xs font-medium line-clamp-2 text-slate-600 dark:text-slate-300">{title}</span>
      </div>
    );
  }

  return (
    <div className={`bg-white flex items-center justify-center overflow-hidden ${className}`}>
      <img
        src={src}
        alt={title}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-contain p-2 transition-transform duration-300 group-hover:scale-[1.03]"
      />
    </div>
  );
}
