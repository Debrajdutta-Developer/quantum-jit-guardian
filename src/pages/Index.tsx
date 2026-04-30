import TopBar from "@/components/sentinel/TopBar";
import Hero from "@/components/sentinel/Hero";
import Architecture from "@/components/sentinel/Architecture";
import Features from "@/components/sentinel/Features";
import OperationsDeck from "@/components/sentinel/OperationsDeck";
import Console from "@/components/sentinel/Console";
import Ledger from "@/components/sentinel/Ledger";
import Stack from "@/components/sentinel/Stack";
import CallToAction from "@/components/sentinel/CallToAction";
import Footer from "@/components/sentinel/Footer";

const Index = () => {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <TopBar />
      <main>
        <Hero />
        <Architecture />
        <Features />
        <OperationsDeck />
        <Console />
        <Ledger />
        <Stack />
        <CallToAction />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
