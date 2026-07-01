import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
    ArrowLeft, ScanSearch, Loader2, Shield, ShieldAlert, ShieldCheck,
    Trash2, Ban, Check, Filter, MessageSquare, AlertTriangle, ChevronDown
} from "lucide-react";
import { DashboardLayout } from "@/components/dashboard";
import { ConfidenceBar } from "@/components/dashboard/ConfidenceBar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
    AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
    AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle
} from "@/components/ui/alert-dialog";
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { youtubeApi } from "@/lib/api";

interface CommentAnalysis {
    text: string;
    cleanedText: string;
    isSpam: boolean;
    label: string;
    probability: number;
    confidence: number;
    threshold: number;
}

interface Comment {
    commentId: string;
    authorName: string;
    authorAvatar: string;
    text: string;
    publishedAt: string;
    likeCount: number;
    analysis: CommentAnalysis | null;
}

interface BatchStats {
    total: number;
    spamCount: number;
    spamPercentage: number;
}

type FilterType = "all" | "spam" | "not_spam";
type SortType = "date" | "confidence_desc" | "confidence_asc";
type DialogAction = { type: "delete" | "ban"; commentId: string; authorName: string } | null;

export default function YouTubeComments() {
    const { videoId } = useParams<{ videoId: string }>();
    const navigate = useNavigate();

    const [comments, setComments] = useState<Comment[]>([]);
    const [loading, setLoading] = useState(true);
    const [scanning, setScanning] = useState(false);
    const [scanProgress, setScanProgress] = useState(0);
    const [nextPageToken, setNextPageToken] = useState<string | null>(null);
    const [loadingMore, setLoadingMore] = useState(false);
    const [batchStats, setBatchStats] = useState<BatchStats | null>(null);
    const [filter, setFilter] = useState<FilterType>("all");
    const [sort, setSort] = useState<SortType>("date");
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [dialogAction, setDialogAction] = useState<DialogAction>(null);
    const [actionLoading, setActionLoading] = useState<string | null>(null);
    const [expandedComments, setExpandedComments] = useState<Set<string>>(new Set());

    useEffect(() => {
        if (videoId) fetchComments();
    }, [videoId]);

    const fetchComments = async (pageToken?: string) => {
        try {
            pageToken ? setLoadingMore(true) : setLoading(true);
            const response = await youtubeApi.getComments(videoId!, pageToken, 50);
            const newComments: Comment[] = response.data.comments;

            if (pageToken) {
                setComments(prev => [...prev, ...newComments]);
            } else {
                setComments(newComments);
                // Show batch stats if this video was scanned before
                if (response.data.hasBeenScanned && response.data.batchStats) {
                    setBatchStats(response.data.batchStats);
                }
            }
            setNextPageToken(response.data.nextPageToken || null);
        } catch (error: any) {
            toast.error("Failed to load comments", { description: error.message });
            if (error.message.includes("not connected")) navigate("/dashboard/settings");
        } finally {
            setLoading(false);
            setLoadingMore(false);
        }
    };

    const handleScanAll = async () => {
        if (!videoId) return;
        setScanning(true);
        setScanProgress(0);
        try {
            const response = await youtubeApi.getCommentsWithAnalysis(videoId, undefined, 100);
            const analyzed: Comment[] = response.data.comments;
            setComments(analyzed);
            setBatchStats(response.data.batchStats);
            setNextPageToken(response.data.nextPageToken || null);
            setScanProgress(100);
            toast.success(`Scan complete: ${response.data.batchStats.spamCount} spam detected out of ${response.data.batchStats.total}`);
        } catch (error: any) {
            toast.error("Scan failed", { description: error.message });
        } finally {
            setScanning(false);
        }
    };

    const handleLoadMoreAndAnalyze = async () => {
        if (!videoId || !nextPageToken) return;
        setLoadingMore(true);
        try {
            const response = await youtubeApi.getCommentsWithAnalysis(videoId, nextPageToken, 50);
            const newComments: Comment[] = response.data.comments;
            setComments(prev => [...prev, ...newComments]);
            setNextPageToken(response.data.nextPageToken || null);
            // Update batch stats
            if (response.data.batchStats) {
                setBatchStats(prev => prev ? {
                    total: prev.total + response.data.batchStats.total,
                    spamCount: prev.spamCount + response.data.batchStats.spamCount,
                    spamPercentage: Math.round(((prev.spamCount + response.data.batchStats.spamCount) / (prev.total + response.data.batchStats.total)) * 100)
                } : response.data.batchStats);
            }
        } catch (error: any) {
            toast.error("Failed to load more", { description: error.message });
        } finally {
            setLoadingMore(false);
        }
    };

    const handleDelete = async (commentId: string) => {
        setActionLoading(commentId);
        try {
            await youtubeApi.deleteComment(commentId);
            setComments(prev => prev.filter(c => c.commentId !== commentId));
            setSelectedIds(prev => { const n = new Set(prev); n.delete(commentId); return n; });
            toast.success("Comment deleted");
        } catch (error: any) {
            toast.error("Failed to delete", { description: error.message });
        } finally {
            setActionLoading(null);
            setDialogAction(null);
        }
    };

    const handleBan = async (commentId: string) => {
        setActionLoading(commentId);
        try {
            await youtubeApi.banUser(commentId);
            setComments(prev => prev.filter(c => c.commentId !== commentId));
            toast.success("User banned");
        } catch (error: any) {
            toast.error("Failed to ban user", { description: error.message });
        } finally {
            setActionLoading(null);
            setDialogAction(null);
        }
    };

    const handleBulkDelete = async () => {
        const ids = Array.from(selectedIds);
        for (const id of ids) {
            try {
                await youtubeApi.deleteComment(id);
            } catch { /* skip failed */ }
        }
        setComments(prev => prev.filter(c => !selectedIds.has(c.commentId)));
        toast.success(`${ids.length} comments deleted`);
        setSelectedIds(new Set());
    };

    const toggleSelect = (id: string) => {
        setSelectedIds(prev => {
            const n = new Set(prev);
            n.has(id) ? n.delete(id) : n.add(id);
            return n;
        });
    };

    const toggleSelectAll = () => {
        const visibleSpam = filteredComments.filter(c => c.analysis?.isSpam).map(c => c.commentId);
        const allSelected = visibleSpam.length > 0 && visibleSpam.every(id => selectedIds.has(id));
        setSelectedIds(allSelected ? new Set() : new Set(visibleSpam));
    };

    const toggleExpand = (id: string) => {
        setExpandedComments(prev => {
            const n = new Set(prev);
            n.has(id) ? n.delete(id) : n.add(id);
            return n;
        });
    };

    // Filter & Sort
    const filteredComments = comments
        .filter(c => {
            if (filter === "spam") return c.analysis?.isSpam === true;
            if (filter === "not_spam") return c.analysis?.isSpam === false;
            return true;
        })
        .sort((a, b) => {
            if (sort === "confidence_desc") return (b.analysis?.confidence ?? 0) - (a.analysis?.confidence ?? 0);
            if (sort === "confidence_asc") return (a.analysis?.confidence ?? 0) - (b.analysis?.confidence ?? 0);
            return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
        });

    const formatDate = (d: string) => new Date(d).toLocaleDateString("en-US", {
        year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit"
    });

    const spamCount = comments.filter(c => c.analysis?.isSpam).length;
    const analyzedCount = comments.filter(c => c.analysis).length;

    if (loading) {
        return (
            <DashboardLayout>
                <div className="flex items-center justify-center h-64">
                    <div className="text-center">
                        <Loader2 className="w-8 h-8 animate-spin text-cyber-blue mx-auto mb-3" />
                        <p className="text-muted-foreground">Loading comments...</p>
                    </div>
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Button variant="ghost" size="icon" onClick={() => navigate("/dashboard/youtube")}
                            className="hover:bg-white/5">
                            <ArrowLeft className="w-5 h-5" />
                        </Button>
                        <div>
                            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
                                <MessageSquare className="w-6 h-6 text-cyber-blue" />
                                Video Comments
                            </h1>
                            <p className="text-muted-foreground text-sm mt-1">
                                {videoId} · {comments.length} comments loaded
                            </p>
                        </div>
                    </div>
                    <Button className="btn-cyber" onClick={handleScanAll} disabled={scanning}>
                        {scanning ? (
                            <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Scanning...</>
                        ) : (
                            <><ScanSearch className="w-4 h-4 mr-2" />Scan All Comments</>
                        )}
                    </Button>
                </div>

                {/* Scan Progress */}
                {scanning && (
                    <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
                        <Card className="bg-dark-gray/50 border-cyber-blue/30">
                            <CardContent className="p-4">
                                <div className="flex items-center gap-3 mb-2">
                                    <Loader2 className="w-4 h-4 animate-spin text-cyber-blue" />
                                    <span className="text-sm text-foreground">Analyzing comments with ML model...</span>
                                </div>
                                <Progress value={scanProgress} className="h-2" />
                            </CardContent>
                        </Card>
                    </motion.div>
                )}

                {/* Stats Bar */}
                {batchStats && (
                    <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
                        className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <Card className="bg-dark-gray/50 border-dark-gray-light">
                            <CardContent className="p-4 flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-cyber-blue/10 flex items-center justify-center">
                                    <MessageSquare className="w-5 h-5 text-cyber-blue" />
                                </div>
                                <div>
                                    <p className="text-2xl font-bold text-foreground">{batchStats.total}</p>
                                    <p className="text-xs text-muted-foreground">Total Analyzed</p>
                                </div>
                            </CardContent>
                        </Card>
                        <Card className="bg-dark-gray/50 border-dark-gray-light">
                            <CardContent className="p-4 flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">
                                    <ShieldAlert className="w-5 h-5 text-red-400" />
                                </div>
                                <div>
                                    <p className="text-2xl font-bold text-red-400">{batchStats.spamCount}</p>
                                    <p className="text-xs text-muted-foreground">Spam Detected</p>
                                </div>
                            </CardContent>
                        </Card>
                        <Card className="bg-dark-gray/50 border-dark-gray-light">
                            <CardContent className="p-4 flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                                    <ShieldCheck className="w-5 h-5 text-emerald-400" />
                                </div>
                                <div>
                                    <p className="text-2xl font-bold text-emerald-400">{batchStats.total - batchStats.spamCount}</p>
                                    <p className="text-xs text-muted-foreground">Clean Comments</p>
                                </div>
                            </CardContent>
                        </Card>
                        <Card className="bg-dark-gray/50 border-dark-gray-light">
                            <CardContent className="p-4 flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
                                    <AlertTriangle className="w-5 h-5 text-amber-400" />
                                </div>
                                <div>
                                    <p className="text-2xl font-bold text-amber-400">{batchStats.spamPercentage}%</p>
                                    <p className="text-xs text-muted-foreground">Spam Rate</p>
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>
                )}

                {/* Toolbar */}
                <div className="flex items-center justify-between gap-4 flex-wrap">
                    <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2">
                            <Filter className="w-4 h-4 text-muted-foreground" />
                            <Select value={filter} onValueChange={(v) => setFilter(v as FilterType)}>
                                <SelectTrigger className="w-[140px] bg-dark-gray border-dark-gray-light h-9">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Comments</SelectItem>
                                    <SelectItem value="spam">Spam Only</SelectItem>
                                    <SelectItem value="not_spam">Clean Only</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <Select value={sort} onValueChange={(v) => setSort(v as SortType)}>
                            <SelectTrigger className="w-[180px] bg-dark-gray border-dark-gray-light h-9">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="date">Sort by Date</SelectItem>
                                <SelectItem value="confidence_desc">Confidence (High→Low)</SelectItem>
                                <SelectItem value="confidence_asc">Confidence (Low→High)</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {selectedIds.size > 0 && (
                        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                            className="flex items-center gap-2">
                            <Badge variant="outline" className="border-cyber-blue/50 text-cyber-blue">
                                {selectedIds.size} selected
                            </Badge>
                            <Button size="sm" variant="destructive" onClick={handleBulkDelete}
                                className="h-8">
                                <Trash2 className="w-3 h-3 mr-1" /> Delete Selected
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => setSelectedIds(new Set())}
                                className="h-8 text-muted-foreground">
                                Clear
                            </Button>
                        </motion.div>
                    )}
                </div>

                {/* Select All */}
                {analyzedCount > 0 && (
                    <div className="flex items-center gap-2 px-2">
                        <Checkbox checked={filteredComments.filter(c => c.analysis?.isSpam).length > 0 && filteredComments.filter(c => c.analysis?.isSpam).every(c => selectedIds.has(c.commentId))}
                            onCheckedChange={toggleSelectAll} className="data-[state=checked]:bg-cyber-blue data-[state=checked]:border-cyber-blue" />
                        <span className="text-sm text-muted-foreground">Select all spam ({filteredComments.filter(c => c.analysis?.isSpam).length})</span>
                    </div>
                )}

                {/* Comments List */}
                <div className="space-y-2">
                    <AnimatePresence mode="popLayout">
                        {filteredComments.map((comment, index) => (
                            <motion.div key={comment.commentId}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                transition={{ delay: Math.min(index * 0.02, 0.5) }}
                            >
                                <div className={`flex items-start gap-3 p-4 rounded-xl border transition-all group
                                    ${comment.analysis?.isSpam
                                        ? "border-red-500/20 bg-red-500/5 hover:border-red-500/40"
                                        : "border-dark-gray hover:border-dark-gray-light bg-dark-gray/30"}`}
                                >
                                    {/* Checkbox */}
                                    {comment.analysis && (
                                        <Checkbox checked={selectedIds.has(comment.commentId)}
                                            onCheckedChange={() => toggleSelect(comment.commentId)}
                                            className="mt-1 data-[state=checked]:bg-cyber-blue data-[state=checked]:border-cyber-blue" />
                                    )}

                                    {/* Avatar */}
                                    <Avatar className="w-9 h-9 ring-2 ring-dark-gray shrink-0">
                                        <AvatarImage src={comment.authorAvatar} alt={comment.authorName} />
                                        <AvatarFallback className="bg-dark-gray text-muted-foreground text-xs font-semibold">
                                            {comment.authorName.slice(0, 2).toUpperCase()}
                                        </AvatarFallback>
                                    </Avatar>

                                    {/* Content */}
                                    <div className="flex-1 min-w-0 space-y-1">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="text-sm font-medium text-foreground">{comment.authorName}</span>
                                            <span className="text-xs text-muted-foreground">{formatDate(comment.publishedAt)}</span>
                                            {comment.likeCount > 0 && (
                                                <span className="text-xs text-muted-foreground">👍 {comment.likeCount}</span>
                                            )}
                                            {/* Spam Badge */}
                                            {comment.analysis && (
                                                comment.analysis.isSpam ? (
                                                    <Badge className="bg-red-500/20 text-red-400 border-red-500/30 text-[10px] px-1.5 py-0">
                                                        SPAM
                                                    </Badge>
                                                ) : (
                                                    <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-[10px] px-1.5 py-0">
                                                        CLEAN
                                                    </Badge>
                                                )
                                            )}
                                        </div>
                                        <div className="cursor-pointer" onClick={() => toggleExpand(comment.commentId)}>
                                            <p className={`text-sm text-muted-foreground ${expandedComments.has(comment.commentId) ? "" : "line-clamp-2"}`}>
                                                {comment.text}
                                            </p>
                                            {comment.text.length > 150 && (
                                                <button className="text-xs text-cyber-blue hover:underline mt-0.5">
                                                    {expandedComments.has(comment.commentId) ? "Show less" : "Show more"}
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {/* Confidence */}
                                    {comment.analysis && (
                                        <div className="w-28 shrink-0 pt-1">
                                            <ConfidenceBar value={comment.analysis.confidence} size="sm" />
                                        </div>
                                    )}

                                    {/* Actions */}
                                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <Button variant="ghost" size="icon"
                                                    className="h-8 w-8 hover:bg-red-500/10 hover:text-red-400"
                                                    disabled={actionLoading === comment.commentId}
                                                    onClick={() => setDialogAction({ type: "delete", commentId: comment.commentId, authorName: comment.authorName })}>
                                                    {actionLoading === comment.commentId ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                                                </Button>
                                            </TooltipTrigger>
                                            <TooltipContent>Delete</TooltipContent>
                                        </Tooltip>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <Button variant="ghost" size="icon"
                                                    className="h-8 w-8 hover:bg-amber-500/10 hover:text-amber-400"
                                                    onClick={() => setDialogAction({ type: "ban", commentId: comment.commentId, authorName: comment.authorName })}>
                                                    <Ban className="w-4 h-4" />
                                                </Button>
                                            </TooltipTrigger>
                                            <TooltipContent>Ban User</TooltipContent>
                                        </Tooltip>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>

                {/* Empty State */}
                {filteredComments.length === 0 && !loading && (
                    <div className="text-center py-16">
                        <Shield className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-50" />
                        <p className="text-muted-foreground">
                            {filter !== "all" ? "No comments match the current filter" : "No comments found"}
                        </p>
                    </div>
                )}

                {/* Load More */}
                {nextPageToken && (
                    <div className="text-center pt-4">
                        <Button variant="outline" className="border-dark-gray-light"
                            onClick={batchStats ? handleLoadMoreAndAnalyze : () => fetchComments(nextPageToken)}
                            disabled={loadingMore}>
                            {loadingMore ? (
                                <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Loading...</>
                            ) : (
                                <><ChevronDown className="w-4 h-4 mr-2" />Load More Comments</>
                            )}
                        </Button>
                    </div>
                )}
            </div>

            {/* Confirmation Dialog */}
            <AlertDialog open={!!dialogAction} onOpenChange={(open) => !open && setDialogAction(null)}>
                <AlertDialogContent className="bg-dark-gray border-dark-gray-light">
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            {dialogAction?.type === "delete" ? "Delete Comment" : "Ban User"}
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            {dialogAction?.type === "delete"
                                ? `Are you sure you want to delete this comment from ${dialogAction?.authorName}? This action cannot be undone.`
                                : `Are you sure you want to ban ${dialogAction?.authorName}? All their comments will be hidden.`}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel className="border-dark-gray-light">Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            className={dialogAction?.type === "delete" ? "bg-red-500 hover:bg-red-600" : "bg-amber-500 hover:bg-amber-600"}
                            onClick={() => {
                                if (dialogAction?.type === "delete") handleDelete(dialogAction.commentId);
                                else if (dialogAction?.type === "ban") handleBan(dialogAction!.commentId);
                            }}>
                            {dialogAction?.type === "delete" ? "Delete" : "Ban User"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </DashboardLayout>
    );
}
