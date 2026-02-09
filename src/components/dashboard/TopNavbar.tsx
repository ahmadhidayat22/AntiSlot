import { Bell, Search, ChevronDown } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function TopNavbar() {
    return (
        <header className="h-16 border-b border-dark-gray flex items-center justify-between px-6 bg-background/80 backdrop-blur-sm sticky top-0 z-40">
            {/* Search */}
            <div className="relative w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                    placeholder="Search comments, users, platforms..."
                    className="pl-10 bg-dark-gray border-dark-gray-light focus:border-cyber-blue/50 transition-colors"
                />
            </div>

            {/* Right Section */}
            <div className="flex items-center gap-4">
                {/* Notifications */}
                <Button
                    variant="ghost"
                    size="icon"
                    className="relative hover:bg-dark-gray-light"
                >
                    <Bell className="w-5 h-5 text-muted-foreground" />
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-cyber-blue rounded-full animate-pulse" />
                </Button>

                {/* User Menu */}
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            variant="ghost"
                            className="flex items-center gap-2 hover:bg-dark-gray-light pl-2 pr-3"
                        >
                            <Avatar className="w-8 h-8">
                                <AvatarImage src="https://github.com/shadcn.png" alt="User" />
                                <AvatarFallback className="bg-cyber-blue text-black text-sm font-semibold">
                                    AD
                                </AvatarFallback>
                            </Avatar>
                            <span className="text-sm font-medium text-foreground">Admin</span>
                            <ChevronDown className="w-4 h-4 text-muted-foreground" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48 bg-dark-gray border-dark-gray-light">
                        <DropdownMenuLabel className="text-muted-foreground">My Account</DropdownMenuLabel>
                        <DropdownMenuSeparator className="bg-dark-gray-light" />
                        <DropdownMenuItem className="cursor-pointer focus:bg-dark-gray-light">
                            Profile
                        </DropdownMenuItem>
                        <DropdownMenuItem className="cursor-pointer focus:bg-dark-gray-light">
                            API Keys
                        </DropdownMenuItem>
                        <DropdownMenuItem className="cursor-pointer focus:bg-dark-gray-light">
                            Billing
                        </DropdownMenuItem>
                        <DropdownMenuSeparator className="bg-dark-gray-light" />
                        <DropdownMenuItem className="cursor-pointer focus:bg-dark-gray-light text-red-400">
                            Log out
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </header>
    );
}
