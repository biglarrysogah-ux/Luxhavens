import { Calendar } from 'lucide-react';
import { BookTourForm } from '../components/BookTourForm';
import type { PropertyWithMedia } from '../types/luxhaven';

interface BookTourPageProps {
  properties: PropertyWithMedia[];
  loadingData: boolean;
}

export function BookTourPage({
  properties,
  loadingData,
}: BookTourPageProps) {
  return (
    <div className="min-h-[80vh] bg-[#080F20] py-16 sm:py-24">
      <div className="max-w-xl mx-auto px-5 sm:px-8 space-y-10 lux-fade-in">
        <div className="text-center space-y-3.5">
          <Calendar
            className="w-7 h-7 text-[#D4AF37] mx-auto stroke-[1.5]"
            aria-hidden="true"
          />
          <h1 className="font-display text-4xl sm:text-5xl font-normal tracking-wide text-[#F4F1E9] text-balance">
            Book a <span className="italic text-[#D4AF37]">Tour</span>
          </h1>
          <p className="text-xs tracking-[0.24em] uppercase text-[#8C96AA]">
            Experience Luxury in Person
          </p>
        </div>

        <BookTourForm properties={properties} loadingProperties={loadingData} />
      </div>
    </div>
  );
}
