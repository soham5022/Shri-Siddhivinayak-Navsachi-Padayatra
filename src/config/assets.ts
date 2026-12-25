import type { EventSettings } from '../types/database';

/**
 * Centralized Event Photography & Artwork Architecture
 * ---------------------------------------------------------------------------
 * Supplied high-integrity WebP assets live in public/images/ with semantic
 * filenames so administrators can replace them in Admin -> Website Appearance
 * or by replacing files cleanly without source changes.
 */
export interface CentralizedAssetSlots {
  heroSiddhivinayak: string;
  heroFocalPoint: string;
  aboutDevotion: string;
  routeMapReference: string;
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
  heroSiddhivinayak: '/images/siddhivinayak-hero.webp',
  heroFocalPoint: 'center 42%',
  aboutDevotion: '/images/about-devotion.jpg',
  routeMapReference: '/images/padayatra-route-reference.webp',
  startingTemple: null,
  destinationTemple: null,
  poojaAarti: null,
  devoteesFlags: null,
  founderPortrait: '/images/anand-kamat-founder.webp',
  foundationLogo: null,
  officialPoster: null,
  socialShareImage: '/images/og-siddhivinayak-share.jpg',
  templeTextureLabel: 'temple-paper-surface',
};

export function resolveEventAssets(settings?: Partial<EventSettings> | null): CentralizedAssetSlots {
  return {
    heroSiddhivinayak: settings?.hero_image_url?.trim() || CENTRAL_ASSETS.heroSiddhivinayak,
    heroFocalPoint: settings?.hero_focal_point?.trim() || CENTRAL_ASSETS.heroFocalPoint,
    aboutDevotion: settings?.about_image_url?.trim() || CENTRAL_ASSETS.aboutDevotion,
    routeMapReference:
      settings?.route_map_image_url?.trim() || CENTRAL_ASSETS.routeMapReference,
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
