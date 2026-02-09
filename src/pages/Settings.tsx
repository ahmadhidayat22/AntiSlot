import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Settings as SettingsIcon, User, Shield, Bell, Link, Power, Save, Youtube, Trash2 } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import { authApi, platformsApi, youtubeApi } from "@/lib/api";

interface UserProfile {
    id: number;
    name: string;
    email: string;
    role: string;
    autoPilot: boolean;
    createdAt: string;
}

interface Platform {
    id: number;
    type: string;
    channelId: string;
    channelName: string;
    isActive: boolean;
}

export default function Settings() {
    const [searchParams, setSearchParams] = useSearchParams();
    const [user, setUser] = useState<UserProfile | null>(null);
    const [platforms, setPlatforms] = useState<Platform[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [connecting, setConnecting] = useState(false);

    // Form states
    const [name, setName] = useState("");
    const [autoPilot, setAutoPilot] = useState(false);
    const [emailNotifications, setEmailNotifications] = useState(true);
    const [slackNotifications, setSlackNotifications] = useState(false);

    useEffect(() => {
        // Check for callback params
        const connected = searchParams.get('connected');
        const error = searchParams.get('error');

        if (connected === 'youtube') {
            toast.success("YouTube connected successfully!");
            setSearchParams({});
        } else if (error) {
            toast.error("Failed to connect YouTube", { description: error.replace(/_/g, ' ') });
            setSearchParams({});
        }

        const fetchData = async () => {
            try {
                setLoading(true);
                const [userRes, platformsRes] = await Promise.all([
                    authApi.getMe(),
                    platformsApi.getAll()
                ]);
                setUser(userRes.data);
                setName(userRes.data.name);
                setAutoPilot(userRes.data.autoPilot);
                setPlatforms(platformsRes.data);
            } catch (error: any) {
                toast.error("Failed to load settings", { description: error.message });
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [searchParams, setSearchParams]);

    const handleSaveProfile = async () => {
        setSaving(true);
        try {
            // Profile update would go here
            toast.success("Profile updated successfully");
        } catch (error: any) {
            toast.error("Failed to save", { description: error.message });
        } finally {
            setSaving(false);
        }
    };

    const handleToggleAutoPilot = async () => {
        try {
            const response = await authApi.toggleAutoPilot();
            setAutoPilot(response.data.autoPilot);
            toast.success(response.message);
        } catch (error: any) {
            toast.error("Failed to toggle auto-pilot", { description: error.message });
        }
    };

    const handleDisconnectPlatform = async (id: number) => {
        try {
            await platformsApi.disconnect(id);
            setPlatforms(platforms.filter(p => p.id !== id));
            toast.success("Platform disconnected");
        } catch (error: any) {
            toast.error("Failed to disconnect", { description: error.message });
        }
    };

    const handleTogglePlatform = async (id: number) => {
        try {
            const response = await platformsApi.toggle(id);
            setPlatforms(platforms.map(p =>
                p.id === id ? { ...p, isActive: response.data.isActive } : p
            ));
            toast.success(response.message);
        } catch (error: any) {
            toast.error("Failed to toggle platform", { description: error.message });
        }
    };

    const handleConnectYouTube = async () => {
        setConnecting(true);
        try {
            const response = await youtubeApi.getAuthUrl();
            // Redirect to Google OAuth
            window.location.href = response.data.authUrl;
        } catch (error: any) {
            toast.error("Failed to start connection", { description: error.message });
            setConnecting(false);
        }
    };

    if (loading) {
        return (
            <DashboardLayout>
                <div className="flex items-center justify-center h-64">
                    <div className="animate-spin w-8 h-8 border-2 border-cyber-blue border-t-transparent rounded-full" />
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <div className="space-y-6 max-w-4xl">
                {/* Header */}
                <div>
                    <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
                        <SettingsIcon className="w-6 h-6 text-cyber-blue" />
                        Settings
                    </h1>
                    <p className="text-muted-foreground mt-1">Manage your account and preferences</p>
                </div>

                {/* Profile Section */}
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                    <Card className="bg-dark-gray/50 border-dark-gray-light">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <User className="w-5 h-5 text-cyber-blue" />
                                Profile
                            </CardTitle>
                            <CardDescription>Your personal information</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center gap-4">
                                <Avatar className="w-16 h-16">
                                    <AvatarImage src="" />
                                    <AvatarFallback className="bg-cyber-blue/20 text-cyber-blue text-lg">
                                        {user?.name.slice(0, 2).toUpperCase()}
                                    </AvatarFallback>
                                </Avatar>
                                <div>
                                    <p className="font-medium">{user?.name}</p>
                                    <p className="text-sm text-muted-foreground">{user?.email}</p>
                                    <span className="text-xs bg-cyber-blue/20 text-cyber-blue px-2 py-0.5 rounded-full mt-1 inline-block">
                                        {user?.role}
                                    </span>
                                </div>
                            </div>

                            <Separator className="bg-dark-gray-light" />

                            <div className="grid gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="name">Full Name</Label>
                                    <Input
                                        id="name"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        className="bg-dark-gray border-dark-gray-light"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="email">Email</Label>
                                    <Input
                                        id="email"
                                        value={user?.email || ""}
                                        disabled
                                        className="bg-dark-gray border-dark-gray-light opacity-60"
                                    />
                                </div>
                            </div>

                            <Button onClick={handleSaveProfile} disabled={saving} className="btn-cyber">
                                <Save className="w-4 h-4 mr-2" />
                                {saving ? "Saving..." : "Save Changes"}
                            </Button>
                        </CardContent>
                    </Card>
                </motion.div>

                {/* Auto-Pilot Section */}
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                    <Card className="bg-dark-gray/50 border-dark-gray-light">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Power className="w-5 h-5 text-emerald-400" />
                                Auto-Pilot Mode
                            </CardTitle>
                            <CardDescription>Automatically delete spam comments without review</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="font-medium">Enable Auto-Pilot</p>
                                    <p className="text-sm text-muted-foreground">
                                        When enabled, comments with high confidence scores will be automatically deleted
                                    </p>
                                </div>
                                <Switch
                                    checked={autoPilot}
                                    onCheckedChange={handleToggleAutoPilot}
                                    className="data-[state=checked]:bg-emerald-500"
                                />
                            </div>
                        </CardContent>
                    </Card>
                </motion.div>

                {/* Connected Platforms */}
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                    <Card className="bg-dark-gray/50 border-dark-gray-light">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Link className="w-5 h-5 text-cyber-blue" />
                                Connected Platforms
                            </CardTitle>
                            <CardDescription>Manage your YouTube channel connections</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {platforms.length === 0 ? (
                                <div className="text-center py-8">
                                    <Youtube className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                                    <p className="text-muted-foreground">No platforms connected</p>
                                    <Button
                                        variant="outline"
                                        className="mt-4 border-dark-gray-light"
                                        onClick={handleConnectYouTube}
                                        disabled={connecting}
                                    >
                                        <Youtube className="w-4 h-4 mr-2 text-red-500" />
                                        {connecting ? "Connecting..." : "Connect YouTube"}
                                    </Button>
                                </div>
                            ) : (
                                platforms.map((platform) => (
                                    <div
                                        key={platform.id}
                                        className="flex items-center justify-between p-4 bg-dark-gray rounded-lg border border-dark-gray-light"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-lg bg-red-500/20 flex items-center justify-center">
                                                <Youtube className="w-5 h-5 text-red-500" />
                                            </div>
                                            <div>
                                                <p className="font-medium">{platform.channelName || 'YouTube Channel'}</p>
                                                <p className="text-sm text-muted-foreground">{platform.channelId}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Switch
                                                checked={platform.isActive}
                                                onCheckedChange={() => handleTogglePlatform(platform.id)}
                                                className="data-[state=checked]:bg-emerald-500"
                                            />
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                className="text-red-400 hover:text-red-300 hover:bg-red-500/20"
                                                onClick={() => handleDisconnectPlatform(platform.id)}
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </CardContent>
                    </Card>
                </motion.div>

                {/* Notifications */}
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
                    <Card className="bg-dark-gray/50 border-dark-gray-light">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Bell className="w-5 h-5 text-amber-400" />
                                Notifications
                            </CardTitle>
                            <CardDescription>Configure how you receive alerts</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="font-medium">Email Notifications</p>
                                    <p className="text-sm text-muted-foreground">Receive daily reports via email</p>
                                </div>
                                <Switch
                                    checked={emailNotifications}
                                    onCheckedChange={setEmailNotifications}
                                    className="data-[state=checked]:bg-cyber-blue"
                                />
                            </div>
                            <Separator className="bg-dark-gray-light" />
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="font-medium">Slack Integration</p>
                                    <p className="text-sm text-muted-foreground">Get alerts in your Slack workspace</p>
                                </div>
                                <Switch
                                    checked={slackNotifications}
                                    onCheckedChange={setSlackNotifications}
                                    className="data-[state=checked]:bg-cyber-blue"
                                />
                            </div>
                        </CardContent>
                    </Card>
                </motion.div>

                {/* Security */}
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
                    <Card className="bg-dark-gray/50 border-dark-gray-light">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Shield className="w-5 h-5 text-purple-400" />
                                Security
                            </CardTitle>
                            <CardDescription>Manage your account security</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="font-medium">Change Password</p>
                                    <p className="text-sm text-muted-foreground">Update your account password</p>
                                </div>
                                <Button variant="outline" className="border-dark-gray-light">
                                    Update
                                </Button>
                            </div>
                            <Separator className="bg-dark-gray-light" />
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="font-medium text-red-400">Delete Account</p>
                                    <p className="text-sm text-muted-foreground">Permanently delete your account and data</p>
                                </div>
                                <Button variant="outline" className="border-red-500/50 text-red-400 hover:bg-red-500/20">
                                    Delete
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </motion.div>
            </div>
        </DashboardLayout>
    );
}
