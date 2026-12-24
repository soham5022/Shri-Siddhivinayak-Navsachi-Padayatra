import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, Globe, Ticket } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePublicEvent } from '../context/EventContext';
import { resolveEventAssets } from '../config/assets';
import { SacredOmCrest } from './SacredMotifs';

export interface NavbarProps {
  onOpenModal?: () => void;
  onOpenRegisterNotice?: () => void;
  onOpenRegistrationNotice?: () => void;
}

const SECTION_IDS = ['home', 'about', 'route', 'schedule', 'gallery', 'organizers', 'contact'];

export const Navbar: React.FC<NavbarProps> = ({
  onOpenModal,
  onOpenRegisterNotice,
  onOpenRegistrationNotice,
}) => {
  const { t, i18n } = useTranslation();
  const { bundle } = usePublicEvent();
  const location = useLocation();
  const isHomePage = location.pathname === '/';

  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('home');

  const isMarathi = i18n.language !== 'en';
  const isPublicLiveOpen =
    bundle.event.registration_status === 'open' &&
    (bundle.event.registration_mode ?? 'CLOSED') === 'LIVE';
  const regStatus = isPublicLiveOpen
    ? 'open'
    : bundle.event.registration_status === 'closed'
      ? 'closed'
      : 'coming_soon';
  const assets = resolveEventAssets(bundle.settings);
  const handleTriggerModal =
    onOpenRegistrationNotice ?? onOpenRegisterNotice ?? onOpenModal;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!isHomePage || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const elements = SECTION_IDS.map((id) => document.getElementById(id)).filter(
      (el): el is HTMLElement => Boolean(el)
    );
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.35, 0.6] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [isHomePage, bundle.gallery.length]);

  const toggleLanguage = () => {
    void i18n.changeLanguage(isMarathi ? 'en' : 'mr');
  };

  const hasPublishedGallery = bundle.gallery.length > 0;
  const navItems: Array<{ key: string; href: string; isRoute?: boolean; label: string }> = [
    { key: 'home', href: '#home', label: t('nav.home') },
    { key: 'about', href: '#about', label: t('nav.about') },
    { key: 'route', href: '#route', label: t('nav.route') },
    { key: 'schedule', href: '#schedule', label: t('nav.schedule') },
    {
      key: 'gallery',
      href: isHomePage && hasPublishedGallery ? '#gallery' : '/gallery',
      isRoute: !(isHomePage && hasPublishedGallery),
      label: t('nav.gallery'),
    },
    { key: 'organizers', href: '#organizers', label: t('nav.organizers') },
    { key: 'contact', href: '#contact', label: t('nav.contact') },
  ];

  const resolveHref = (hashHref: string) => (isHomePage ? hashHref : `/${hashHref}`);

  const isNavItemActive = (item: { key: string; isRoute?: boolean }) => {
    if (location.pathname === '/gallery' && item.key === 'gallery') return true;
    if (isHomePage && !item.isRoute && activeSection === item.key) return true;
    if (isHomePage && item.key === 'gallery' && activeSection === 'gallery') return true;
    return false;
  };

  const registrationLabel =
    regStatus === 'open'
      ? t('nav.registrationOpenCta')
      : regStatus === 'closed'
        ? t('nav.registrationClosedCta')
        : t('nav.register');

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
        scrolled
          ? 'border-b border-[#D4AF37]/45 bg-[#450609]/95 shadow-sm backdrop-blur-md'
          : 'border-b border-[#D4AF37]/25 bg-[#450609]/90 backdrop-blur-sm'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
        {/* Brand Identity */}
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="flex min-w-0 items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
        >
          {assets.foundationLogo ? (
            <img
              src={assets.foundationLogo}
              alt={t('common.organizationName')}
              className="h-9 w-9 shrink-0 rounded-full border border-[#D4AF37]/60 object-cover"
            />
          ) : (
            <SacredOmCrest className="h-9 w-9 shrink-0 text-[#D4AF37]" />
          )}
          <div className="min-w-0">
            <p className="truncate font-display devanagari-safe text-sm font-bold text-[#FFF5DF] sm:text-base">
              {t('common.eventTitle')}
            </p>
            <p className="truncate text-[11px] font-medium text-[#D4AF37]">
              {t('common.organizationName')}
            </p>
          </div>
        </Link>

        {/* Desktop 8-Item Navigation */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-4 xl:flex 2xl:gap-5">
          {navItems.map((item) => {
            const active = isNavItemActive(item);
            const cls = `devanagari-safe whitespace-nowrap border-b-2 py-1 text-xs font-medium tracking-wide transition-colors xl:text-sm ${
              active
                ? 'border-[#F58220] text-[#D4AF37]'
                : 'border-transparent text-[#FFF5DF]/90 hover:text-[#D4AF37]'
            }`;
            return item.isRoute ? (
              <Link key={item.key} to={item.href} aria-current={active ? 'page' : undefined} className={cls}>
                {item.label}
              </Link>
            ) : (
              <a
                key={item.key}
                href={resolveHref(item.href)}
                onClick={() => isHomePage && setActiveSection(item.key)}
                className={cls}
              >
                {item.label}
              </a>
            );
          })}

          {regStatus === 'open' ? (
            <Link
              to="/register"
              className={`inline-flex min-h-[38px] items-center px-4 py-1.5 text-xs font-bold transition-colors ${
                location.pathname === '/register'
                  ? 'bg-[#D4AF37] text-[#160B07]'
                  : 'bg-[#F58220] text-[#160B07] hover:bg-[#ff9438]'
              }`}
            >
              {registrationLabel}
            </Link>
          ) : (
            <a
              href={resolveHref('#registration')}
              onClick={(e) => {
                if (isHomePage && handleTriggerModal) {
                  e.preventDefault();
                  handleTriggerModal();
                }
              }}
              className="inline-flex min-h-[38px] items-center border border-[#D4AF37]/60 bg-[#650E1B] px-3.5 py-1.5 text-xs font-semibold text-[#FFF5DF] transition-colors hover:border-[#F58220]"
            >
              {registrationLabel}
            </a>
          )}
        </nav>

        {/* Utility Actions */}
        <div className="flex shrink-0 items-center gap-2">
          <Link
            to="/pass"
            aria-current={location.pathname.startsWith('/pass') ? 'page' : undefined}
            className={`hidden min-h-[40px] items-center gap-1.5 border px-3 py-1.5 text-xs font-medium transition-colors sm:inline-flex ${
              location.pathname.startsWith('/pass')
                ? 'border-[#F58220] bg-[#650E1B] text-[#D4AF37]'
                : 'border-[#D4AF37]/40 text-[#FFF5DF] hover:border-[#D4AF37] hover:text-[#D4AF37]'
            }`}
          >
            <Ticket className="h-3.5 w-3.5 text-[#D4AF37]" aria-hidden="true" />
            <span>{t('nav.pass')}</span>
          </Link>

          <button
            type="button"
            onClick={toggleLanguage}
            aria-label={isMarathi ? t('common.switchToEnglish') : t('common.switchToMarathi')}
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-1.5 border border-[#D4AF37]/50 bg-[#650E1B]/80 px-3 py-1.5 text-xs font-semibold text-[#FFF5DF] transition-colors hover:border-[#F58220]"
          >
            <Globe className="h-3.5 w-3.5 text-[#D4AF37]" aria-hidden="true" />
            <span>{isMarathi ? 'EN' : 'मराठी'}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation-drawer"
            aria-label={mobileOpen ? t('nav.closeMenu') : t('nav.openMenu')}
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center border border-[#D4AF37]/45 text-[#FFF5DF] hover:border-[#F58220] xl:hidden"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Responsive Drawer */}
      {mobileOpen && (
        <div
          id="mobile-navigation-drawer"
          className="border-t border-[#D4AF37]/30 bg-[#450609] px-4 py-4 shadow-lg xl:hidden"
        >
          <nav aria-label="Mobile navigation" className="grid gap-1">
            {navItems.map((item) => {
              const cls = `flex min-h-[44px] items-center border-b border-[#D4AF37]/15 px-2 devanagari-safe text-sm font-medium transition-colors ${
                isNavItemActive(item) ? 'text-[#D4AF37]' : 'text-[#FFF5DF] hover:text-[#D4AF37]'
              }`;
              return item.isRoute ? (
                <Link
                  key={item.key}
                  to={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cls}
                >
                  {item.label}
                </Link>
              ) : (
                <a
                  key={item.key}
                  href={resolveHref(item.href)}
                  onClick={() => {
                    if (isHomePage) setActiveSection(item.key);
                    setMobileOpen(false);
                  }}
                  className={cls}
                >
                  {item.label}
                </a>
              );
            })}
            <Link
              to="/pass"
              onClick={() => setMobileOpen(false)}
              className="flex min-h-[44px] items-center gap-2 border-b border-[#D4AF37]/15 px-2 text-sm font-medium text-[#D4AF37]"
            >
              <Ticket className="h-4 w-4" aria-hidden="true" />
              <span>{t('nav.pass')}</span>
            </Link>
            <div className="pt-3">
              {regStatus === 'open' ? (
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-[44px] w-full items-center justify-center bg-[#F58220] px-4 py-2.5 text-sm font-bold text-[#160B07]"
                >
                  {t('hero.openCta')}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    handleTriggerModal?.();
                  }}
                  className="flex min-h-[44px] w-full cursor-pointer items-center justify-center border border-[#D4AF37]/60 bg-[#650E1B] px-4 py-2.5 text-sm font-semibold text-[#FFF5DF]"
                >
                  {regStatus === 'closed' ? t('hero.closedCta') : t('hero.primaryCta')}
                </button>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};
