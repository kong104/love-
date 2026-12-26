import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Image as ImageIcon } from 'lucide-react';
import { detectImageUrlHint } from '../utils/giftLogic';

interface ImagePreviewBadgeProps {
  url: string;
  alt?: string;
  compact?: boolean;
}

export function ImagePreviewBadge({ url, alt = 'Preview', compact = false }: ImagePreviewBadgeProps) {
  const [status, setStatus] = useState<'empty' | 'loading' | 'loaded' | 'error'>('empty');
  const trimmed = url.trim();
  const hint = detectImageUrlHint(trimmed);

  useEffect(() => {
    if (!trimmed) {
      setStatus('empty');
      return;
    }
    setStatus('loading');
  }, [trimmed]);

  if (!trimmed) {
    return null;
  }

  return (
    <div className={`mt-2 flex items-start gap-3 ${compact ? '' : 'p-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]'}`}>
      <div className={`${compact ? 'w-12 h-12' : 'w-16 h-20'} rounded-lg overflow-hidden bg-[var(--bg-surface-soft)] shrink-0 flex items-center justify-center border border-[var(--border-hairline)]`}>
        {status !== 'error' ? (
          <img
            src={trimmed}
            alt={alt}
            referrerPolicy="no-referrer"
            onLoad={() => setStatus('loaded')}
            onError={() => setStatus('error')}
            className={`w-full h-full object-cover ${status === 'loaded' ? 'opacity-100' : 'opacity-40'}`}
          />
        ) : (
          <ImageIcon className="w-4 h-4 text-red-500" />
        )}
      </div>

      <div className="min-w-0 text-xs leading-relaxed pt-0.5">
        {status === 'loaded' && !hint && (
          <p className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{trimmed.startsWith('data:image/') ? 'Uploaded photo ready' : 'Image loaded'}</span>
          </p>
        )}
        {status === 'loading' && (
          <p className="text-[var(--ink-muted)]">Checking image...</p>
        )}
        {status === 'error' && (
          <p className="inline-flex items-start gap-1.5 text-red-700 font-medium">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>Could not load this image. Try uploading straight from your gallery.</span>
          </p>
        )}
        {hint && (
          <p className="mt-1 text-amber-800">{hint}</p>
        )}
      </div>
    </div>
  );
}
