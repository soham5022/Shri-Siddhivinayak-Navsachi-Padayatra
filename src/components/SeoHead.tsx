import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { usePublicEvent } from '../context/EventContext';
import { buildFallbackBundle } from '../services/publicEventService';
import { resolveEventAssets } from '../config/assets';
import type { PublicEventBundle } from '../types/database';

interface SeoHeadProps {
  title?: string;
  description?: string;
  canonicalPath?: string;
  noindex?: boolean;
  includeEventStructuredData?: boolean;
}

function resolveAbsoluteUrl(pathOrUrl: string): string {
  const configuredOrigin = (import.meta.env.VITE_PUBLIC_SITE_URL as string | undefined)?.trim();
  const origin =
    configuredOrigin && !configuredOrigin.includes('localhost')
      ? configuredOrigin.replace(/\/$/, '')
      : typeof window !== 'undefined'
      ? window.location.origin
      : 'https://shrisiddhivinayakpadayatra.org';

  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const normalizedPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${origin}${normalizedPath}`;
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export const SeoHead: React.FC<SeoHeadProps> = ({
  title,
  description,
  canonicalPath = '/',
  noindex = false,
  includeEventStructuredData = false,
}) => {
  const { t, i18n } = useTranslation();
  let resolvedFromContext: PublicEventBundle | null = null;
  try {
    resolvedFromContext = usePublicEvent().bundle;
  } catch {
    resolvedFromContext = null;
  }
  const bundle = useMemo(
    () => resolvedFromContext ?? buildFallbackBundle(),
    [resolvedFromContext]
  );
  const isMarathi = i18n.language !== 'en';
  const assets = resolveEventAssets(bundle.settings);

  const defaultTitle = isMarathi
    ? `${bundle.event.title_mr} — ${bundle.event.edition_label_mr}`
    : `${bundle.event.title_en} — ${bundle.event.edition_label_en}`;
  const defaultDesc = isMarathi
    ? bundle.settings.about_lead_mr || t('hero.subtitle')
    : bundle.settings.about_lead_en || t('hero.subtitle');

  const resolvedTitle = title || defaultTitle;
  const resolvedDescription = description || defaultDesc;
  const canonicalUrl = resolveAbsoluteUrl(canonicalPath);
  const ogImageUrl = resolveAbsoluteUrl(assets.socialShareImage);

  useEffect(() => {
    document.title = resolvedTitle;
    upsertMeta('name', 'description', resolvedDescription);
    upsertMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow');

    upsertMeta('property', 'og:title', resolvedTitle);
    upsertMeta('property', 'og:description', resolvedDescription);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', ogImageUrl);
    upsertMeta('property', 'og:locale', isMarathi ? 'mr_IN' : 'en_IN');

    upsertMeta('name', 'twitter:title', resolvedTitle);
    upsertMeta('name', 'twitter:description', resolvedDescription);
    upsertMeta('name', 'twitter:image', ogImageUrl);

    let canonicalEl = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonicalEl) {
      canonicalEl = document.createElement('link');
      canonicalEl.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.setAttribute('href', canonicalUrl);

    const existingLd = document.getElementById('ssnp-event-ld');
    if (!includeEventStructuredData || noindex) {
      existingLd?.remove();
      return;
    }

    const startStop = bundle.routeStops.find((s) => s.stop_role === 'start');
    const destStop = bundle.routeStops.find((s) => s.stop_role === 'destination');

    const schema: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'Event',
      name: isMarathi ? bundle.event.title_mr : bundle.event.title_en,
      description: resolvedDescription,
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      eventStatus: 'https://schema.org/EventScheduled',
      isAccessibleForFree: true,
      url: canonicalUrl,
      image: [ogImageUrl],
      organizer: {
        '@type': 'Organization',
        name: isMarathi
          ? bundle.settings.organizer_name_mr
          : bundle.settings.organizer_name_en,
      },
      location: {
        '@type': 'Place',
        name: isMarathi
          ? `${startStop?.title_mr || t('hero.startEndpoint')} → ${destStop?.title_mr || t('hero.destEndpoint')}`
          : `${startStop?.title_en || t('hero.startEndpoint')} → ${destStop?.title_en || t('hero.destEndpoint')}`,
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Navi Mumbai / Mumbai',
          addressRegion: 'MH',
          addressCountry: 'IN',
        },
      },
    };

    // Policy: Never include unapproved event dates inside structured JSON-LD
    if (bundle.event.date_confirmed && bundle.event.event_date) {
      schema.startDate = bundle.event.event_date;
    }

    let ldEl = existingLd as HTMLScriptElement | null;
    if (!ldEl) {
      ldEl = document.createElement('script');
      ldEl.id = 'ssnp-event-ld';
      ldEl.type = 'application/ld+json';
      document.head.appendChild(ldEl);
    }
    ldEl.textContent = JSON.stringify(schema);

    return () => {
      document.getElementById('ssnp-event-ld')?.remove();
    };
  }, [
    bundle.event.date_confirmed,
    bundle.event.event_date,
    bundle.event.title_en,
    bundle.event.title_mr,
    bundle.routeStops,
    bundle.settings.organizer_name_en,
    bundle.settings.organizer_name_mr,
    canonicalUrl,
    includeEventStructuredData,
    isMarathi,
    noindex,
    ogImageUrl,
    resolvedDescription,
    resolvedTitle,
    t,
  ]);

  return null;
};
