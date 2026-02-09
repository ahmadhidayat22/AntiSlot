import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, BarChart3, PieChart, Activity, Calendar } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { statsApi } from "@/lib/api";

interface Stats {
    totalScanned: { value: number; trend: number };
    totalDeleted: { value: number; trend: number };
    accuracyRate: { value: number; trend: number };
    activeBots: { value: number };
}

interface TimelineData {
    date: string;
    count: number;
}

export default function Analytics() {
    const [stats, setStats] = useState<Stats | null>(null);
    const [timeline, setTimeline] = useState<TimelineData[]>([]);
    const [loading, setLoading] = useState(true);
    const [timeRange, setTimeRange] = useState("7");

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                const [statsRes, timelineRes] = await Promise.all([
                    statsApi.getStats(),
                    statsApi.getTimeline(parseInt(timeRange))
                ]);
                setStats(statsRes.data);
                setTimeline(timelineRes.data || []);
            } catch (error: any) {
                toast.error("Failed to fetch analytics", { description: error.message });
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [timeRange]);

    const formatNumber = (num: number) => {
        if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
        if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
        return num.toString();
    };

    const maxCount = Math.max(...timeline.map(t => t.count), 1);

    return (
        <DashboardLayout>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-foreground">Analytics</h1>
                        <p className="text-muted-foreground mt-1">Performance metrics and insights</p>
                    </div>
                    <Select value={timeRange} onValueChange={setTimeRange}>
                        <SelectTrigger className="w-40 bg-dark-gray border-dark-gray-light">
                            <Calendar className="w-4 h-4 mr-2" />
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="7">Last 7 days</SelectItem>
                            <SelectItem value="14">Last 14 days</SelectItem>
                            <SelectItem value="30">Last 30 days</SelectItem>
                            <SelectItem value="90">Last 90 days</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {loading ? (
                        [...Array(4)].map((_, i) => (
                            <Card key={i} className="bg-dark-gray/50 border-dark-gray-light animate-pulse">
                                <CardContent className="p-6">
                                    <div className="h-20 bg-dark-gray rounded" />
                                </CardContent>
                            </Card>
                        ))
                    ) : stats && (
                        <>
                            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                                <Card className="bg-dark-gray/50 border-dark-gray-light hover:border-cyber-blue/30 transition-colors">
                                    <CardHeader className="pb-2">
                                        <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                                            <BarChart3 className="w-4 h-4 text-cyber-blue" />
                                            Total Scanned
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="flex items-end justify-between">
                                            <span className="text-3xl font-bold">{formatNumber(stats.totalScanned.value)}</span>
                                            <div className={`flex items-center gap-1 text-sm ${stats.totalScanned.trend >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                                {stats.totalScanned.trend >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                                                {Math.abs(stats.totalScanned.trend)}%
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            </motion.div>

                            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                                <Card className="bg-dark-gray/50 border-dark-gray-light hover:border-red-500/30 transition-colors">
                                    <CardHeader className="pb-2">
                                        <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                                            <PieChart className="w-4 h-4 text-red-400" />
                                            Total Deleted
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="flex items-end justify-between">
                                            <span className="text-3xl font-bold">{formatNumber(stats.totalDeleted.value)}</span>
                                            <div className={`flex items-center gap-1 text-sm ${stats.totalDeleted.trend >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                                {stats.totalDeleted.trend >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                                                {Math.abs(stats.totalDeleted.trend)}%
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            </motion.div>

                            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                                <Card className="bg-dark-gray/50 border-dark-gray-light hover:border-emerald-500/30 transition-colors">
                                    <CardHeader className="pb-2">
                                        <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                                            <Activity className="w-4 h-4 text-emerald-400" />
                                            Accuracy Rate
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="flex items-end justify-between">
                                            <span className="text-3xl font-bold">{stats.accuracyRate.value}%</span>
                                            <div className={`flex items-center gap-1 text-sm ${stats.accuracyRate.trend >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                                {stats.accuracyRate.trend >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                                                {Math.abs(stats.accuracyRate.trend)}%
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            </motion.div>

                            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
                                <Card className="bg-dark-gray/50 border-dark-gray-light hover:border-amber-500/30 transition-colors">
                                    <CardHeader className="pb-2">
                                        <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                                            <BarChart3 className="w-4 h-4 text-amber-400" />
                                            Active Bots
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="flex items-end justify-between">
                                            <span className="text-3xl font-bold">{stats.activeBots.value}</span>
                                            <span className="text-sm text-muted-foreground">connected</span>
                                        </div>
                                    </CardContent>
                                </Card>
                            </motion.div>
                        </>
                    )}
                </div>

                {/* Timeline Chart */}
                <Card className="bg-dark-gray/50 border-dark-gray-light">
                    <CardHeader>
                        <CardTitle className="text-lg font-semibold flex items-center gap-2">
                            <Activity className="w-5 h-5 text-cyber-blue" />
                            Detection Activity
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {loading ? (
                            <div className="h-64 bg-dark-gray rounded animate-pulse" />
                        ) : timeline.length === 0 ? (
                            <div className="h-64 flex items-center justify-center text-muted-foreground">
                                No data available for this period
                            </div>
                        ) : (
                            <div className="h-64 flex items-end gap-2">
                                {timeline.map((item, index) => (
                                    <motion.div
                                        key={item.date}
                                        initial={{ height: 0 }}
                                        animate={{ height: `${(item.count / maxCount) * 100}%` }}
                                        transition={{ delay: index * 0.05, duration: 0.5 }}
                                        className="flex-1 bg-gradient-to-t from-cyber-blue to-cyber-blue-light rounded-t-md min-h-[4px] relative group cursor-pointer hover:opacity-80"
                                    >
                                        <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-dark-gray px-2 py-1 rounded text-xs opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                                            {item.count} detections
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        )}
                        {timeline.length > 0 && (
                            <div className="flex justify-between mt-2 text-xs text-muted-foreground">
                                {timeline.slice(0, 7).map((item, i) => (
                                    <span key={i}>{new Date(item.date).toLocaleDateString('en', { weekday: 'short' })}</span>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Detection Breakdown */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <Card className="bg-dark-gray/50 border-dark-gray-light">
                        <CardHeader>
                            <CardTitle className="text-lg font-semibold">Detection by Status</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                {[
                                    { label: 'Pending', value: 35, color: 'bg-amber-400' },
                                    { label: 'Deleted', value: 45, color: 'bg-red-400' },
                                    { label: 'Kept', value: 15, color: 'bg-emerald-400' },
                                    { label: 'Banned', value: 5, color: 'bg-purple-400' },
                                ].map((item) => (
                                    <div key={item.label} className="space-y-1">
                                        <div className="flex justify-between text-sm">
                                            <span className="text-muted-foreground">{item.label}</span>
                                            <span className="font-medium">{item.value}%</span>
                                        </div>
                                        <div className="h-2 bg-dark-gray-light rounded-full overflow-hidden">
                                            <motion.div
                                                initial={{ width: 0 }}
                                                animate={{ width: `${item.value}%` }}
                                                transition={{ duration: 0.5, delay: 0.2 }}
                                                className={`h-full rounded-full ${item.color}`}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="bg-dark-gray/50 border-dark-gray-light">
                        <CardHeader>
                            <CardTitle className="text-lg font-semibold">Top Detected Keywords</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-3">
                                {[
                                    { keyword: 'slot', count: 234 },
                                    { keyword: 'casino', count: 189 },
                                    { keyword: 'jackpot', count: 156 },
                                    { keyword: 'free spins', count: 134 },
                                    { keyword: 'betting', count: 98 },
                                ].map((item, index) => (
                                    <motion.div
                                        key={item.keyword}
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: index * 0.1 }}
                                        className="flex items-center justify-between py-2 border-b border-dark-gray-light/50 last:border-0"
                                    >
                                        <div className="flex items-center gap-3">
                                            <span className="w-6 h-6 rounded-full bg-cyber-blue/20 text-cyber-blue text-xs flex items-center justify-center font-medium">
                                                {index + 1}
                                            </span>
                                            <span className="keyword-highlight px-2 py-0.5 rounded text-sm">{item.keyword}</span>
                                        </div>
                                        <span className="text-sm text-muted-foreground">{item.count} hits</span>
                                    </motion.div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </DashboardLayout>
    );
}
