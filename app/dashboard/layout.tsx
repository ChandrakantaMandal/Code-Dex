import React from "react";
import {
  SidebarProvider,
  SidebarTrigger,
  SidebarInset,
} from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { TooltipProvider } from "@/components/ui/tooltip";

import AppSidebar from "@/components/app-sidebar";
import { requireAuth } from "@/module/auth/utils/auth-utils";

const DashboardLayout = async({ children }: { children?: React.ReactNode }) => {
  await requireAuth();
  return (
    <TooltipProvider>
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <header className="flex h-16 items-center gap-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mx-2 h-4" />
            <h1 className="text-2xl font-semibold text-foreground">
              Dashboard
            </h1>
          </header>
          <main className="flex-1 overflow-auto md:p-6 p-4">{children}</main>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
};

export default DashboardLayout;
