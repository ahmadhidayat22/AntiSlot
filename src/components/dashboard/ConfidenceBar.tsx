import { cn } from "@/lib/utils";

interface ConfidenceBarProps {
    value: number;
    showLabel?: boolean;
    size?: "sm" | "md";
}

export function ConfidenceBar({
    value,
    showLabel = true,
    size = "md"
}: ConfidenceBarProps) {
    const getColorClass = () => {
        if (value >= 90) return "progress-high";
        if (value >= 70) return "progress-medium";
        return "progress-low";
    };

    return (
        <div className="flex items-center gap-2">
            <div className={cn(
                "flex-1 bg-dark-gray rounded-full overflow-hidden",
                size === "sm" ? "h-1.5" : "h-2"
            )}>
                <div
                    className={cn(
                        "h-full rounded-full transition-all duration-500 ease-out",
                        getColorClass()
                    )}
                    style={{ width: `${Math.min(value, 100)}%` }}
                />
            </div>
            {showLabel && (
                <span className={cn(
                    "font-semibold tabular-nums",
                    size === "sm" ? "text-xs w-10" : "text-sm w-12",
                    value >= 90 ? "text-emerald-400" : value >= 70 ? "text-amber-400" : "text-red-400"
                )}>
                    {value}%
                </span>
            )}
        </div>
    );
}
