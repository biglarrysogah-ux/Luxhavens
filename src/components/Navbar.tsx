import { Lock, Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { PageRoute } from '../types/luxhaven';

interface NavbarProps {
  currentPage: PageRoute;
  onNavigate: (page: PageRoute) => void;
}

export function BrandWordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`font-display tracking-wide ${className}`}>
      <span className="text-[#F4F1E9]">Luxhaven </span>
      <span className="italic text-[#D4AF37]">Realty</span>
    </span>
  );
}

export function Navbar({ currentPage, onNavigate }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const showPadlock = currentPage !== 'tour';

  const navItems: Array<{ id: PageRoute; label: string }> = [
    { id: 'home', label: 'Home' },
    { id: 'properties', label: 'Properties Available' },
    { id: 'sell', label: 'Sell With Me' },
    { id: 'tour', label: 'Book a Tour' },
  ];

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const handleNav = (page: PageRoute) => {
    setMobileMenuOpen(false);
    onNavigate(page);
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#080F20]/95 backdrop-blur-md border-b border-[#192642]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 sm:h-20 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="text-2xl sm:text-[1.7rem] font-normal whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4AF37]"
          >
            <BrandWordmark />
          </button>

          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-8 text-xs tracking-[0.16em] uppercase font-medium"
          >
            {navItems.map((item) => {
              const active = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`relative py-1.5 transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4AF37] ${
                    active
                      ? 'text-[#D4AF37]'
                      : 'text-[#A2ACC0] hover:text-[#F4F1E9]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-0.5 h-px bg-[#D4AF37]" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {showPadlock && (
              <button
                type="button"
                onClick={() => handleNav('owner')}
                aria-label="Private Owner"
                title="Private Owner"
                className={`w-9 h-9 flex items-center justify-center rounded-sm border transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] ${
                  currentPage === 'owner'
                    ? 'border-[#D4AF37] bg-[#111B32] text-[#D4AF37]'
                    : 'border-[#1E2E4E] bg-[#0D172C] text-[#8C96AA] hover:text-[#D4AF37] hover:border-[#D4AF37]/60'
                }`}
              >
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={mobileMenuOpen}
              className="md:hidden w-11 h-11 flex items-center justify-center rounded-sm text-[#F4F1E9] hover:text-[#D4AF37] transition-colors cursor-pointer"
            >
              <Menu className="w-6 h-6 stroke-[1.5]" />
            </button>
          </div>
        </div>
      </header>

      {/* Full-screen midnight navy mobile navigation overlay */}
      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
          className="md:hidden fixed inset-0 z-50 bg-[#080F20] flex flex-col lux-fade-in"
        >
          <div className="h-16 px-5 flex items-center justify-between border-b border-[#192642]">
            <button
              type="button"
              onClick={() => handleNav('home')}
              className="text-2xl font-normal whitespace-nowrap cursor-pointer"
            >
              <BrandWordmark />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close menu"
              className="w-11 h-11 flex items-center justify-center text-[#D4AF37] hover:text-[#E2C15A] transition-colors cursor-pointer"
            >
              <X className="w-6 h-6 stroke-[1.75]" />
            </button>
          </div>

          <nav
            aria-label="Mobile Primary Navigation"
            className="flex-1 px-7 py-10 flex flex-col gap-7 overflow-y-auto"
          >
            {navItems.map((item) => {
              const active = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`text-left text-sm tracking-[0.2em] uppercase font-medium py-1 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#D4AF37]'
                      : 'text-[#F4F1E9] hover:text-[#D4AF37]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}

            {showPadlock && (
              <div className="pt-4 border-t border-[#192642]">
                <button
                  type="button"
                  onClick={() => handleNav('owner')}
                  aria-label="Private Owner"
                  className={`inline-flex items-center gap-3 text-sm tracking-[0.2em] uppercase font-medium py-1 transition-colors cursor-pointer ${
                    currentPage === 'owner'
                      ? 'text-[#D4AF37]'
                      : 'text-[#8C96AA] hover:text-[#D4AF37]'
                  }`}
                >
                  <Lock className="w-4 h-4" aria-hidden="true" />
                  <span>Private Owner</span>
                </button>
              </div>
            )}
          </nav>
        </div>
      )}
    </>
  );
}
