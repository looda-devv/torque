import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { DesktopSidebar } from "@/components/Sidebar";
import TopBar from "@/components/TopBar";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  return (
    <div className="min-h-screen">
      <DesktopSidebar orgName={session.user.orgName} />
      <div className="lg:pl-[248px]">
        <TopBar
          orgName={session.user.orgName}
          userName={session.user.name ?? "Technician"}
          role={session.user.role}
        />
        <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-9">{children}</main>
      </div>
    </div>
  );
}
