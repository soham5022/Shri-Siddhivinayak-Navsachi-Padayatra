import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Menu, X } from 'lucide-react';
import { SacredKalashCrest } from './SacredMotifs';
import type { SupportedLanguage } from '../types/padayatra';

interface NavbarProps {
  onOpenRegistrationNotice: () => void;
}

const NAV_ITEMS = [
  { key: 'nav.home', href: '#home' },
  { key: 'nav.about', href: '#about' },
  { key: 'nav.route', href: '#route' },
  { key: 'nav.schedule', href: '#event-info' },
  { key: 'nav.organizers', href: '#organizers' },
  { key: 'nav.contact', href: '#contact' },
] as const;

export const Navbar: React.FC<NavbarProps> = ({ onOpenRegistrationNotice }) => {
  const { t, i18n } = useTranslation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const currentLang: SupportedLanguage = i18n.language === 'en' ? 'en' : 'mr';

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const switchLanguage = (lang: SupportedLanguage) => {
    if (lang !== currentLang) {
      void i18n.changeLanguage(lang);
    }
  };

  const handleNavClick = () => {
    setMobileMenuOpen(false);
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full bg-[#FFF8ED] border-t-[3px] border-t-[#650E1B] border-b border-b-[#C9A24D]/45 transition-shadow duration-200 ${
        scrolled ? 'shadow-md' : 'shadow-none'
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-[74px] items-center justify-between gap-3">
          {/* Brand Lockup */}
          <a
            href="#home"
            className="flex items-center gap-2.5 sm:gap-3 min-w-0 group"
            onClick={handleNavClick}
          >
            <SacredKalashCrest className="h-9 w-9 sm:h-10 sm:w-10 shrink-0 transition-transform duration-300 group-hover:scale-105" />
            <div className="flex flex-col min-w-0">
              <span className="font-display devanagari-safe truncate text-base sm:text-lg font-semibold text-[#650E1B] leading-tight">
                {t('common.eventTitle')}
              </span>
              <span className="truncate text-[11px] sm:text-xs font-medium text-[#5C463B]">
                {t('common.organizationName')}
              </span>
            </div>
          </a>

          {/* Desktop Navigation Links */}
          <nav aria-label="Primary" className="hidden lg:flex items-center lg:gap-3.5 xl:gap-7">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.key}
                href={item.href}
                className="relative py-2 text-[13px] xl:text-sm font-medium text-[#302018] hover:text-[#650E1B] transition-colors whitespace-nowrap after:absolute after:bottom-0.5 after:left-0 after:h-[1.5px] after:w-0 after:bg-[#E87524] after:transition-all after:duration-200 hover:after:w-full"
              >
                {t(item.key)}
              </a>
            ))}
          </nav>

          {/* Desktop Actions: Language Switcher & Registration CTA */}
          <div className="hidden lg:flex items-center gap-2.5 xl:gap-3 shrink-0">
            {/* Bilingual Switcher: मराठी | EN */}
            <div
              role="group"
              aria-label="Language selector"
              className="inline-flex items-center border border-[#C9A24D]/60 bg-[#F6EBDA] p-0.5"
            >
              <button
                type="button"
                onClick={() => switchLanguage('mr')}
                aria-label={t('common.switchToMarathi')}
                aria-pressed={currentLang === 'mr'}
                className={`min-h-[34px] px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                  currentLang === 'mr'
                    ? 'bg-[#650E1B] text-[#FFF8ED]'
                    : 'text-[#302018] hover:text-[#650E1B]'
                }`}
              >
                मराठी
              </button>
              <span className="text-[#C9A24D]/60 text-xs px-0.5 select-none" aria-hidden="true">
                |
              </span>
              <button
                type="button"
                onClick={() => switchLanguage('en')}
                aria-label={t('common.switchToEnglish')}
                aria-pressed={currentLang === 'en'}
                className={`min-h-[34px] px-2.5 text-xs font-semibold tracking-wide transition-colors cursor-pointer ${
                  currentLang === 'en'
                    ? 'bg-[#650E1B] text-[#FFF8ED]'
                    : 'text-[#302018] hover:text-[#650E1B]'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenRegistrationNotice}
              className="inline-flex min-h-[42px] items-center gap-2 bg-[#650E1B] px-4 py-2 text-sm font-medium text-[#FFF8ED] border border-[#C9A24D]/60 hover:bg-[#440710] transition-colors whitespace-nowrap cursor-pointer"
            >
              <span className="h-2 w-2 rounded-full bg-[#E87524]" aria-hidden="true" />
              {t('nav.registrationCta')}
            </button>
          </div>

          {/* Mobile Controls: Compact Language Switcher + Hamburger */}
          <div className="flex lg:hidden items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label="Language selector"
              className="inline-flex items-center border border-[#C9A24D]/60 bg-[#F6EBDA] p-0.5"
            >
              <button
                type="button"
                onClick={() => switchLanguage('mr')}
                aria-label={t('common.switchToMarathi')}
                aria-pressed={currentLang === 'mr'}
                className={`min-h-[36px] px-2 text-xs font-semibold transition-colors cursor-pointer ${
                  currentLang === 'mr'
                    ? 'bg-[#650E1B] text-[#FFF8ED]'
                    : 'text-[#302018]'
                }`}
              >
                मराठी
              </button>
              <span className="text-[#C9A24D]/60 text-[10px] select-none" aria-hidden="true">
                |
              </span>
              <button
                type="button"
                onClick={() => switchLanguage('en')}
                aria-label={t('common.switchToEnglish')}
                aria-pressed={currentLang === 'en'}
                className={`min-h-[36px] px-2 text-xs font-semibold transition-colors cursor-pointer ${
                  currentLang === 'en'
                    ? 'bg-[#650E1B] text-[#FFF8ED]'
                    : 'text-[#302018]'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation-drawer"
              aria-label={mobileMenuOpen ? t('nav.closeMenu') : t('nav.openMenu')}
              className="inline-flex h-11 w-11 items-center justify-center border border-[#C9A24D]/55 bg-[#FFF8ED] text-[#650E1B] hover:bg-[#F6EBDA] transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          id="mobile-navigation-drawer"
          aria-label="Mobile navigation"
          className="lg:hidden border-t border-[#C9A24D]/35 bg-[#FFF8ED] px-4 py-4 shadow-lg"
        >
          <div className="flex flex-col divide-y divide-[#C9A24D]/25">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.key}
                href={item.href}
                onClick={handleNavClick}
                className="flex min-h-[48px] items-center justify-between py-2 text-base font-medium text-[#302018] hover:text-[#650E1B] transition-colors"
              >
                <span>{t(item.key)}</span>
                <span className="text-xs text-[#C9A24D]" aria-hidden="true">
                  ◆
                </span>
              </a>
            ))}
          </div>

          <div className="mt-4 pt-3 border-t border-[#C9A24D]/35">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenRegistrationNotice();
              }}
              className="flex w-full min-h-[48px] items-center justify-center gap-2 bg-[#650E1B] px-5 py-3 text-base font-medium text-[#FFF8ED] border border-[#C9A24D]/60 hover:bg-[#440710] transition-colors cursor-pointer"
            >
              <span className="h-2 w-2 rounded-full bg-[#E87524]" aria-hidden="true" />
              {t('nav.registrationCta')}
            </button>
          </div>
        </nav>
      )}
    </header>
  );
};
