export const BRAND_NAME = 'Luxhaven Realty';

export const WHATSAPP_DISPLAY_NUMBER = '+233551056514';
export const WHATSAPP_WA_ME_NUMBER = '233551056514';

export const INSTAGRAM_USERNAME = 'Luxhaven_realty';
export const INSTAGRAM_URL = 'https://www.instagram.com/Luxhaven_realty/';

export const SELL_WITH_ME_MESSAGE =
  'Looking for the right agent to help you sell your property? Well, look no further. Contact us through the WhatsApp link below.';

export const STORAGE_BUCKETS = {
  HOMEPAGE_BACKGROUND: 'homepage-background',
  PROPERTY_MEDIA: 'property-media',
  SELL_WITH_ME_PROFILE: 'sell-with-me-profile',
} as const;

// Purely visual AI-generated architectural luxury house images for the Homepage ONLY
export const HOMEPAGE_ONLY_LUXURY_IMAGES = [
  {
    src: '/src/assets/images/luxury_coastal_villa_1796604383288.jpg',
    alt: 'Luxury coastal architectural estate at twilight',
  },
  {
    src: '/src/assets/images/luxury_estate_twilight_1796604385106.jpg',
    alt: 'Contemporary luxury residence with reflective water courtyard',
  },
  {
    src: '/src/assets/images/luxury_courtyard_residence_1796604385216.jpg',
    alt: 'Modern architectural courtyard villa at dusk',
  },
  {
    src: '/src/assets/images/luxury_glass_pavilion_1796604384409.jpg',
    alt: 'Minimalist glass and stone luxury pavilion at blue hour',
  },
] as const;

export function buildWhatsAppUrl(message?: string): string {
  const base = `https://wa.me/${WHATSAPP_WA_ME_NUMBER}`;
  if (!message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}
