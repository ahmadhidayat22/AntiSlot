import { motion, useMotionValue, useTransform, animate } from "framer-motion";
import { useEffect, useRef, useState } from "react";

const Counter = ({ target, suffix }: { target: number; suffix: string }) => {
  const [value, setValue] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (!started) return;
    const controls = animate(0, target, {
      duration: 2,
      ease: "easeOut",
      onUpdate: (v) => setValue(Math.floor(v)),
    });
    return controls.stop;
  }, [started, target]);

  return (
    <motion.div
      onViewportEnter={() => setStarted(true)}
      viewport={{ once: true }}
      className="text-center"
    >
      <span ref={ref} className="text-5xl sm:text-6xl font-black text-primary text-glow">
        {value.toLocaleString()}{suffix}
      </span>
    </motion.div>
  );
};

const stats = [
  { label: "Total Comments Scanned", target: 12000000, suffix: "+" },
  { label: "Spam Blocked", target: 2400000, suffix: "+" },
];

export const StatsSection = () => (
  <section className="px-4 py-24">
    <div className="max-w-4xl mx-auto grid sm:grid-cols-2 gap-16">
      {stats.map((s) => (
        <div key={s.label} className="text-center space-y-3">
          <Counter target={s.target} suffix={s.suffix} />
          <p className="text-muted-foreground font-medium">{s.label}</p>
        </div>
      ))}
    </div>
  </section>
);
