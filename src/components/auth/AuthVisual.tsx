import { motion } from "framer-motion";
import { Shield } from "lucide-react";

export function AuthVisual() {
    return (
        <div className="absolute inset-0 bg-gradient-to-br from-dark-gray-dark via-background to-dark-gray overflow-hidden">
            {/* Background Grid */}
            <div
                className="absolute inset-0 opacity-20"
                style={{
                    backgroundImage: `
            linear-gradient(to right, rgba(0, 212, 255, 0.1) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(0, 212, 255, 0.1) 1px, transparent 1px)
          `,
                    backgroundSize: "40px 40px",
                }}
            />

            {/* Animated Particles */}
            {[...Array(20)].map((_, i) => (
                <motion.div
                    key={i}
                    className="absolute w-1 h-1 bg-cyber-blue rounded-full"
                    initial={{
                        x: Math.random() * 100 + "%",
                        y: "100%",
                        opacity: 0,
                    }}
                    animate={{
                        y: "-100%",
                        opacity: [0, 1, 1, 0],
                    }}
                    transition={{
                        duration: 8 + Math.random() * 4,
                        repeat: Infinity,
                        delay: Math.random() * 5,
                        ease: "linear",
                    }}
                />
            ))}

            {/* Central Shield */}
            <div className="absolute inset-0 flex items-center justify-center">
                <div className="relative">
                    {/* Glow Rings */}
                    <motion.div
                        className="absolute inset-0 rounded-full"
                        animate={{
                            boxShadow: [
                                "0 0 50px 20px rgba(0, 212, 255, 0.1)",
                                "0 0 100px 40px rgba(0, 212, 255, 0.2)",
                                "0 0 50px 20px rgba(0, 212, 255, 0.1)",
                            ],
                        }}
                        transition={{ duration: 3, repeat: Infinity }}
                    />

                    <motion.div
                        className="relative w-48 h-48 flex items-center justify-center"
                        initial={{ scale: 0, rotate: -180 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{
                            type: "spring",
                            stiffness: 200,
                            damping: 20,
                            delay: 0.2,
                        }}
                    >
                        {/* Outer Ring */}
                        <motion.div
                            className="absolute inset-0 rounded-full border-2 border-cyber-blue/30"
                            animate={{ rotate: 360 }}
                            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                        />

                        {/* Middle Ring */}
                        <motion.div
                            className="absolute inset-4 rounded-full border border-cyber-blue/20"
                            animate={{ rotate: -360 }}
                            transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
                        />

                        {/* Inner Ring */}
                        <motion.div
                            className="absolute inset-8 rounded-full border border-dashed border-cyber-blue/40"
                            animate={{ rotate: 360 }}
                            transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                        />

                        {/* Shield Icon */}
                        <motion.div
                            className="w-20 h-20 rounded-2xl bg-gradient-to-br from-cyber-blue to-cyber-blue-dark flex items-center justify-center"
                            animate={{
                                y: [0, -8, 0],
                                boxShadow: [
                                    "0 0 30px rgba(0, 212, 255, 0.3)",
                                    "0 0 60px rgba(0, 212, 255, 0.5)",
                                    "0 0 30px rgba(0, 212, 255, 0.3)",
                                ],
                            }}
                            transition={{ duration: 3, repeat: Infinity }}
                        >
                            <Shield className="w-10 h-10 text-black" />
                        </motion.div>
                    </motion.div>
                </div>
            </div>

            {/* Data Flow Lines */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none">
                <defs>
                    <linearGradient id="lineGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="transparent" />
                        <stop offset="50%" stopColor="rgba(0, 212, 255, 0.5)" />
                        <stop offset="100%" stopColor="transparent" />
                    </linearGradient>
                </defs>

                {[...Array(5)].map((_, i) => (
                    <motion.line
                        key={i}
                        x1="0"
                        y1={100 + i * 80}
                        x2="100%"
                        y2={100 + i * 80}
                        stroke="url(#lineGradient)"
                        strokeWidth="1"
                        initial={{ pathLength: 0, opacity: 0 }}
                        animate={{
                            pathLength: [0, 1, 0],
                            opacity: [0, 1, 0],
                        }}
                        transition={{
                            duration: 4,
                            repeat: Infinity,
                            delay: i * 0.5,
                            ease: "easeInOut",
                        }}
                    />
                ))}
            </svg>

            {/* Corner Accents */}
            <div className="absolute top-8 left-8 w-16 h-16 border-l-2 border-t-2 border-cyber-blue/30 rounded-tl-lg" />
            <div className="absolute bottom-8 right-8 w-16 h-16 border-r-2 border-b-2 border-cyber-blue/30 rounded-br-lg" />

            {/* Branding */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="absolute bottom-8 left-8"
            >
                <h2 className="text-2xl font-bold text-foreground">AntiSlot</h2>
                <p className="text-sm text-muted-foreground">AI-Powered Comment Moderation</p>
            </motion.div>
        </div>
    );
}
