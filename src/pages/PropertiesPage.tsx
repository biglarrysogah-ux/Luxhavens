import { PropertyCard } from '../components/PropertyCard';
import type { PropertyWithMedia } from '../types/luxhaven';

interface PropertiesPageProps {
  properties: PropertyWithMedia[];
  loadingData: boolean;
  dataError: string | null;
}

export function PropertiesPage({
  properties,
  loadingData,
  dataError,
}: PropertiesPageProps) {
  return (
    <div className="min-h-[78vh] bg-[#080F20] py-16 sm:py-24">
      <div className="max-w-6xl mx-auto px-5 sm:px-8">
        <div className="text-center space-y-3.5 lux-fade-in">
          <h1 className="font-display text-4xl sm:text-5xl font-normal tracking-wide text-[#F4F1E9] text-balance">
            Properties <span className="italic text-[#D4AF37]">Available</span>
          </h1>
          <div className="w-10 h-px bg-[#D4AF37]/70 mx-auto" aria-hidden="true" />
          <p className="text-xs tracking-[0.24em] uppercase text-[#8C96AA]">
            Curated Luxury Residences
          </p>
        </div>

        <div className="mt-12 sm:mt-14">
          {loadingData ? (
            <div className="py-12 text-center text-[#8C96AA] text-sm tracking-wide">
              Loading properties...
            </div>
          ) : dataError ? (
            <div className="max-w-2xl mx-auto p-6 rounded-sm bg-[#111B32] border border-[#243658] text-sm text-amber-200 text-center">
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
    </div>
  );
}
