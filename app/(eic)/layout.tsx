import { requireEIC } from "@/lib/eic/auth";
import { AUTH_DISABLED } from "@/lib/auth-flag";
import { EICSidebar } from "@/components/eic/EICSidebar";
import { EICTopBar } from "@/components/eic/EICTopBar";

export const dynamic = "force-dynamic";

export default async function EICLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requireEIC();

  return (
    <div className="flex h-screen bg-gray-950 text-white overflow-hidden">
      <EICSidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <EICTopBar
          userName={ctx.userName}
          userEmail={ctx.userEmail}
          demoMode={AUTH_DISABLED}
        />
        <main className="flex-1 overflow-auto p-6">{children}</main>
      </div>
    </div>
  );
}
