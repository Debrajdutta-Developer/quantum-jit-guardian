import TopBar from "@/components/sentinel/TopBar";
import Hero from "@/components/sentinel/Hero";
import Architecture from "@/components/sentinel/Architecture";
import Features from "@/components/sentinel/Features";
import OperationsDeck from "@/components/sentinel/OperationsDeck";
import IntelDeck from "@/components/sentinel/IntelDeck";
import Console from "@/components/sentinel/Console";
import Ledger from "@/components/sentinel/Ledger";
import Stack from "@/components/sentinel/Stack";
import CallToAction from "@/components/sentinel/CallToAction";
import Footer from "@/components/sentinel/Footer";
import { SentinelProvider } from "@/components/sentinel/SentinelState";
import MissionControlHUD from "@/components/sentinel/MissionControlHUD";
import HackerBackdrop from "@/components/sentinel/HackerBackdrop";

const Index = () => {
  return (
    <SentinelProvider>
      <div className="relative min-h-screen bg-background text-foreground">
        <HackerBackdrop />
        <div className="relative z-10">
        <TopBar />
        <MissionControlHUD />
        <main>
          <Hero />
          <Architecture />
          <Features />
          <OperationsDeck />
          <IntelDeck />
          <Console />
          <Ledger />
          <Stack />
          <CallToAction />
        </main>
        <Footer />
        </div>
      </div>
    </SentinelProvider>
  );
};

export default Index;
