import { motion } from "framer-motion";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatCardProps {
    icon: LucideIcon;
    label: string;
    value: string | number;
    trend?: {
        value: number;
        isPositive: boolean;
    };
    variant?: "default" | "success" | "warning" | "danger";
}

const variantStyles = {
    default: "from-cyber-blue/10 to-transparent border-cyber-blue/20",
    success: "from-emerald-500/10 to-transparent border-emerald-500/20",
    warning: "from-amber-500/10 to-transparent border-amber-500/20",
    danger: "from-red-500/10 to-transparent border-red-500/20",
};

const iconStyles = {
    default: "bg-cyber-blue/20 text-cyber-blue",
    success: "bg-emerald-500/20 text-emerald-400",
    warning: "bg-amber-500/20 text-amber-400",
    danger: "bg-red-500/20 text-red-400",
};

export function StatCard({
    icon: Icon,
    label,
    value,
    trend,
    variant = "default"
}: StatCardProps) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -4 }}
            transition={{ duration: 0.3 }}
            className={cn(
                "relative p-6 rounded-2xl border bg-gradient-to-br card-hover overflow-hidden",
                variantStyles[variant]
            )}
        >
            {/* Background Glow */}
            <div className="absolute -top-12 -right-12 w-32 h-32 rounded-full bg-gradient-to-br from-white/5 to-transparent blur-2xl" />

            <div className="relative flex items-start justify-between">
                <div className="space-y-3">
                    <p className="text-sm text-muted-foreground font-medium">{label}</p>
                    <motion.p
                        className="text-3xl font-bold text-foreground"
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.1, type: "spring" }}
                    >
                        {typeof value === "number" ? value.toLocaleString() : value}
                    </motion.p>
                    {trend && (
                        <div className={cn(
                            "flex items-center gap-1 text-sm font-medium",
                            trend.isPositive ? "text-emerald-400" : "text-red-400"
                        )}>
                            <span>{trend.isPositive ? "↑" : "↓"}</span>
                            <span>{Math.abs(trend.value)}%</span>
                            <span className="text-muted-foreground font-normal">vs last week</span>
                        </div>
                    )}
                </div>

                <div className={cn(
                    "w-12 h-12 rounded-xl flex items-center justify-center",
                    iconStyles[variant]
                )}>
                    <Icon className="w-6 h-6" />
                </div>
            </div>
        </motion.div>
    );
}
