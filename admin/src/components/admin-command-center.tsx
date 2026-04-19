"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useMemo, useRef, useState } from "react";
import { LayoutDashboard, Moon, Sun, LogOut } from "lucide-react";
import type { ReportWithUser, ServerMessage } from "@/lib/ws-events";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const MapDisplay = dynamic(() => import("@/components/map-display").then((mod) => mod.MapDisplay), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center bg-muted text-muted-foreground">
      Carregando mapa...
    </div>
  ),
});

type AdminCommandCenterProps = {
  initialReports: ReportWithUser[];
  accountName: string;
};

function getWsUrl(): string {
  const host = window.location.hostname;
  const protocol = window.location.protocol === "https:" ? "wss" : "ws";
  const port = process.env.NEXT_PUBLIC_WS_PORT ?? "3001";
  return `${protocol}://${host}:${port}`;
}

export function AdminCommandCenter({
  initialReports,
  accountName,
}: AdminCommandCenterProps) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [reports, setReports] = useState<ReportWithUser[]>(initialReports);
  const [wsConnected, setWsConnected] = useState(false);
  const [sheetWidth, setSheetWidth] = useState(380);
  const [isResizingSheet, setIsResizingSheet] = useState(false);
  const sheetResizeStartX = useRef(0);
  const sheetResizeStartWidth = useRef(380);
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(
    initialReports.find((item) => item.status !== "inactive")?.id ?? initialReports[0]?.id ?? null
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const socket = new WebSocket(getWsUrl());

    socket.onopen = () => setWsConnected(true);
    socket.onclose = () => setWsConnected(false);
    socket.onerror = () => setWsConnected(false);

    socket.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data) as ServerMessage;

        if (message.event === "report_created") {
          setReports((prev) => [message.payload.report, ...prev]);
          setSelectedCaseId((prev) => prev ?? message.payload.report.id);
        }

        if (message.event === "report_updated") {
          setReports((prev) =>
            prev.map((item) =>
              item.id === message.payload.report.id ? message.payload.report : item
            )
          );
        }
      } catch {
      }
    };

    return () => socket.close();
  }, []);

  const selectedCase = useMemo(
    () => reports.find((item) => item.id === selectedCaseId) ?? null,
    [reports, selectedCaseId]
  );

  const activeCases = useMemo(
    () => reports.filter((item) => item.status !== "inactive"),
    [reports]
  );

  const inactiveCases = useMemo(
    () => reports.filter((item) => item.status === "inactive"),
    [reports]
  );

  const handleLogout = async () => {
    await fetch("/api/auth/", { method: "POST" });
    window.location.href = "/login";
  };

  const isDarkMode = resolvedTheme === "dark";

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizingSheet(true);
    sheetResizeStartX.current = e.clientX;
    sheetResizeStartWidth.current = sheetWidth;
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizingSheet) return;
      const delta = e.clientX - sheetResizeStartX.current;
      const newWidth = Math.max(300, Math.min(800, sheetResizeStartWidth.current - delta));
      setSheetWidth(newWidth);
    };

    const handleMouseUp = () => {
      setIsResizingSheet(false);
    };

    if (isResizingSheet) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isResizingSheet, sheetWidth]);

  const panelContent = (
    <>
      <div className="mb-4 flex items-center justify-between gap-2">
        <h1 className="text-lg font-bold text-foreground">Mapa de Casos</h1>
        <Badge variant={wsConnected ? "default" : "secondary"}>
          {wsConnected ? "Online" : "Offline"}
        </Badge>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Badge variant="outline" className="h-8 px-2.5">
          {accountName}
        </Badge>

        <Button
          size="sm"
          variant="outline"
          className="gap-1.5"
          onClick={() => router.push("/admin")}
        >
          <LayoutDashboard className="size-4" />
          Painel
        </Button>

        <Button
          variant="outline"
          size="icon-sm"
          onClick={() => setTheme(isDarkMode ? "light" : "dark")}
          aria-label="Alternar tema"
        >
          {mounted && isDarkMode ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </Button>

        <Button
          size="sm"
          variant="outline"
          className="gap-1.5 ml-auto"
          onClick={handleLogout}
        >
          <LogOut className="size-4" />
          Sair
        </Button>
      </div>

      <section className="mb-5">
        <h2 className="mb-2 text-sm font-semibold text-foreground">
          Casos ativos ({activeCases.length})
        </h2>
        <div className="space-y-2">
          {activeCases.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum caso ativo.</p>
          ) : (
            activeCases.map((item) => (
              <button
                key={item.id}
                onClick={() => setSelectedCaseId(item.id)}
                className={`w-full rounded-lg border px-3 py-2 text-left ${
                  selectedCaseId === item.id
                    ? "border-primary/40 bg-primary/10"
                    : "border-border bg-background hover:bg-muted"
                }`}
              >
                <p className="truncate text-sm font-semibold">
                  {item.user?.fullName ?? "Sem identificação"}
                </p>
                <p className="text-xs text-muted-foreground">{item.categoryLabel}</p>
                <p className="truncate font-mono text-[11px] text-muted-foreground">
                  {item.plusCode}
                </p>
              </button>
            ))
          )}
        </div>
      </section>

      {inactiveCases.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-semibold text-foreground">
            Histórico ({inactiveCases.length})
          </h2>
          <div className="space-y-2">
            {inactiveCases.map((item) => (
              <button
                key={item.id}
                onClick={() => setSelectedCaseId(item.id)}
                className={`w-full rounded-lg border px-3 py-2 text-left ${
                  selectedCaseId === item.id
                    ? "border-primary/40 bg-primary/10"
                    : "border-border bg-background hover:bg-muted"
                }`}
              >
                <p className="truncate text-sm font-semibold">
                  {item.user?.fullName ?? "Sem identificação"}
                </p>
                <p className="text-xs text-muted-foreground">{item.categoryLabel}</p>
                <p className="truncate font-mono text-[11px] text-muted-foreground">
                  {item.plusCode}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}
    </>
  );

  return (
    <main className="h-screen w-screen overflow-hidden bg-background text-foreground">
      <div className="relative h-full w-full">
        <section className="relative z-0 h-full">
          <MapDisplay selectedCase={selectedCase} />
        </section>



        <aside 
          className="hide-scrollbar z-[1000] absolute bottom-4 right-4 top-4 z-40 hidden overflow-y-auto rounded-2xl border border-border bg-card/95 p-4 text-card-foreground shadow-2xl backdrop-blur lg:block"
          style={{ width: `${sheetWidth}px` }}
        >
          <div
            onMouseDown={handleMouseDown}
            className={`absolute left-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-primary/50 transition-colors ${
              isResizingSheet ? "bg-primary/50" : "bg-transparent"
            }`}
          />
          {panelContent}
        </aside>

        <aside className="hide-scrollbar absolute bottom-0 left-0 right-0 z-40 overflow-y-auto rounded-t-2xl border-t border-border bg-card/95 p-4 text-card-foreground shadow-2xl backdrop-blur lg:hidden">
          {panelContent}
        </aside>
      </div>
    </main>
  );
}
