import { motion } from "framer-motion";
import { Activity, Brain, Globe, Trash2 } from "lucide-react";

const features = [
  {
    icon: Activity,
    title: "Real-time Monitoring",
    desc: "Live scanning of every incoming comment across your channels. Threats detected in milliseconds.",
    span: "lg:col-span-2",
  },
  {
    icon: Brain,
    title: "AI Pattern Recognition",
    desc: "Powered by a fine-tuned .h5 deep learning model trained on millions of spam patterns.",
    span: "lg:col-span-1",
  },
  {
    icon: Globe,
    title: "Multi-platform Support",
    desc: "Seamless integration with YouTube and Instagram APIs. More platforms coming soon.",
    span: "lg:col-span-1",
  },
  {
    icon: Trash2,
    title: "Auto-delete Functionality",
    desc: "Flagged spam is automatically removed — no manual moderation needed. Stay clean 24/7.",
    span: "lg:col-span-2",
  },
];

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12 } },
};

const cardVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

export const FeaturesSection = () => (
  <section className="px-4 py-24">
    <div className="max-w-6xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
        className="text-center mb-16"
      >
        <h2 className="text-3xl sm:text-4xl font-bold mb-4">
          Built for <span className="text-primary text-glow">Creators</span>
        </h2>
        <p className="text-muted-foreground max-w-md mx-auto">
          Everything you need to keep your comment sections clean and brand-safe.
        </p>
      </motion.div>

      <motion.div
        variants={containerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
        className="grid grid-cols-1 lg:grid-cols-3 gap-4"
      >
        {features.map((f) => (
          <motion.div
            key={f.title}
            variants={cardVariants}
            className={`group rounded-2xl border border-border bg-card/50 p-6 hover:border-primary/40 hover:glow-cyan-sm transition-all duration-300 ${f.span}`}
          >
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
              <f.icon className="w-5 h-5 text-primary" />
            </div>
            <h3 className="text-lg font-semibold mb-2">{f.title}</h3>
            <p className="text-sm text-muted-foreground">{f.desc}</p>
          </motion.div>
        ))}
      </motion.div>
    </div>
  </section>
);
