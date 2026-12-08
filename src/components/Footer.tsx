import { Instagram, Lock, MessageCircle } from 'lucide-react';
import {
  BRAND_NAME,
  INSTAGRAM_URL,
  INSTAGRAM_USERNAME,
  WHATSAPP_DISPLAY_NUMBER,
  buildWhatsAppUrl,
} from '../lib/constants';
import type { PageRoute } from '../types/luxhaven';
import { BrandWordmark } from './Navbar';

interface FooterProps {
  currentPage: PageRoute;
  onNavigate: (page: PageRoute) => void;
}

export function Footer({ currentPage, onNavigate }: FooterProps) {
  const showPadlock = currentPage !== 'tour';

  return (
    <footer className="bg-[#060B17] border-t border-[#192642] text-[#8C96AA]">
      <div className="max-w-5xl mx-auto px-5 sm:px-8 py-14 sm:py-16 text-center space-y-8">
        {/* Centered Wordmark & Tagline */}
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="text-3xl sm:text-4xl font-normal tracking-wide cursor-pointer hover:opacity-90 transition-opacity"
          >
            <BrandWordmark />
          </button>
          <p className="text-[11px] sm:text-xs tracking-[0.24em] uppercase text-[#8C96AA]">
            Exceptional Homes. Extraordinary Living.
          </p>
        </div>

        {/* Navigation Links */}
        <nav
          aria-label="Footer Navigation"
          className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs tracking-[0.18em] uppercase font-medium"
        >
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="text-[#A2ACC0] hover:text-[#D4AF37] transition-colors whitespace-nowrap cursor-pointer"
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => onNavigate('properties')}
            className="text-[#A2ACC0] hover:text-[#D4AF37] transition-colors whitespace-nowrap cursor-pointer"
          >
            Properties Available
          </button>
          <button
            type="button"
            onClick={() => onNavigate('sell')}
            className="text-[#A2ACC0] hover:text-[#D4AF37] transition-colors whitespace-nowrap cursor-pointer"
          >
            Sell With Me
          </button>
          <button
            type="button"
            onClick={() => onNavigate('tour')}
            className="text-[#A2ACC0] hover:text-[#D4AF37] transition-colors whitespace-nowrap cursor-pointer"
          >
            Book a Tour
          </button>
        </nav>

        {/* Social & Direct Contact */}
        <div className="flex flex-wrap items-center justify-center gap-6 text-xs tracking-[0.16em] uppercase">
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-[#A2ACC0] hover:text-[#D4AF37] transition-colors whitespace-nowrap"
          >
            <Instagram className="w-4 h-4 text-[#D4AF37]" aria-hidden="true" />
            <span>@{INSTAGRAM_USERNAME}</span>
          </a>

          <a
            href={buildWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-[#A2ACC0] hover:text-[#D4AF37] transition-colors whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4 text-[#D4AF37]" aria-hidden="true" />
            <span>{WHATSAPP_DISPLAY_NUMBER}</span>
          </a>

          {showPadlock && (
            <button
              type="button"
              onClick={() => onNavigate('owner')}
              aria-label="Private Owner"
              title="Private Owner"
              className="inline-flex items-center justify-center w-8 h-8 rounded-sm border border-[#1E2E4E] bg-[#0B1325] text-[#8C96AA] hover:text-[#D4AF37] hover:border-[#D4AF37]/60 transition-colors cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Subtle Divider & Copyright */}
        <div className="pt-8 border-t border-[#16223D]">
          <p className="text-xs tracking-[0.08em] text-[#68748B]">
            &copy; {new Date().getFullYear()} {BRAND_NAME}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
