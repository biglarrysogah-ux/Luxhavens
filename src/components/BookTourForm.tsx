import { CheckCircle2, MessageCircle, Send } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { WHATSAPP_DISPLAY_NUMBER, buildWhatsAppUrl } from '../lib/constants';
import type { PropertyWithMedia } from '../types/luxhaven';

interface BookTourFormProps {
  properties: PropertyWithMedia[];
  loadingProperties: boolean;
}

export function BookTourForm({
  properties,
  loadingProperties,
}: BookTourFormProps) {
  const [fullName, setFullName] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [callNumber, setCallNumber] = useState('');
  const [selectedPropertyId, setSelectedPropertyId] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [preparedWhatsAppUrl, setPreparedWhatsAppUrl] = useState<string | null>(null);
  const [preparedPreview, setPreparedPreview] = useState<string | null>(null);

  useEffect(() => {
    if (selectedPropertyId && !properties.some((p) => p.id === selectedPropertyId)) {
      setSelectedPropertyId('');
    }
  }, [properties, selectedPropertyId]);

  const validatePhone = (value: string) => {
    const digits = value.replace(/[^0-9]/g, '');
    return digits.length >= 7 && digits.length <= 16;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setPreparedWhatsAppUrl(null);
    setPreparedPreview(null);

    const trimmedName = fullName.trim();
    const trimmedWhatsapp = whatsappNumber.trim();
    const trimmedCall = callNumber.trim();

    if (!trimmedName || trimmedName.length < 2) {
      setErrorMessage('Please enter your full name.');
      return;
    }

    if (!validatePhone(trimmedWhatsapp)) {
      setErrorMessage('Please enter a valid WhatsApp number.');
      return;
    }

    if (!validatePhone(trimmedCall)) {
      setErrorMessage('Please enter a valid call number.');
      return;
    }

    const chosenProperty = properties.find((p) => p.id === selectedPropertyId);
    if (!chosenProperty) {
      setErrorMessage('Please select the property you want to tour.');
      return;
    }

    const propertyLabel = `${chosenProperty.location} (${chosenProperty.price})`;
    const message = [
      'Hello Luxhaven Realty, I would like to book a property tour.',
      '',
      `Full Name: ${trimmedName}`,
      `WhatsApp Number: ${trimmedWhatsapp}`,
      `Call Number: ${trimmedCall}`,
      `Property: ${propertyLabel}`,
    ].join('\n');

    setPreparedPreview(message);
    setPreparedWhatsAppUrl(buildWhatsAppUrl(message));
  };

  return (
    <div className="bg-[#111B32] border border-[#1E2E4E] rounded-sm p-6 sm:p-9 shadow-2xl">
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        <div>
          <label
            htmlFor="tour-full-name"
            className="block text-[11px] font-medium tracking-[0.16em] uppercase text-[#8C96AA] mb-2"
          >
            Full Name
          </label>
          <input
            id="tour-full-name"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Enter your full name"
            className="w-full h-12 px-4 rounded-sm bg-[#0B1325] border border-[#203052] text-sm text-[#F4F1E9] placeholder:text-[#5B6780] focus:outline-none focus:border-[#D4AF37] transition-colors"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="tour-whatsapp"
              className="block text-[11px] font-medium tracking-[0.16em] uppercase text-[#8C96AA] mb-2"
            >
              WhatsApp Number
            </label>
            <input
              id="tour-whatsapp"
              type="tel"
              required
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              placeholder="+233 XXX XXX XXXX"
              className="w-full h-12 px-4 rounded-sm bg-[#0B1325] border border-[#203052] text-sm text-[#F4F1E9] placeholder:text-[#5B6780] focus:outline-none focus:border-[#D4AF37] transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="tour-call"
              className="block text-[11px] font-medium tracking-[0.16em] uppercase text-[#8C96AA] mb-2"
            >
              Call Number
            </label>
            <input
              id="tour-call"
              type="tel"
              required
              value={callNumber}
              onChange={(e) => setCallNumber(e.target.value)}
              placeholder="+233 XXX XXX XXXX"
              className="w-full h-12 px-4 rounded-sm bg-[#0B1325] border border-[#203052] text-sm text-[#F4F1E9] placeholder:text-[#5B6780] focus:outline-none focus:border-[#D4AF37] transition-colors"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="tour-property"
            className="block text-[11px] font-medium tracking-[0.16em] uppercase text-[#8C96AA] mb-2"
          >
            Property Selection
          </label>
          {loadingProperties ? (
            <div className="h-12 px-4 flex items-center rounded-sm bg-[#0B1325] border border-[#203052] text-sm text-[#8C96AA]">
              Loading properties...
            </div>
          ) : (
            <select
              id="tour-property"
              required
              value={selectedPropertyId}
              onChange={(e) => setSelectedPropertyId(e.target.value)}
              disabled={properties.length === 0}
              className="w-full h-12 px-4 rounded-sm bg-[#0B1325] border border-[#203052] text-sm text-[#F4F1E9] focus:outline-none focus:border-[#D4AF37] transition-colors disabled:opacity-55"
            >
              <option value="">
                {properties.length === 0
                  ? 'No properties currently available'
                  : 'Select a property'}
              </option>
              {properties.map((prop) => (
                <option key={prop.id} value={prop.id}>
                  {prop.location} — {prop.price}
                </option>
              ))}
            </select>
          )}
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="p-3.5 rounded-sm bg-red-950/60 border border-red-800/70 text-sm text-red-200"
          >
            {errorMessage}
          </div>
        )}

        <button
          type="submit"
          disabled={loadingProperties || properties.length === 0}
          className="w-full h-12 inline-flex items-center justify-center gap-2.5 px-6 rounded-sm bg-[#D4AF37] text-[#080F20] font-semibold text-xs sm:text-sm tracking-[0.14em] uppercase hover:bg-[#E2C15A] disabled:opacity-45 disabled:cursor-not-allowed transition-colors duration-200 cursor-pointer"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
          <span>Send via WhatsApp</span>
        </button>
      </form>

      {preparedWhatsAppUrl && preparedPreview && (
        <div className="mt-7 pt-7 border-t border-[#1E2E4E] space-y-4">
          <div className="flex items-start gap-2.5 text-emerald-300 text-sm font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>Prepared for WhatsApp ({WHATSAPP_DISPLAY_NUMBER}):</span>
          </div>

          <pre className="p-4 rounded-sm bg-[#0B1325] border border-[#1E2E4E] text-xs sm:text-sm text-[#E6E2D8] whitespace-pre-wrap font-sans leading-relaxed">
            {preparedPreview}
          </pre>

          <a
            href={preparedWhatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-12 inline-flex items-center justify-center gap-2 px-6 rounded-sm bg-[#22C55E] text-white font-semibold text-xs sm:text-sm tracking-[0.12em] uppercase hover:bg-[#1FB254] transition-colors"
          >
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
            <span>Open WhatsApp</span>
          </a>
        </div>
      )}
    </div>
  );
}
