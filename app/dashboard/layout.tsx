import { redirect } from "next/navigation";
import { Sidebar, MobileNav } from "@/components/dashboard/Sidebar";
import { DashboardProvider } from "@/components/DashboardProvider";
import { getSessionAgentId } from "@/lib/auth";
import { getDashboardData } from "@/lib/data";

// First load of the week writes the plan with AI; give it room.
export const maxDuration = 60;

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const id = await getSessionAgentId();
  if (!id) redirect("/login");
  const data = await getDashboardData(id);
  if (!data) redirect("/login");

  return (
    <DashboardProvider data={data}>
      <div className="flex min-h-screen bg-ink/[0.02]">
        <Sidebar isOwner={data.agent.isOwner} />
        <div className="flex min-w-0 flex-1 flex-col pb-20 md:pb-0">{children}</div>
      </div>
      <MobileNav />
    </DashboardProvider>
  );
}
