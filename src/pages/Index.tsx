import { HeroSection } from "@/components/HeroSection";
import { FeaturesSection } from "@/components/FeaturesSection";
import { StatsSection } from "@/components/StatsSection";
import { Footer } from "@/components/Footer";

const Index = () => (
  <main className="min-h-screen bg-background">
    <HeroSection />
    <FeaturesSection />
    <StatsSection />
    <Footer />
  </main>
);

export default Index;
