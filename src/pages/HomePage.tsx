import { Calendar, ChevronDown, Instagram, MessageCircle, Star } from 'lucide-react';
import { BackgroundVideoBackdrop } from '../components/BackgroundVideoBackdrop';
import { BookTourForm } from '../components/BookTourForm';
import { BrandWordmark } from '../components/Navbar';
import { PropertyCard } from '../components/PropertyCard';
import {
  HOMEPAGE_ONLY_LUXURY_IMAGES,
  INSTAGRAM_URL,
  INSTAGRAM_USERNAME,
  SELL_WITH_ME_MESSAGE,
  WHATSAPP_DISPLAY_NUMBER,
  buildWhatsAppUrl,
} from '../lib/constants';
import type { PropertyWithMedia, SiteAssetsState } from '../types/luxhaven';

const CUSTOMER_REVIEWS = [
  {
    name: 'Kwame Mensah',
    role: 'Homebuyer',
    quote:
      'Luxhaven Realty handled every stage of our acquisition with precision and complete discretion. Scheduling the private tour through WhatsApp was effortless, and the final closing exceeded every expectation.',
  },
  {
    name: 'Abena Osei-Bonsu',
    role: 'Property Seller',
    quote:
      'Working with Luxhaven Realty to sell my residence was seamless from day one. Their presentation attracted serious, qualified buyers quickly and secured an offer right at our target valuation.',
  },
  {
    name: 'Daniel Boateng',
    role: 'Private Investor',
    quote:
      'The responsiveness, market knowledge, and attention to detail set Luxhaven Realty apart. Every viewing was well-prepared and transparent from initial inquiry to handover.',
  },
];

interface HomePageProps {
  assets: SiteAssetsState;
  properties: PropertyWithMedia[];
  loadingData: boolean;
  dataError: string | null;
}

export function HomePage({
  assets,
  properties,
  loadingData,
  dataError,
}: HomePageProps) {
  return (
    <div className="bg-[#080F20]">
      {/* 1. Cinematic Hero with Owner-Controlled Background Video */}
      <section className="relative min-h-[82vh] sm:min-h-[88vh] flex flex-col items-center justify-center border-b border-[#192642] overflow-hidden">
        <BackgroundVideoBackdrop videoUrl={assets.homepageVideoUrl} />

        <div className="relative z-10 max-w-5xl mx-auto w-full px-5 sm:px-8 py-24 text-center space-y-6 lux-fade-in">
          <div className="w-10 h-px bg-[#D4AF37]/80 mx-auto" aria-hidden="true" />

          <h1 className="font-display text-5xl sm:text-7xl lg:text-[5.25rem] font-normal tracking-wide text-balance leading-[1.05]">
            <BrandWordmark />
          </h1>

          <p className="text-xs sm:text-sm tracking-[0.28em] uppercase text-[#E6E2D8] leading-relaxed">
            Exceptional Homes.
            <br className="sm:hidden" /> Extraordinary Living.
          </p>

          <div className="w-10 h-px bg-[#D4AF37]/80 mx-auto" aria-hidden="true" />
        </div>

        <a
          href="#portfolio"
          aria-label="Scroll to portfolio"
          className="relative z-10 mb-8 inline-flex items-center justify-center w-10 h-10 text-[#D4AF37] hover:text-[#E2C15A] transition-transform duration-200 hover:translate-y-0.5"
        >
          <ChevronDown className="w-5 h-5 stroke-[1.75]" aria-hidden="true" />
        </a>
      </section>

      {/* 2. AI-Generated Luxury House Images (Homepage Only — Purely Visual, Zero Text) */}
      <section
        id="portfolio"
        aria-label="Luxury Homes"
        className="bg-[#080F20] py-20 sm:py-28 border-b border-[#192642]"
      >
        <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-12 sm:space-y-14">
          <div className="text-center space-y-4">
            <h2 className="font-display text-4xl sm:text-5xl font-normal tracking-wide text-[#F4F1E9] text-balance">
              A Portfolio of <span className="italic text-[#D4AF37]">Distinction</span>
            </h2>
            <div className="w-10 h-px bg-[#D4AF37]/70 mx-auto" aria-hidden="true" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
            {HOMEPAGE_ONLY_LUXURY_IMAGES.map((img) => (
              <div
                key={img.src}
                className="group aspect-[16/10] overflow-hidden rounded-sm border border-[#1E2E4E] bg-[#111B32]"
              >
                <img
                  src={img.src}
                  alt={img.alt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Properties Available Section (Strictly Uses Existing Supabase Records) */}
      <section className="py-20 sm:py-28 bg-[#080F20] border-b border-[#192642]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8">
          <div className="text-center space-y-3.5">
            <h2 className="font-display text-4xl sm:text-5xl font-normal tracking-wide text-[#F4F1E9]">
              Properties <span className="italic text-[#D4AF37]">Available</span>
            </h2>
            <div className="w-10 h-px bg-[#D4AF37]/70 mx-auto" aria-hidden="true" />
            <p className="text-xs tracking-[0.24em] uppercase text-[#8C96AA]">
              Curated Luxury Residences
            </p>
          </div>

          <div className="mt-12 sm:mt-14">
            {loadingData ? (
              <div className="py-10 text-center text-[#8C96AA] text-sm tracking-wide">
                Loading properties...
              </div>
            ) : dataError ? (
              <div className="max-w-2xl mx-auto p-5 rounded-sm bg-[#111B32] border border-[#243658] text-sm text-amber-200 text-center">
                {dataError}
              </div>
            ) : properties.length === 0 ? null : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {properties.map((property) => (
                  <PropertyCard key={property.id} property={property} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 4. Sell With Me Section (Shared Background Video + Direct WhatsApp) */}
      <section className="relative py-24 sm:py-32 border-b border-[#192642] overflow-hidden">
        <BackgroundVideoBackdrop videoUrl={assets.homepageVideoUrl} />

        <div className="relative z-10 max-w-3xl mx-auto px-5 sm:px-8 text-center space-y-7">
          <div className="w-10 h-px bg-[#D4AF37]/80 mx-auto" aria-hidden="true" />

          <h2 className="font-display text-4xl sm:text-5xl font-normal tracking-wide text-[#F4F1E9]">
            Sell With <span className="italic text-[#D4AF37]">Me</span>
          </h2>

          <p className="text-base sm:text-lg text-[#E6E2D8] leading-relaxed max-w-xl mx-auto">
            {SELL_WITH_ME_MESSAGE}
          </p>

          <div className="pt-1 flex flex-col items-center gap-5">
            <a
              href={buildWhatsAppUrl(
                'Hello Luxhaven Realty, I would like to sell my property.'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-sm bg-[#22C55E] text-white text-sm font-semibold tracking-wide hover:bg-[#1FB254] transition-colors duration-200 whitespace-nowrap shadow-lg"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>Chat on WhatsApp · {WHATSAPP_DISPLAY_NUMBER}</span>
            </a>

            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-xs tracking-[0.2em] uppercase text-[#C7CDD9] hover:text-[#D4AF37] transition-colors"
            >
              <Instagram className="w-4 h-4" aria-hidden="true" />
              <span>@{INSTAGRAM_USERNAME}</span>
            </a>
          </div>

          {assets.sellProfileUrl && (
            <div className="pt-8">
              <div className="w-48 sm:w-56 aspect-[4/5] mx-auto rounded-sm overflow-hidden border border-[#D4AF37]/40 bg-[#111B32] shadow-2xl">
                <img
                  src={assets.sellProfileUrl}
                  alt="Luxhaven Realty Owner"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 5. Book a Tour Section */}
      <section className="py-20 sm:py-28 bg-[#080F20] border-b border-[#192642]">
        <div className="max-w-xl mx-auto px-5 sm:px-8 space-y-10">
          <div className="text-center space-y-3.5">
            <Calendar
              className="w-7 h-7 text-[#D4AF37] mx-auto stroke-[1.5]"
              aria-hidden="true"
            />
            <h2 className="font-display text-4xl sm:text-5xl font-normal tracking-wide text-[#F4F1E9]">
              Book a <span className="italic text-[#D4AF37]">Tour</span>
            </h2>
            <p className="text-xs tracking-[0.24em] uppercase text-[#8C96AA]">
              Experience Luxury in Person
            </p>
          </div>

          <BookTourForm properties={properties} loadingProperties={loadingData} />
        </div>
      </section>

      {/* 6. Customer Reviews Section (Bottom of Homepage — Existing Reviews Preserved) */}
      <section className="py-20 sm:py-28 bg-[#080F20]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-12 sm:space-y-14">
          <div className="text-center space-y-4">
            <h2 className="font-display text-4xl sm:text-5xl font-normal tracking-wide text-[#F4F1E9]">
              What Our Clients <span className="italic text-[#D4AF37]">Say</span>
            </h2>
            <div className="w-10 h-px bg-[#D4AF37]/70 mx-auto" aria-hidden="true" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {CUSTOMER_REVIEWS.map((review) => (
              <article
                key={review.name}
                className="bg-[#111B32] border border-[#1E2E4E] rounded-sm p-7 sm:p-8 flex flex-col justify-between gap-7"
              >
                <div className="space-y-5">
                  <div
                    className="flex items-center gap-1.5 text-[#D4AF37]"
                    aria-label="5 out of 5 stars"
                  >
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star key={idx} className="w-4 h-4 fill-current" aria-hidden="true" />
                    ))}
                  </div>

                  <p className="font-display italic text-lg sm:text-[1.2rem] text-[#F4F1E9] leading-relaxed">
                    “{review.quote}”
                  </p>
                </div>

                <div className="space-y-2.5">
                  <div className="w-8 h-px bg-[#D4AF37]/55" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-medium text-[#F4F1E9]">
                      {review.name}
                    </p>
                    <p className="text-[11px] tracking-[0.18em] uppercase text-[#8C96AA] mt-0.5">
                      {review.role}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
