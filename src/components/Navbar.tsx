import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { SacredKalashCrest } from './SacredMotifs';
import { usePublicEvent } from '../context/EventContext';
import type { SupportedLanguage } from '../types/padayatra';

interface NavbarProps {
  onOpenRegistrationNotice: () => void;
}

const SECTION_NAV_ITEMS = [
  { key: 'nav.home', hash: 'home' },
  { key: 'nav.about', hash: 'about' },
  { key: 'nav.route', hash: 'route' },
  { key: 'nav.schedule', hash: 'event-info' },
  { key: 'nav.organizers', hash: 'organizers' },
  { key: 'nav.contact', hash: 'contact' },
] as const;

export const Navbar: React.FC<NavbarProps> = ({ onOpenRegistrationNotice }) => {
  const { t, i18n } = useTranslation();
  const { bundle } = usePublicEvent();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const currentLang: SupportedLanguage = i18n.language === 'en' ? 'en' : 'mr';
  const regStatus = bundle.event.registration_status;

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

  const scrollToSection = (hash: string) => {
    setMobileMenuOpen(false);
    if (location.pathname !== '/') {
      navigate(`/#${hash}`);
      window.setTimeout(() => {
        document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
      return;
    }
    document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
  };

  const handlePrimaryCta = () => {
    setMobileMenuOpen(false);
    if (regStatus === 'open') {
      navigate('/register');
    } else {
      onOpenRegistrationNotice();
    }
  };

  const ctaLabel =
    regStatus === 'open'
      ? t('nav.registrationOpenCta')
      : regStatus === 'closed'
      ? t('nav.registrationClosedCta')
      : t('nav.registrationCta');

  const orgName =
    (currentLang === 'mr'
      ? bundle.settings.organizer_name_mr
      : bundle.settings.organizer_name_en) || t('common.organizationName');

  return (
    <header
      className={`no-print sticky top-0 z-40 w-full bg-[#FFF8ED] border-t-[3px] border-t-[#650E1B] border-b border-b-[#C9A24D]/45 transition-shadow duration-200 ${
        scrolled ? 'shadow-md' : 'shadow-none'
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-[74px] items-center justify-between gap-3">
          {/* Brand Lockup */}
          <Link
            to="/"
            onClick={() => scrollToSection('home')}
            className="flex items-center gap-2.5 sm:gap-3 min-w-0 group"
          >
            <SacredKalashCrest className="h-9 w-9 sm:h-10 sm:w-10 shrink-0 transition-transform duration-300 group-hover:scale-105" />
            <div className="flex flex-col min-w-0">
              <span className="font-display devanagari-safe truncate text-base sm:text-lg font-semibold text-[#650E1B] leading-tight">
                {t('common.eventTitle')}
              </span>
              <span className="truncate text-[11px] sm:text-xs font-medium text-[#5C463B]">
                {orgName}
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav aria-label="Primary" className="hidden lg:flex items-center lg:gap-3 xl:gap-5">
            {SECTION_NAV_ITEMS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => scrollToSection(item.hash)}
                className="relative py-2 text-[13px] xl:text-sm font-medium text-[#302018] hover:text-[#650E1B] transition-colors whitespace-nowrap after:absolute after:bottom-0.5 after:left-0 after:h-[1.5px] after:w-0 after:bg-[#E87524] after:transition-all after:duration-200 hover:after:w-full cursor-pointer"
              >
                {t(item.key)}
              </button>
            ))}
            <Link
              to="/pass"
              className={`relative py-2 text-[13px] xl:text-sm font-medium transition-colors whitespace-nowrap after:absolute after:bottom-0.5 after:left-0 after:h-[1.5px] after:bg-[#E87524] after:transition-all after:duration-200 ${
                location.pathname.startsWith('/pass')
                  ? 'text-[#650E1B] after:w-full'
                  : 'text-[#302018] hover:text-[#650E1B] after:w-0 hover:after:w-full'
              }`}
            >
              {t('nav.pass')}
            </Link>
          </nav>

          {/* Desktop Actions: Language Switcher & Registration CTA */}
          <div className="hidden lg:flex items-center gap-2.5 xl:gap-3 shrink-0">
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
              onClick={handlePrimaryCta}
              className={`inline-flex min-h-[42px] items-center gap-2 px-4 py-2 text-sm font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                regStatus === 'open'
                  ? 'bg-[#E87524] text-[#302018] border-[#C95B10] hover:bg-[#f08437] font-semibold'
                  : 'bg-[#650E1B] text-[#FFF8ED] border-[#C9A24D]/60 hover:bg-[#440710]'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  regStatus === 'open' ? 'bg-emerald-700' : 'bg-[#E87524]'
                }`}
                aria-hidden="true"
              />
              {ctaLabel}
            </button>
          </div>

          {/* Mobile Controls */}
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
                  currentLang === 'mr' ? 'bg-[#650E1B] text-[#FFF8ED]' : 'text-[#302018]'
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
                  currentLang === 'en' ? 'bg-[#650E1B] text-[#FFF8ED]' : 'text-[#302018]'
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
            {SECTION_NAV_ITEMS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => scrollToSection(item.hash)}
                className="flex min-h-[48px] w-full items-center justify-between py-2 text-base font-medium text-[#302018] hover:text-[#650E1B] transition-colors text-left cursor-pointer"
              >
                <span>{t(item.key)}</span>
                <span className="text-xs text-[#C9A24D]" aria-hidden="true">
                  ◆
                </span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => scrollToSection('guidelines')}
              className="flex min-h-[48px] w-full items-center justify-between py-2 text-base font-medium text-[#302018] hover:text-[#650E1B] transition-colors text-left cursor-pointer"
            >
              <span>{t('nav.guidelines')}</span>
              <span className="text-xs text-[#C9A24D]" aria-hidden="true">
                ◆
              </span>
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('faqs')}
              className="flex min-h-[48px] w-full items-center justify-between py-2 text-base font-medium text-[#302018] hover:text-[#650E1B] transition-colors text-left cursor-pointer"
            >
              <span>{t('nav.faqs')}</span>
              <span className="text-xs text-[#C9A24D]" aria-hidden="true">
                ◆
              </span>
            </button>
            <Link
              to="/pass"
              onClick={() => setMobileMenuOpen(false)}
              className="flex min-h-[48px] items-center justify-between py-2 text-base font-medium text-[#650E1B] hover:text-[#E87524] transition-colors"
            >
              <span>{t('nav.pass')}</span>
              <span className="text-xs text-[#E87524]" aria-hidden="true">
                ◆
              </span>
            </Link>
          </div>

          <div className="mt-4 pt-3 border-t border-[#C9A24D]/35">
            <button
              type="button"
              onClick={handlePrimaryCta}
              className={`flex w-full min-h-[48px] items-center justify-center gap-2 px-5 py-3 text-base font-medium border transition-colors cursor-pointer ${
                regStatus === 'open'
                  ? 'bg-[#E87524] text-[#302018] border-[#C95B10] font-semibold'
                  : 'bg-[#650E1B] text-[#FFF8ED] border-[#C9A24D]/60'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  regStatus === 'open' ? 'bg-emerald-700' : 'bg-[#E87524]'
                }`}
                aria-hidden="true"
              />
              {ctaLabel}
            </button>
          </div>
        </nav>
      )}
    </header>
  );
};
