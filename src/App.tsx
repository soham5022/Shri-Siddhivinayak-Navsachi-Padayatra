import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MotionConfig } from 'framer-motion';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { AboutSection } from './components/AboutSection';
import { RouteSection } from './components/RouteSection';
import { EventInfoSection } from './components/EventInfoSection';
import { RegistrationPreviewSection } from './components/RegistrationPreviewSection';
import { OrganizersSection } from './components/OrganizersSection';
import { GallerySection } from './components/GallerySection';
import { Footer } from './components/Footer';
import { RegistrationModal } from './components/RegistrationModal';
import { eventConfig } from './config/eventConfig';

export function App() {
  const { t } = useTranslation();
  const [registrationModalOpen, setRegistrationModalOpen] = useState(false);

  const openRegistrationNotice = () => {
    setRegistrationModalOpen(true);
  };

  return (
    <MotionConfig reducedMotion="user">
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
          <AboutSection />
          <RouteSection />
          <EventInfoSection />
          <RegistrationPreviewSection onOpenRegistrationNotice={openRegistrationNotice} />
          <OrganizersSection />
          <GallerySection items={eventConfig.gallery} />
        </main>

        <Footer />

        <RegistrationModal
          isOpen={registrationModalOpen}
          onClose={() => setRegistrationModalOpen(false)}
        />
      </div>
    </MotionConfig>
  );
}

export default App;
