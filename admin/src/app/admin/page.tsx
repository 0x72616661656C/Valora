import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/server-auth";
import { readStore } from "@/lib/store";
import { ensureWSServer } from "@/lib/ws-server";
import { AdminPanel } from "../../components/admin-panel";
import type { ReportWithUser } from "@/lib/ws-events";

export default async function AdminPage() {
  const auth = await getAuthContext();

  if (!auth) {
    redirect("/login");
  }

  ensureWSServer();
  const store = await readStore();

  const reportsWithUsers: ReportWithUser[] = store.reports.map((report) => {
    const user = store.users.find((u) => u.id === report.userId);
    return {
      ...report,
      user: user || null,
      categoryLabel: getCategoryLabel(report.category),
    };
  });

  return (
    <AdminPanel
      initialReports={reportsWithUsers}
      initialUsers={store.users}
      initialAdmins={store.admins}
      userRole={auth.role}
    />
  );
}

function getCategoryLabel(category: string): string {
  const labels: Record<string, string> = {
    assedio: "Assédio",
    estupro_marital: "Estupro Marital",
    violencia_fisica_emocional: "Violência Física/Emocional",
    sequestro: "Sequestro",
  };
  return labels[category] || category;
}
