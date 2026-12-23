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

export const HomePage: React.FC = () => {
  const [modalOpen, setModalOpen] = useState(false);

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
        <LegacySection />
        <CountdownSection />
        <AnnouncementsSection />
        <AboutSection />
        <RouteSection />
        <EventInfoSection />
        <PosterSection />
        <RegistrationPreviewSection onOpenRegistrationNotice={() => setModalOpen(true)} />
        <GallerySection />
        <OrganizersSection />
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
