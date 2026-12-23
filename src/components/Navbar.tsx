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

  const isMarathi = i18n.language !== 'en';
  const regStatus = bundle.event.registration_status;
  const assets = resolveEventAssets(bundle.settings);
  const handleTriggerModal =
    onOpenRegistrationNotice ?? onOpenRegisterNotice ?? onOpenModal;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const toggleLanguage = () => {
    void i18n.changeLanguage(isMarathi ? 'en' : 'mr');
  };

  const navItems = [
    { key: 'home', href: '#home', label: t('nav.home') },
    { key: 'about', href: '#about', label: t('nav.about') },
    { key: 'route', href: '#route', label: t('nav.route') },
    { key: 'schedule', href: '#schedule', label: t('nav.schedule') },
    {
      key: 'gallery',
      href: bundle.gallery.length > 0 ? '#gallery' : '#poster',
      label: t('nav.gallery'),
    },
    { key: 'organizers', href: '#organizers', label: t('nav.organizers') },
    { key: 'contact', href: '#contact', label: t('nav.contact') },
  ];

  const resolveHref = (hashHref: string) => (isHomePage ? hashHref : `/${hashHref}`);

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
          ? 'border-b border-[#D4AF37]/40 bg-[#450609]/95 shadow-sm backdrop-blur-md'
          : 'border-b border-[#D4AF37]/20 bg-[#450609]/85 backdrop-blur-sm'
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
        <nav aria-label="Primary navigation" className="hidden items-center gap-5 xl:flex">
          {navItems.map((item) => (
            <a
              key={item.key}
              href={resolveHref(item.href)}
              className="devanagari-safe whitespace-nowrap text-xs font-medium tracking-wide text-[#FFF5DF]/90 transition-colors hover:text-[#D4AF37] xl:text-sm"
            >
              {item.label}
            </a>
          ))}

          {regStatus === 'open' ? (
            <Link
              to="/register"
              className="inline-flex min-h-[38px] items-center bg-[#F58220] px-4 py-1.5 text-xs font-bold text-[#160B07] transition-colors hover:bg-[#ff9438]"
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
            className="hidden min-h-[40px] items-center gap-1.5 border border-[#D4AF37]/40 px-3 py-1.5 text-xs font-medium text-[#FFF5DF] transition-colors hover:border-[#D4AF37] hover:text-[#D4AF37] sm:inline-flex"
          >
            <Ticket className="h-3.5 w-3.5 text-[#D4AF37]" aria-hidden="true" />
            <span>{t('nav.pass')}</span>
          </Link>

          <button
            type="button"
            onClick={toggleLanguage}
            aria-label={isMarathi ? t('common.switchToEnglish') : t('common.switchToMarathi')}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 border border-[#D4AF37]/50 bg-[#650E1B]/80 px-3 py-1.5 text-xs font-semibold text-[#FFF5DF] transition-colors hover:border-[#F58220]"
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
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[#D4AF37]/45 text-[#FFF5DF] hover:border-[#F58220] xl:hidden"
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
            {navItems.map((item) => (
              <a
                key={item.key}
                href={resolveHref(item.href)}
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[44px] items-center border-b border-[#D4AF37]/15 px-2 devanagari-safe text-sm font-medium text-[#FFF5DF] hover:text-[#D4AF37]"
              >
                {item.label}
              </a>
            ))}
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
                  className="flex min-h-[44px] w-full items-center justify-center border border-[#D4AF37]/60 bg-[#650E1B] px-4 py-2.5 text-sm font-semibold text-[#FFF5DF]"
                >
                  {t('hero.primaryCta')}
                </button>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};
