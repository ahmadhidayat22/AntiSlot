import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
    LayoutDashboard,
    Shield,
    Settings,
    BarChart3,
    Bot,
    Zap,
    LogOut,
    Youtube
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { authApi, removeToken } from "@/lib/api";
import { toast } from "sonner";

const navItems = [
    { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
    { icon: Shield, label: "Detections", href: "/dashboard/detections" },
    { icon: Youtube, label: "YouTube", href: "/dashboard/youtube" },
    { icon: BarChart3, label: "Analytics", href: "/dashboard/analytics" },
    { icon: Settings, label: "Settings", href: "/dashboard/settings" },
];

export function DashboardSidebar() {
    const location = useLocation();
    const navigate = useNavigate();
    const [autoPilot, setAutoPilot] = useState(false);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const fetchUser = async () => {
            try {
                const response = await authApi.getMe();
                setAutoPilot(response.data.autoPilot);
            } catch {
                // Not logged in, redirect to login
                navigate("/login");
            }
        };
        fetchUser();
    }, [navigate]);

    const handleToggleAutoPilot = async () => {
        setLoading(true);
        try {
            const response = await authApi.toggleAutoPilot();
            setAutoPilot(response.data.autoPilot);
            toast.success(response.message);
        } catch (error: any) {
            toast.error("Failed to toggle auto-pilot", { description: error.message });
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = async () => {
        try {
            await authApi.logout();
        } catch {
            // Ignore logout errors
        }
        removeToken();
        navigate("/login");
        toast.success("Logged out successfully");
    };

    return (
        <aside className="fixed left-0 top-0 h-screen w-[280px] glass-sidebar z-50 flex flex-col">
            {/* Logo */}
            <div className="p-6 border-b border-white/5">
                <Link to="/dashboard" className="flex items-center gap-3 group">
                    <motion.div
                        className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyber-blue to-cyber-blue-dark flex items-center justify-center"
                        whileHover={{ scale: 1.05 }}
                        transition={{ type: "spring", stiffness: 400 }}
                    >
                        <Bot className="w-5 h-5 text-black" />
                    </motion.div>
                    <div>
                        <h1 className="text-lg font-bold text-foreground group-hover:text-glow transition-all">
                            AntiSlot
                        </h1>
                        <p className="text-xs text-muted-foreground">AI Moderator</p>
                    </div>
                </Link>
            </div>

            {/* Navigation */}
            <nav className="flex-1 p-4 space-y-2">
                {navItems.map((item) => {
                    const isActive = location.pathname === item.href;
                    return (
                        <Link
                            key={item.href}
                            to={item.href}
                            className={cn(
                                "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 group relative",
                                isActive
                                    ? "bg-cyber-blue/10 text-cyber-blue glow-cyan-sm"
                                    : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                            )}
                        >
                            <item.icon className={cn(
                                "w-5 h-5 transition-colors",
                                isActive && "text-cyber-blue"
                            )} />
                            <span className="font-medium">{item.label}</span>
                            {isActive && (
                                <motion.div
                                    layoutId="activeNav"
                                    className="absolute left-0 w-1 h-8 bg-cyber-blue rounded-r-full"
                                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                                />
                            )}
                        </Link>
                    );
                })}
            </nav>

            {/* Auto-Pilot Toggle */}
            <div className="p-4 border-t border-white/5">
                <motion.div
                    className={cn(
                        "p-4 rounded-xl transition-all duration-300",
                        autoPilot
                            ? "bg-cyber-blue/10 border border-cyber-blue/30"
                            : "bg-white/5 border border-white/5"
                    )}
                    animate={autoPilot ? { boxShadow: "0 0 30px rgba(0, 212, 255, 0.2)" } : {}}
                >
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className={cn(
                                "w-8 h-8 rounded-lg flex items-center justify-center transition-colors",
                                autoPilot ? "bg-cyber-blue text-black" : "bg-white/10 text-muted-foreground"
                            )}>
                                <Zap className="w-4 h-4" />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-foreground">Auto-Pilot</p>
                                <p className="text-xs text-muted-foreground">
                                    {autoPilot ? "Active" : "Inactive"}
                                </p>
                            </div>
                        </div>
                        <Switch
                            checked={autoPilot}
                            onCheckedChange={handleToggleAutoPilot}
                            disabled={loading}
                            className="data-[state=checked]:bg-cyber-blue"
                        />
                    </div>
                </motion.div>

                {/* Logout Button */}
                <Button
                    variant="ghost"
                    className="w-full mt-3 justify-start text-muted-foreground hover:text-red-400 hover:bg-red-500/10"
                    onClick={handleLogout}
                >
                    <LogOut className="w-4 h-4 mr-2" />
                    Logout
                </Button>
            </div>
        </aside>
    );
}

