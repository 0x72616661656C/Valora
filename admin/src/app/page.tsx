import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/server-auth";
import { readStore } from "@/lib/store";
import { ensureWSServer } from "@/lib/ws-server";
import { AdminCommandCenter } from "@/components/admin-command-center";

function categoryLabel(category: string) {
  if (category === "assedio") return "Assédio";
  if (category === "estupro_marital") return "Estupro marital";
  if (category === "violencia_fisica_emocional") return "Violência física e emocional";
  if (category === "sequestro") return "Sequestro";
  return category;
}

export default async function Home() {
  const auth = await getAuthContext();

  if (!auth) {
    redirect("/login");
  }

  ensureWSServer();
  const store = await readStore();
  const reports = store.reports.slice(0, 50).map((report) => {
    const user = store.users.find((item) => item.id === report.userId);
    return {
      ...report,
      categoryLabel: categoryLabel(report.category),
      user: user
        ? {
            id: user.id,
            fullName: user.fullName,
            email: user.email,
            phone: user.phone,
          }
        : null,
    };
  });

  return (
    <AdminCommandCenter
      initialReports={reports}
      accountName={auth.fullName}
    />
  );
}
