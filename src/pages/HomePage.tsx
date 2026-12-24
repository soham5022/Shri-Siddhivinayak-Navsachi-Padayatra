import React, { useState } from 'react';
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
import { SeoHead } from '../components/SeoHead';
import { isSectionVisible } from '../config/assets';
import { usePublicEvent } from '../context/EventContext';

export const HomePage: React.FC = () => {
  const [modalOpen, setModalOpen] = useState(false);
  const { bundle } = usePublicEvent();
  const { settings } = bundle;

  return (
    <div className="min-h-screen bg-[#FFF5DF] text-[#160B07]">
      <SeoHead canonicalPath="/" includeEventStructuredData />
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
        {isSectionVisible(settings, 'legacy') && <LegacySection />}
        {isSectionVisible(settings, 'countdown') && <CountdownSection />}
        {isSectionVisible(settings, 'announcements') && <AnnouncementsSection />}
        {isSectionVisible(settings, 'about') && <AboutSection />}
        {isSectionVisible(settings, 'route') && <RouteSection />}
        {isSectionVisible(settings, 'eventInfo') && <EventInfoSection />}
        {isSectionVisible(settings, 'poster') && <PosterSection />}
        {isSectionVisible(settings, 'registrationPreview') && (
          <RegistrationPreviewSection onOpenRegistrationNotice={() => setModalOpen(true)} />
        )}
        {isSectionVisible(settings, 'gallery') && <GallerySection />}
        {isSectionVisible(settings, 'organizers') && <OrganizersSection />}
        {isSectionVisible(settings, 'contact') && <ContactSevaSection />}
        {isSectionVisible(settings, 'guidelines') && <GuidelinesSection />}
        {isSectionVisible(settings, 'faqs') && <FaqsSection />}
      </main>
      <Footer />
      <MobileStickyCta />
      <RegistrationModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
};
