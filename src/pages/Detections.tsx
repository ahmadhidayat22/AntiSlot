import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { Search, Filter, CheckCircle, Trash2, Ban, Eye, ChevronLeft, ChevronRight } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard";
import { ConfidenceBar } from "@/components/dashboard/ConfidenceBar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import { detectionsApi } from "@/lib/api";

interface Detection {
    id: number;
    authorName: string;
    authorAvatar: string;
    commentText: string;
    keywords: string[];
    confidence: number;
    status: 'pending' | 'kept' | 'deleted' | 'banned';
    platform: string;
    createdAt: string;
}
function escapeRegExp(string: string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export default function Detections() {
    const [detections, setDetections] = useState<Detection[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [statusFilter, setStatusFilter] = useState<string>("all");
    const [searchQuery, setSearchQuery] = useState("");

    const fetchDetections = useCallback(async () => {
        try {
            setLoading(true);
            const status = statusFilter === "all" ? undefined : statusFilter;
            const response = await detectionsApi.getAll(page, 10, status);
            setDetections(response.data.detections);
            setTotalPages(response.data.pagination.pages);
        } catch (error: any) {
            toast.error("Failed to fetch detections", { description: error.message });
        } finally {
            setLoading(false);
        }
    }, [page, statusFilter]);

    useEffect(() => {
        fetchDetections();
    }, [fetchDetections]);

    const handleAction = async (id: number, action: 'kept' | 'deleted' | 'banned') => {
        try {
            await detectionsApi.update(id, action);
            toast.success(`Comment ${action}`);
            fetchDetections();
        } catch (error: any) {
            toast.error("Action failed", { description: error.message });
        }
    };

    const highlightKeywords = (text: string, keywords: string[]): React.ReactNode => {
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
    };

    const getStatusBadge = (status: string) => {
        const variants: Record<string, string> = {
            pending: "bg-amber-500/20 text-amber-400 border-amber-500/30",
            kept: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
            deleted: "bg-red-500/20 text-red-400 border-red-500/30",
            banned: "bg-purple-500/20 text-purple-400 border-purple-500/30",
        };
        return <Badge className={`${variants[status]} border`}>{status}</Badge>;
    };

    const filteredDetections = detections.filter(d =>
        d.commentText.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.authorName.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <DashboardLayout>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-foreground">Detections</h1>
                        <p className="text-muted-foreground mt-1">Manage spam comments detected by AI</p>
                    </div>
                    <div className="flex gap-3">
                        <div className="relative ">
                            <Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                            <Input
                                placeholder="Search comments..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-10 w-64 bg-dark-gray border-dark-gray-light"
                            />
                        </div>
                        <Select value={statusFilter} onValueChange={setStatusFilter}>
                            <SelectTrigger className="w-36 bg-dark-gray border-dark-gray-light">
                                <Filter className="w-4 h-4 mr-2" />
                                <SelectValue placeholder="Status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All</SelectItem>
                                <SelectItem value="pending">Pending</SelectItem>
                                <SelectItem value="kept">Kept</SelectItem>
                                <SelectItem value="deleted">Deleted</SelectItem>
                                <SelectItem value="banned">Banned</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                {/* Table */}
                <div className="bg-dark-gray/50 rounded-xl border border-dark-gray-light overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="border-b border-dark-gray-light bg-dark-gray">
                                    <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">User</th>
                                    <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">Comment</th>
                                    <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">Confidence</th>
                                    <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">Status</th>
                                    <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr>
                                        <td colSpan={5} className="text-center py-8 text-muted-foreground">
                                            Loading...
                                        </td>
                                    </tr>
                                ) : filteredDetections.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="text-center py-8 text-muted-foreground">
                                            No detections found
                                        </td>
                                    </tr>
                                ) : (
                                    filteredDetections.map((detection, index) => (
                                        <motion.tr
                                            key={detection.id}
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: index * 0.05 }}
                                            className="border-b border-dark-gray-light/50 hover:bg-dark-gray/30 transition-colors"
                                        >
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-3">
                                                    <Avatar className="w-8 h-8">
                                                        <AvatarImage src={detection.authorAvatar} />
                                                        <AvatarFallback className="bg-cyber-blue/20 text-cyber-blue text-xs">
                                                            {detection.authorName.slice(0, 2).toUpperCase()}
                                                        </AvatarFallback>
                                                    </Avatar>
                                                    <span className="text-sm font-medium">{detection.authorName}</span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <p className="text-sm max-w-md truncate">
                                                    {highlightKeywords(detection.commentText, detection.keywords || [])}
                                                </p>
                                            </td>
                                            <td className="px-4 py-3 w-32">
                                                <ConfidenceBar value={detection.confidence} size="sm" />
                                            </td>
                                            <td className="px-4 py-3">
                                                {getStatusBadge(detection.status)}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex gap-1">
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className="h-8 w-8 p-0 hover:bg-emerald-500/20 hover:text-emerald-400"
                                                        onClick={() => handleAction(detection.id, 'kept')}
                                                        disabled={detection.status !== 'pending'}
                                                    >
                                                        <CheckCircle className="w-4 h-4" />
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className="h-8 w-8 p-0 hover:bg-red-500/20 hover:text-red-400"
                                                        onClick={() => handleAction(detection.id, 'deleted')}
                                                        disabled={detection.status !== 'pending'}
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className="h-8 w-8 p-0 hover:bg-purple-500/20 hover:text-purple-400"
                                                        onClick={() => handleAction(detection.id, 'banned')}
                                                        disabled={detection.status !== 'pending'}
                                                    >
                                                        <Ban className="w-4 h-4" />
                                                    </Button>
                                                </div>
                                            </td>
                                        </motion.tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    <div className="flex items-center justify-between px-4 py-3 border-t border-dark-gray-light">
                        <p className="text-sm text-muted-foreground">
                            Page {page} of {totalPages}
                        </p>
                        <div className="flex gap-2">
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setPage(p => Math.max(1, p - 1))}
                                disabled={page <= 1}
                                className="bg-dark-gray border-dark-gray-light"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </Button>
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                disabled={page >= totalPages}
                                className="bg-dark-gray border-dark-gray-light"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}
