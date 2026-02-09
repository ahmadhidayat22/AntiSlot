import { motion } from "framer-motion";
import { Shield, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CommentMockup } from "./CommentMockup";

export const HeroSection = () => (
  <section className="relative min-h-screen flex items-center justify-center px-4 py-20 overflow-hidden">
    {/* Background glow */}
    <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-primary/5 blur-[120px] pointer-events-none" />

    <div className="max-w-7xl mx-auto w-full grid lg:grid-cols-2 gap-12 items-center">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
      >
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-primary/30 bg-primary/5 text-primary text-sm mb-6">
          <Shield className="w-4 h-4" />
          AI-Powered Comment Protection
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black leading-tight tracking-tight mb-6">
          Purge Gambling Spam with{" "}
          <span className="text-primary text-glow">AI Precision</span>
        </h1>

        <p className="text-lg text-muted-foreground max-w-lg mb-8">
          Protect your creator reputation and brand safety. CommentGuard AI detects
          and removes online gambling spam from YouTube & Instagram in real time.
        </p>

        <div className="flex flex-wrap gap-4">
          <Button size="lg" className="glow-cyan text-base font-semibold px-8">
            Get Started for Free
          </Button>
          <Button size="lg" variant="outline" className="text-base font-semibold px-8 border-primary/30 hover:bg-primary/10">
            <Play className="w-4 h-4 mr-2" /> Watch Demo
          </Button>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.7, delay: 0.2 }}
        className="hidden lg:block"
      >
        <CommentMockup />
      </motion.div>
    </div>
  </section>
);
