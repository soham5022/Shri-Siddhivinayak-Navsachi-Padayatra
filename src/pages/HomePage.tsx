import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navbar } from '../components/Navbar';
import { HeroSection } from '../components/HeroSection';
import { CountdownSection } from '../components/CountdownSection';
import { AnnouncementsSection } from '../components/AnnouncementsSection';
import { AboutSection } from '../components/AboutSection';
import { RouteSection } from '../components/RouteSection';
import { EventInfoSection } from '../components/EventInfoSection';
import { RegistrationPreviewSection } from '../components/RegistrationPreviewSection';
import { GuidelinesSection } from '../components/GuidelinesSection';
import { FaqsSection } from '../components/FaqsSection';
import { OrganizersSection } from '../components/OrganizersSection';
import { GallerySection } from '../components/GallerySection';
import { Footer } from '../components/Footer';
import { RegistrationModal } from '../components/RegistrationModal';

export const HomePage: React.FC = () => {
  const { t } = useTranslation();
  const [registrationModalOpen, setRegistrationModalOpen] = useState(false);

  const openRegistrationNotice = () => {
    setRegistrationModalOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF8ED] text-[#302018]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-[#650E1B] focus:text-[#FFF8ED] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:border focus:border-[#C9A24D]"
      >
        {t('nav.home')}
      </a>

      <Navbar onOpenRegistrationNotice={openRegistrationNotice} />

      <main id="main-content" className="flex-1">
        <HeroSection onOpenRegistrationNotice={openRegistrationNotice} />
        <CountdownSection />
        <AnnouncementsSection />
        <AboutSection />
        <RouteSection />
        <EventInfoSection />
        <RegistrationPreviewSection onOpenRegistrationNotice={openRegistrationNotice} />
        <GuidelinesSection />
        <FaqsSection />
        <OrganizersSection />
        <GallerySection />
      </main>

      <Footer />

      <RegistrationModal
        isOpen={registrationModalOpen}
        onClose={() => setRegistrationModalOpen(false)}
      />
    </div>
  );
};
