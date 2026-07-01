import { motion } from "framer-motion";
import { Check, Trash2, Ban, Youtube, Instagram } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ConfidenceBar } from "./ConfidenceBar";
import { cn } from "@/lib/utils";

export interface Detection {
    id: string;
    user: {
        name: string;
        avatar?: string;
    };
    comment: string;
    keywords: string[];
    confidence: number;
    platform: "youtube" | "instagram";
    timestamp: string;
}

interface CommentRowProps {
    detection: Detection;
    onKeep?: (id: string) => void;
    onDelete?: (id: string) => void;
    onBan?: (id: string) => void;
}

const platformIcons = {
    youtube: Youtube,
    instagram: Instagram,
};

const platformColors = {
    youtube: "text-red-500",
    instagram: "text-pink-500",
};

function escapeRegExp(string: string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function highlightKeywords(text: string, keywords: string[]): React.ReactNode {
    if (!text) return "";
    if (!keywords || !Array.isArray(keywords) || keywords.length === 0) return text;

    const safeKeywords = keywords
        .filter((k): k is string => typeof k === "string" && k.trim() !== "")
        .map(escapeRegExp);

    if (safeKeywords.length === 0) return text;

    try {
        const pattern = new RegExp(`(${safeKeywords.join("|")})`, "gi");
        const parts = text.split(pattern);

        return parts.map((part, i) =>
            keywords.some(k => typeof k === "string" && k.toLowerCase() === part.toLowerCase()) ? (
                <span key={i} className="keyword-highlight">{part}</span>
            ) : (
                part
            )
        );
    } catch (e) {
        console.error("Error highlighting keywords:", e);
        return text;
    }
}

export function CommentRow({ detection, onKeep, onDelete, onBan }: CommentRowProps) {
    const PlatformIcon = platformIcons[detection.platform];

    return (
        <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            whileHover={{ backgroundColor: "rgba(255, 255, 255, 0.02)" }}
            className="flex items-center gap-4 p-4 rounded-xl border border-dark-gray hover:border-dark-gray-light transition-all group"
        >
            {/* User Avatar */}
            <Avatar className="w-10 h-10 ring-2 ring-dark-gray group-hover:ring-cyber-blue/30 transition-all">
                <AvatarImage src={detection.user.avatar} alt={detection.user.name} />
                <AvatarFallback className="bg-dark-gray text-muted-foreground text-sm font-semibold">
                    {detection.user.name.slice(0, 2).toUpperCase()}
                </AvatarFallback>
            </Avatar>

            {/* Comment Content */}
            <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-foreground">
                        {detection.user.name}
                    </span>
                    <Tooltip>
                        <TooltipTrigger>
                            <PlatformIcon className={cn("w-4 h-4", platformColors[detection.platform])} />
                        </TooltipTrigger>
                        <TooltipContent>
                            {detection.platform === "youtube" ? "YouTube" : "Instagram"}
                        </TooltipContent>
                    </Tooltip>
                    <span className="text-xs text-muted-foreground">
                        {detection.timestamp}
                    </span>
                </div>
                <p className="text-sm text-muted-foreground line-clamp-2">
                    {highlightKeywords(detection.comment, detection.keywords)}
                </p>
            </div>

            {/* Confidence Score */}
            <div className="w-32 shrink-0">
                <ConfidenceBar value={detection.confidence} size="sm" />
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 hover:bg-emerald-500/10 hover:text-emerald-400"
                            onClick={() => onKeep?.(detection.id)}
                        >
                            <Check className="w-4 h-4" />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>Keep</TooltipContent>
                </Tooltip>

                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 hover:bg-red-500/10 hover:text-red-400"
                            onClick={() => onDelete?.(detection.id)}
                        >
                            <Trash2 className="w-4 h-4" />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>Delete</TooltipContent>
                </Tooltip>

                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 hover:bg-amber-500/10 hover:text-amber-400"
                            onClick={() => onBan?.(detection.id)}
                        >
                            <Ban className="w-4 h-4" />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>Ban User</TooltipContent>
                </Tooltip>
            </div>
        </motion.div>
    );
}
