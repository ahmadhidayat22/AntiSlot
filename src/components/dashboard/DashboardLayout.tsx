import { ReactNode } from "react";
import { DashboardSidebar } from "./DashboardSidebar.tsx";
import { TopNavbar } from "./TopNavbar.tsx";

interface DashboardLayoutProps {
    children: ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
    return (
        <div className="min-h-screen bg-background flex">
            {/* Fixed Sidebar */}
            <DashboardSidebar />

            {/* Main Content Area */}
            <div className="flex-1 ml-[280px] min-h-screen flex flex-col">
                <TopNavbar />
                <main className="flex-1 p-6 overflow-auto">
                    {children}
                </main>
            </div>
        </div>
    );
}
