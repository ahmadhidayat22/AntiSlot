import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
    ScanSearch,
    Trash2,
    Target,
    Bot
} from "lucide-react";
import { DashboardLayout, StatCard, CommentRow, Detection } from "@/components/dashboard";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { statsApi, detectionsApi } from "@/lib/api";

interface ApiDetection {
    id: number;
    authorName: string;
    authorAvatar: string;
    commentText: string;
    keywords: string[];
    confidence: number;
    status: string;
    platform: string;
    createdAt: string;
}

interface Stats {
    totalScanned: { value: number; trend: number };
    totalDeleted: { value: number; trend: number };
    accuracyRate: { value: number; trend: number };
    activeBots: { value: number };
}

function formatTimeAgo(dateString: string): string {
    const now = new Date();
    const date = new Date(dateString);
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (seconds < 60) return `${seconds} sec ago`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;
    return `${Math.floor(seconds / 86400)} days ago`;
}

export default function Dashboard() {
    const [stats, setStats] = useState<Stats | null>(null);
    const [detections, setDetections] = useState<Detection[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchData = useCallback(async () => {
        try {
            const [statsRes, detectionsRes] = await Promise.all([
                statsApi.getStats(),
                detectionsApi.getAll(1, 10, 'pending')
            ]);

            setStats(statsRes.data);

            // Transform API detections to component format
            const transformed: Detection[] = (detectionsRes.data.detections || []).map((d: ApiDetection) => ({
                id: String(d.id),
                user: { name: d.authorName, avatar: d.authorAvatar || "" },
                comment: d.commentText,
                keywords: d.keywords || [],
                confidence: d.confidence,
                platform: d.platform,
                timestamp: formatTimeAgo(d.createdAt),
            }));
            setDetections(transformed);
        } catch (error: any) {
            toast.error("Failed to load dashboard", { description: error.message });
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleKeep = async (id: string) => {
        try {
            await detectionsApi.update(parseInt(id), 'kept');
            toast.success("Comment kept");
            fetchData();
        } catch (error: any) {
            toast.error("Failed to keep comment", { description: error.message });
        }
    };

    const handleDelete = async (id: string) => {
        try {
            await detectionsApi.update(parseInt(id), 'deleted');
            toast.success("Comment deleted");
            fetchData();
        } catch (error: any) {
            toast.error("Failed to delete comment", { description: error.message });
        }
    };

    const handleBan = async (id: string) => {
        try {
            await detectionsApi.update(parseInt(id), 'banned');
            toast.success("User banned");
            fetchData();
        } catch (error: any) {
            toast.error("Failed to ban user", { description: error.message });
        }
    };

    const statCards = stats ? [
        {
            icon: ScanSearch,
            label: "Total Scanned",
            value: stats.totalScanned.value,
            trend: { value: Math.abs(stats.totalScanned.trend), isPositive: stats.totalScanned.trend >= 0 },
            variant: "default" as const,
        },
        {
            icon: Trash2,
            label: "Total Deleted",
            value: stats.totalDeleted.value,
            trend: { value: Math.abs(stats.totalDeleted.trend), isPositive: stats.totalDeleted.trend >= 0 },
            variant: "danger" as const,
        },
        {
            icon: Target,
            label: "Accuracy Rate",
            value: `${stats.accuracyRate.value}%`,
            trend: { value: Math.abs(stats.accuracyRate.trend), isPositive: stats.accuracyRate.trend >= 0 },
            variant: "success" as const,
        },
        {
            icon: Bot,
            label: "Active Bots",
            value: stats.activeBots.value,
            variant: "warning" as const,
        },
    ] : [];

    return (
        <DashboardLayout>
            {/* Stats Row */}
            <section className="mb-8">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {loading ? (
                        [...Array(4)].map((_, i) => (
                            <div key={i} className="h-32 bg-dark-gray/50 rounded-xl animate-pulse" />
                        ))
                    ) : (
                        statCards.map((stat, index) => (
                            <motion.div
                                key={stat.label}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.1 }}
                            >
                                <StatCard {...stat} />
                            </motion.div>
                        ))
                    )}
                </div>
            </section>

            {/* Recent Detections */}
            <section>
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h2 className="text-xl font-semibold text-foreground">
                            Recent Detections
                        </h2>
                        <p className="text-sm text-muted-foreground mt-1">
                            Review spam comments flagged by the AI
                        </p>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span className="w-2 h-2 bg-cyber-blue rounded-full animate-pulse" />
                        Live updating
                    </div>
                </div>

                <ScrollArea className="h-[calc(100vh-380px)]">
                    {loading ? (
                        <div className="space-y-3">
                            {[...Array(5)].map((_, i) => (
                                <div key={i} className="h-24 bg-dark-gray/50 rounded-xl animate-pulse" />
                            ))}
                        </div>
                    ) : detections.length === 0 ? (
                        <div className="text-center py-12 text-muted-foreground">
                            <Bot className="w-12 h-12 mx-auto mb-4 opacity-50" />
                            <p>No pending detections</p>
                            <p className="text-sm">New spam comments will appear here</p>
                        </div>
                    ) : (
                        <motion.div
                            className="space-y-3 pr-4"
                            initial="hidden"
                            animate="visible"
                            variants={{
                                visible: {
                                    transition: {
                                        staggerChildren: 0.05,
                                    },
                                },
                            }}
                        >
                            {detections.map((detection) => (
                                <CommentRow
                                    key={detection.id}
                                    detection={detection}
                                    onKeep={handleKeep}
                                    onDelete={handleDelete}
                                    onBan={handleBan}
                                />
                            ))}
                        </motion.div>
                    )}
                </ScrollArea>
            </section>
        </DashboardLayout>
    );
}
