import type { EventSettings } from '../types/database';

/**
 * Centralized Event Photography & Artwork Architecture
 * ---------------------------------------------------------------------------
 * Replace defaults here OR upload assets dynamically in Admin -> Website
 * Appearance without redesigning or touching UI components.
 * Empty string/null means the asset is not supplied yet and components render
 * dignified architectural frames or hide empty showcases gracefully.
 */
export interface CentralizedAssetSlots {
  heroSiddhivinayak: string;
  heroFocalPoint: string;
  aboutDevotion: string;
  startingTemple: string | null;
  destinationTemple: string | null;
  poojaAarti: string | null;
  devoteesFlags: string | null;
  founderPortrait: string | null;
  foundationLogo: string | null;
  officialPoster: string | null;
  socialShareImage: string;
  templeTextureLabel: string;
}

export const CENTRAL_ASSETS: CentralizedAssetSlots = {
  heroSiddhivinayak: '/images/hero-siddhivinayak.jpg',
  heroFocalPoint: 'right',
  aboutDevotion: '/images/about-devotion.jpg',
  startingTemple: null,
  destinationTemple: null,
  poojaAarti: null,
  devoteesFlags: null,
  founderPortrait: null,
  foundationLogo: null,
  officialPoster: null,
  socialShareImage: '/images/hero-siddhivinayak.jpg',
  templeTextureLabel: 'temple-paper-surface',
};

export function resolveEventAssets(settings?: Partial<EventSettings> | null): CentralizedAssetSlots {
  return {
    heroSiddhivinayak: settings?.hero_image_url?.trim() || CENTRAL_ASSETS.heroSiddhivinayak,
    heroFocalPoint: settings?.hero_focal_point?.trim() || CENTRAL_ASSETS.heroFocalPoint,
    aboutDevotion: settings?.about_image_url?.trim() || CENTRAL_ASSETS.aboutDevotion,
    startingTemple: settings?.start_temple_image_url?.trim() || CENTRAL_ASSETS.startingTemple,
    destinationTemple:
      settings?.destination_temple_image_url?.trim() || CENTRAL_ASSETS.destinationTemple,
    poojaAarti: settings?.pooja_image_url?.trim() || CENTRAL_ASSETS.poojaAarti,
    devoteesFlags: settings?.devotees_image_url?.trim() || CENTRAL_ASSETS.devoteesFlags,
    founderPortrait: settings?.founder_photo_url?.trim() || CENTRAL_ASSETS.founderPortrait,
    foundationLogo: settings?.foundation_logo_url?.trim() || CENTRAL_ASSETS.foundationLogo,
    officialPoster:
      settings?.poster_published && settings?.poster_image_url?.trim()
        ? settings.poster_image_url.trim()
        : CENTRAL_ASSETS.officialPoster,
    socialShareImage: settings?.social_share_image_url?.trim() || CENTRAL_ASSETS.socialShareImage,
    templeTextureLabel: CENTRAL_ASSETS.templeTextureLabel,
  };
}

export function isSectionVisible(
  settings: Partial<EventSettings> | null | undefined,
  key: keyof NonNullable<EventSettings['section_visibility']>
): boolean {
  if (!settings?.section_visibility) return true;
  return settings.section_visibility[key] !== false;
}
