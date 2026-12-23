import React, { useEffect, useState } from 'react';
import { OpeningDoorway } from '../components/OpeningDoorway';
import { Navbar } from '../components/Navbar';
import { HeroSection } from '../components/HeroSection';
import { LegacySection } from '../components/LegacySection';
import { CountdownSection } from '../components/CountdownSection';
import { AnnouncementsSection } from '../components/AnnouncementsSection';
import { AboutSection } from '../components/AboutSection';
import { RouteSection } from '../components/RouteSection';
import { EventInfoSection } from '../components/EventInfoSection';
import { PosterSection } from '../components/PosterSection';
import { RegistrationPreviewSection } from '../components/RegistrationPreviewSection';
import { GallerySection } from '../components/GallerySection';
import { OrganizersSection } from '../components/OrganizersSection';
import { ContactSevaSection } from '../components/ContactSevaSection';
import { GuidelinesSection } from '../components/GuidelinesSection';
import { FaqsSection } from '../components/FaqsSection';
import { Footer } from '../components/Footer';
import { MobileStickyCta } from '../components/MobileStickyCta';
import { RegistrationModal } from '../components/RegistrationModal';
import { usePublicEvent } from '../context/EventContext';
import { resolveEventAssets } from '../config/assets';

export const HomePage: React.FC = () => {
  const [modalOpen, setModalOpen] = useState(false);
  const { bundle } = usePublicEvent();

  // Keep dynamic social sharing meta image synced with configured Admin asset
  useEffect(() => {
    const shareImg = resolveEventAssets(bundle.settings).socialShareImage;
    if (!shareImg || typeof document === 'undefined') return;
    const ogImg = document.querySelector('meta[property="og:image"]');
    const twImg = document.querySelector('meta[name="twitter:image"]');
    if (ogImg) ogImg.setAttribute('content', shareImg);
    if (twImg) twImg.setAttribute('content', shareImg);
  }, [bundle.settings]);

  return (
    <div className="min-h-screen bg-[#FFF5DF] text-[#160B07]">
      <OpeningDoorway />
      <Navbar
        onOpenModal={() => setModalOpen(true)}
        onOpenRegisterNotice={() => setModalOpen(true)}
      />
      <main id="main-content">
        <HeroSection
          onOpenModal={() => setModalOpen(true)}
          onOpenRegisterNotice={() => setModalOpen(true)}
        />
        <CountdownSection />
        <LegacySection />
        <AnnouncementsSection />
        <AboutSection />
        <RouteSection />
        <EventInfoSection />
        <PosterSection />
        <GallerySection />
        <OrganizersSection />
        <RegistrationPreviewSection onOpenRegistrationNotice={() => setModalOpen(true)} />
        <ContactSevaSection />
        <GuidelinesSection />
        <FaqsSection />
      </main>
      <Footer />
      <MobileStickyCta />
      <RegistrationModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
};
