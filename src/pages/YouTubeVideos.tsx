import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Play, Search, ScanSearch, CheckCircle, AlertCircle, Loader2, Youtube, MessageSquare } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { youtubeApi } from "@/lib/api";

interface Video {
    videoId: string;
    title: string;
    description: string;
    thumbnail: string;
    publishedAt: string;
}

interface ScanResult {
    totalScanned: number;
    spamDetected: number;
    autoDeleted: number;
}

export default function YouTubeVideos() {
    const navigate = useNavigate();
    const [videos, setVideos] = useState<Video[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [scanning, setScanning] = useState<string | null>(null);
    const [scanResults, setScanResults] = useState<Record<string, ScanResult>>({});
    const [nextPageToken, setNextPageToken] = useState<string | null>(null);
    const [loadingMore, setLoadingMore] = useState(false);

    useEffect(() => {
        fetchVideos();
    }, []);

    const fetchVideos = async (pageToken?: string) => {
        try {
            if (pageToken) {
                setLoadingMore(true);
            } else {
                setLoading(true);
            }

            const response = await youtubeApi.getVideos(pageToken);

            if (pageToken) {
                setVideos(prev => [...prev, ...response.data.videos]);
            } else {
                setVideos(response.data.videos);
            }
            setNextPageToken(response.data.nextPageToken || null);
        } catch (error: any) {
            if (error.message.includes('not connected')) {
                toast.error("YouTube not connected", {
                    description: "Please connect your YouTube channel in Settings"
                });
                navigate("/dashboard/settings");
            } else {
                toast.error("Failed to load videos", { description: error.message });
            }
        } finally {
            setLoading(false);
            setLoadingMore(false);
        }
    };

    const handleScanVideo = async (videoId: string) => {
        setScanning(videoId);
        try {
            const response = await youtubeApi.scanVideo(videoId);
            setScanResults(prev => ({
                ...prev,
                [videoId]: response.data
            }));
            toast.success(`Scan complete: ${response.data.spamDetected} spam comments found`);
        } catch (error: any) {
            toast.error("Scan failed", { description: error.message });
        } finally {
            setScanning(null);
        }
    };

    const filteredVideos = videos.filter(video =>
        video.title.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    if (loading) {
        return (
            <DashboardLayout>
                <div className="flex items-center justify-center h-64">
                    <div className="text-center">
                        <Loader2 className="w-8 h-8 animate-spin text-cyber-blue mx-auto mb-3" />
                        <p className="text-muted-foreground">Loading videos...</p>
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
                    <div>
                        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
                            <Youtube className="w-6 h-6 text-red-500" />
                            YouTube Videos
                        </h1>
                        <p className="text-muted-foreground mt-1">
                            Scan your videos for spam comments
                        </p>
                    </div>
                    <div className="relative w-64">
                        <Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                        <Input
                            placeholder="Search videos..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-10 bg-dark-gray border-dark-gray-light"
                        />
                    </div>
                </div>

                {/* Videos Grid */}
                {filteredVideos.length === 0 ? (
                    <div className="text-center py-16">
                        <Play className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-50" />
                        <p className="text-muted-foreground">No videos found</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {filteredVideos.map((video, index) => (
                            <motion.div
                                key={video.videoId}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.05 }}
                            >
                                <Card className="bg-dark-gray/50 border-dark-gray-light overflow-hidden hover:border-cyber-blue/30 transition-colors cursor-pointer"
                                    onClick={() => navigate(`/dashboard/youtube/${video.videoId}`)}>
                                    {/* Thumbnail */}
                                    <div className="relative aspect-video">
                                        <img
                                            src={video.thumbnail}
                                            alt={video.title}
                                            className="w-full h-full object-cover"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />

                                        {/* Hover overlay */}
                                        <div className="absolute inset-0 bg-cyber-blue/0 hover:bg-cyber-blue/10 transition-colors flex items-center justify-center opacity-0 hover:opacity-100">
                                            <MessageSquare className="w-8 h-8 text-white drop-shadow-lg" />
                                        </div>

                                        {/* Scan Result Badge */}
                                        {scanResults[video.videoId] && (
                                            <div className="absolute top-2 right-2">
                                                {scanResults[video.videoId].spamDetected > 0 ? (
                                                    <Badge className="bg-red-500/80 text-white">
                                                        {scanResults[video.videoId].spamDetected} spam
                                                    </Badge>
                                                ) : (
                                                    <Badge className="bg-emerald-500/80 text-white">
                                                        <CheckCircle className="w-3 h-3 mr-1" />
                                                        Clean
                                                    </Badge>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    <CardContent className="p-4">
                                        <h3 className="font-medium text-foreground line-clamp-2 mb-2">
                                            {video.title}
                                        </h3>
                                        <p className="text-xs text-muted-foreground mb-4">
                                            {formatDate(video.publishedAt)}
                                        </p>

                                        {/* Scan Result Details */}
                                        {scanResults[video.videoId] && (
                                            <div className="mb-4 p-3 bg-dark-gray rounded-lg text-sm space-y-2">
                                                <div className="flex justify-between">
                                                    <span className="text-muted-foreground">Scanned</span>
                                                    <span>{scanResults[video.videoId].totalScanned} comments</span>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span className="text-muted-foreground">Spam found</span>
                                                    <span className="text-red-400">{scanResults[video.videoId].spamDetected}</span>
                                                </div>
                                                {scanResults[video.videoId].autoDeleted > 0 && (
                                                    <div className="flex justify-between">
                                                        <span className="text-muted-foreground">Auto-deleted</span>
                                                        <span className="text-emerald-400">{scanResults[video.videoId].autoDeleted}</span>
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {/* Action Buttons */}
                                        <div className="flex gap-2">
                                            <Button
                                                className="flex-1 btn-cyber"
                                                onClick={(e) => { e.stopPropagation(); navigate(`/dashboard/youtube/${video.videoId}`); }}
                                            >
                                                <MessageSquare className="w-4 h-4 mr-2" />
                                                Comments
                                            </Button>
                                            <Button
                                                variant="outline"
                                                className="border-dark-gray-light hover:border-cyber-blue/30"
                                                onClick={(e) => { e.stopPropagation(); handleScanVideo(video.videoId); }}
                                                disabled={scanning === video.videoId}
                                            >
                                                {scanning === video.videoId ? (
                                                    <Loader2 className="w-4 h-4 animate-spin" />
                                                ) : (
                                                    <ScanSearch className="w-4 h-4" />
                                                )}
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            </motion.div>
                        ))}
                    </div>
                )}

                {/* Load More */}
                {nextPageToken && (
                    <div className="text-center pt-4">
                        <Button
                            variant="outline"
                            className="border-dark-gray-light"
                            onClick={() => fetchVideos(nextPageToken)}
                            disabled={loadingMore}
                        >
                            {loadingMore ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Loading...
                                </>
                            ) : (
                                "Load More Videos"
                            )}
                        </Button>
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
}
