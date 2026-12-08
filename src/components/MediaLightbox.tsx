import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useEffect } from 'react';
import type { PropertyMediaRecord } from '../types/luxhaven';

interface MediaLightboxProps {
  media: Array<PropertyMediaRecord & { public_url: string }>;
  activeIndex: number;
  propertyTitle: string;
  onChangeIndex: (nextIndex: number) => void;
  onClose: () => void;
}

export function MediaLightbox({
  media,
  activeIndex,
  propertyTitle,
  onChangeIndex,
  onClose,
}: MediaLightboxProps) {
  const current = media[activeIndex];

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && media.length > 1) {
        onChangeIndex((activeIndex - 1 + media.length) % media.length);
      }
      if (e.key === 'ArrowRight' && media.length > 1) {
        onChangeIndex((activeIndex + 1) % media.length);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIndex, media.length, onChangeIndex, onClose]);

  if (!current) return null;

  const goPrev = () => onChangeIndex((activeIndex - 1 + media.length) % media.length);
  const goNext = () => onChangeIndex((activeIndex + 1) % media.length);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Full-screen media viewer for ${propertyTitle}`}
      className="fixed inset-0 z-50 bg-[#050914]/95 backdrop-blur-md flex flex-col"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-4 px-4 sm:px-6 py-4 border-b border-[#192642]">
        <div className="min-w-0">
          <p className="font-display text-lg sm:text-xl text-[#F4F1E9] truncate">
            {propertyTitle}
          </p>
          <p className="text-xs text-[#8C96AA] tabular-nums">
            {activeIndex + 1} / {media.length}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close full-screen viewer"
          className="w-11 h-11 flex items-center justify-center rounded-sm border border-[#1E2E4E] bg-[#111B32] text-[#D4AF37] hover:bg-[#192847] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Viewport */}
      <div className="relative flex-1 flex items-center justify-center p-4 sm:p-8 overflow-hidden">
        {current.media_type === 'video' ? (
          <video
            key={current.id}
            src={current.public_url}
            controls
            autoPlay
            playsInline
            className="max-w-full max-h-full rounded-sm bg-black shadow-2xl"
          />
        ) : (
          <img
            key={current.id}
            src={current.public_url}
            alt={`${propertyTitle} view ${activeIndex + 1}`}
            referrerPolicy="no-referrer"
            className="max-w-full max-h-full object-contain rounded-sm select-none"
          />
        )}

        {media.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous media"
              className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center rounded-full bg-[#080F20]/85 border border-[#2B3E63] text-[#F4F1E9] hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            <button
              type="button"
              onClick={goNext}
              aria-label="Next media"
              className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center rounded-full bg-[#080F20]/85 border border-[#2B3E63] text-[#F4F1E9] hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </>
        )}
      </div>

      {/* Thumbnail Strip */}
      {media.length > 1 && (
        <div className="px-4 sm:px-6 py-3 border-t border-[#192642] bg-[#060B17] overflow-x-auto">
          <div className="flex items-center justify-center gap-2.5 min-w-max mx-auto">
            {media.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeIndex(idx)}
                aria-label={`View slide ${idx + 1}`}
                className={`relative w-16 h-12 rounded-sm overflow-hidden border transition-all cursor-pointer shrink-0 ${
                  idx === activeIndex
                    ? 'border-[#D4AF37] ring-1 ring-[#D4AF37]'
                    : 'border-[#1E2E4E] opacity-60 hover:opacity-100'
                }`}
              >
                {item.media_type === 'video' ? (
                  <video
                    src={item.public_url}
                    muted
                    playsInline
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <img
                    src={item.public_url}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
