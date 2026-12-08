import { Instagram, MessageCircle } from 'lucide-react';
import { BackgroundVideoBackdrop } from '../components/BackgroundVideoBackdrop';
import {
  INSTAGRAM_URL,
  INSTAGRAM_USERNAME,
  SELL_WITH_ME_MESSAGE,
  WHATSAPP_DISPLAY_NUMBER,
  buildWhatsAppUrl,
} from '../lib/constants';
import type { SiteAssetsState } from '../types/luxhaven';

interface SellWithMePageProps {
  assets: SiteAssetsState;
}

export function SellWithMePage({ assets }: SellWithMePageProps) {
  return (
    <div className="relative min-h-[82vh] flex flex-col justify-center border-b border-[#192642] overflow-hidden">
      {/* Shared Background Video matching Homepage */}
      <BackgroundVideoBackdrop videoUrl={assets.homepageVideoUrl} />

      <div className="relative z-10 max-w-3xl mx-auto w-full px-5 sm:px-8 py-20 sm:py-28 text-center space-y-8 lux-fade-in">
        <div className="w-10 h-px bg-[#D4AF37]/80 mx-auto" aria-hidden="true" />

        <h1 className="font-display text-4xl sm:text-6xl font-normal tracking-wide text-[#F4F1E9] text-balance">
          Sell With <span className="italic text-[#D4AF37]">Me</span>
        </h1>

        <p className="text-base sm:text-xl text-[#E6E2D8] font-normal leading-relaxed max-w-xl mx-auto">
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

        {/* Owner Profile Picture Area — Remains completely blank until owner uploads actual photograph */}
        <div className="pt-6 min-h-16">
          {assets.sellProfileUrl && (
            <div className="w-48 sm:w-56 aspect-[4/5] mx-auto rounded-sm overflow-hidden border border-[#D4AF37]/40 bg-[#111B32] shadow-2xl">
              <img
                src={assets.sellProfileUrl}
                alt="Luxhaven Realty Owner"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
