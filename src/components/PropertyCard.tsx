import { ChevronLeft, ChevronRight, MapPin } from 'lucide-react';
import { useState } from 'react';
import type { PropertyWithMedia } from '../types/luxhaven';
import { MediaLightbox } from './MediaLightbox';

interface PropertyCardProps {
  property: PropertyWithMedia;
}

export function PropertyCard({ property }: PropertyCardProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const media = property.media;
  const activeMedia = media[slideIndex] || media[0];

  const handlePrev = () => {
    if (media.length <= 1) return;
    setSlideIndex((prev) => (prev - 1 + media.length) % media.length);
  };

  const handleNext = () => {
    if (media.length <= 1) return;
    setSlideIndex((prev) => (prev + 1) % media.length);
  };

  return (
    <>
      <article className="bg-[#111B32] border border-[#1E2E4E] rounded-sm overflow-hidden flex flex-col">
        {/* Independent Property Slideshow */}
        <div className="relative aspect-[16/10] bg-[#060B17] overflow-hidden">
          {activeMedia && (
            <>
              {activeMedia.media_type === 'video' ? (
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  aria-label="Open video full-screen"
                  className="w-full h-full block cursor-pointer relative"
                >
                  <video
                    key={activeMedia.id}
                    src={activeMedia.public_url}
                    muted
                    playsInline
                    className="w-full h-full object-cover"
                  />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  aria-label="Open image full-screen"
                  className="w-full h-full block cursor-pointer group"
                >
                  <img
                    key={activeMedia.id}
                    src={activeMedia.public_url}
                    alt={`${property.location} — ${slideIndex + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                  />
                </button>
              )}

              {media.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Previous slide"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-full bg-[#080F20]/80 border border-[#2B3E63] text-[#F4F1E9] hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Next slide"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-full bg-[#080F20]/80 border border-[#2B3E63] text-[#F4F1E9] hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>

                  {/* Centered Gold Dot Indicators */}
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#080F20]/70">
                    {media.map((item, idx) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSlideIndex(idx)}
                        aria-label={`Go to slide ${idx + 1}`}
                        className={`h-1.5 rounded-full transition-all cursor-pointer ${
                          idx === slideIndex
                            ? 'w-4 bg-[#D4AF37]'
                            : 'w-1.5 bg-[#F4F1E9]/45 hover:bg-[#F4F1E9]/75'
                        }`}
                      />
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </div>

        {/* Thumbnail Strip */}
        {media.length > 1 && (
          <div className="px-4 py-2.5 bg-[#0B1325] border-b border-[#192642] flex items-center gap-2 overflow-x-auto">
            {media.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSlideIndex(idx)}
                aria-label={`Select slide ${idx + 1}`}
                className={`relative w-14 h-10 rounded-sm overflow-hidden border shrink-0 cursor-pointer transition-opacity ${
                  idx === slideIndex
                    ? 'border-[#D4AF37] opacity-100'
                    : 'border-[#1E2E4E] opacity-55 hover:opacity-95'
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
        )}

        {/* Property Information: Price, Location, Description */}
        <div className="p-6 sm:p-7 flex-1 space-y-3.5">
          <div className="flex items-start justify-between gap-4">
            <h3 className="font-display text-xl sm:text-2xl font-medium text-[#F4F1E9] leading-snug">
              {property.location}
            </h3>
            <p className="font-display text-xl sm:text-2xl font-semibold text-[#D4AF37] tabular-nums shrink-0">
              {property.price}
            </p>
          </div>

          <div className="flex items-center gap-1.5 text-xs tracking-wide text-[#8C96AA]">
            <MapPin className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" aria-hidden="true" />
            <span>{property.location}</span>
          </div>

          <p className="text-sm text-[#B7C0D1] leading-relaxed whitespace-pre-line">
            {property.description}
          </p>
        </div>
      </article>

      {lightboxOpen && (
        <MediaLightbox
          media={media}
          activeIndex={slideIndex}
          propertyTitle={property.location}
          onChangeIndex={setSlideIndex}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </>
  );
}
