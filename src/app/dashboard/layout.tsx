import { Sidebar } from "@/components/layout/sidebar";
import { RightPanel } from "@/components/layout/right-panel";
import { ChatInterface } from "@/components/chat/chat-interface";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="layout-container bg-zinc-950">
      <Sidebar />
      <main className="flex-1 overflow-hidden relative">
        <div className="absolute inset-0 bg-grid opacity-30" />
        <div className="absolute inset-0 bg-radial-gradient" />
        <div className="relative z-10 h-full">
          <ChatInterface />
        </div>
      </main>
      <RightPanel />
    </div>
  );
}
