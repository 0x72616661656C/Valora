"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Flower,
  LogOut,
  Moon,
  Shield,
  Sun,
  UserCircle2,
  Users2,
} from "lucide-react";
import { useTheme } from "next-themes";
import type {
  PublicListUser,
  ReportWithUser,
  ServerMessage,
} from "@/lib/ws-events";
import type { User, Admin } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type AdminPanelProps = {
  initialReports: ReportWithUser[];
  initialUsers: User[];
  initialAdmins: Admin[];
  userRole: "admin" | "analyst";
};

function wsUrl() {
  const host = window.location.hostname;
  const protocol = window.location.protocol === "https:" ? "wss" : "ws";
  const port = process.env.NEXT_PUBLIC_WS_PORT ?? "3001";
  return `${protocol}://${host}:${port}`;
}

export function AdminPanel({
  initialReports,
  initialUsers,
  initialAdmins,
  userRole,
}: AdminPanelProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [reports, setReports] = useState<ReportWithUser[]>(initialReports);
  const [users, setUsers] = useState<PublicListUser[]>(
    initialUsers.map((user) => ({
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      createdAt: user.createdAt,
    }))
  );
  const [admins, setAdmins] = useState<Admin[]>(initialAdmins);
  const [newAdminUsername, setNewAdminUsername] = useState("");
  const [newAdminName, setNewAdminName] = useState("");
  const [newAdminPassword, setNewAdminPassword] = useState("");
  const [newAdminRole, setNewAdminRole] = useState<"admin" | "analyst">(
    "analyst"
  );
  const [createAdminLoading, setCreateAdminLoading] = useState(false);
  const [createAdminError, setCreateAdminError] = useState("");
  const [createAdminSuccess, setCreateAdminSuccess] = useState("");

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const socket = new WebSocket(wsUrl());

    socket.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data) as ServerMessage;

        if (message.event === "report_created") {
          const incoming = message.payload.report;
          setReports((prev) => {
            const exists = prev.some((item) => item.id === incoming.id);
            if (exists) {
              return prev.map((item) => (item.id === incoming.id ? incoming : item));
            }
            return [incoming, ...prev];
          });

          if (incoming.user) {
            const reportUser = incoming.user;
            setUsers((prev) => {
              if (prev.some((item) => item.id === reportUser.id)) {
                return prev;
              }

              return [
                {
                  id: reportUser.id,
                  fullName: reportUser.fullName,
                  email: reportUser.email,
                  phone: reportUser.phone,
                  createdAt: incoming.createdAt,
                },
                ...prev,
              ];
            });
          }
        }

        if (message.event === "report_updated") {
          const incoming = message.payload.report;
          setReports((prev) =>
            prev.map((item) => (item.id === incoming.id ? incoming : item))
          );
        }

        if (message.event === "user_created") {
          const incoming = message.payload.user;
          setUsers((prev) => {
            const exists = prev.some((item) => item.id === incoming.id);
            if (exists) return prev;
            return [incoming, ...prev];
          });
        }
      } catch {
      }
    };

    return () => {
      socket.close();
    };
  }, []);

  const activeReports = useMemo(
    () => reports.filter((report) => report.status === "active").length,
    [reports]
  );

  const inactiveReports = reports.length - activeReports;
  const adminCount = useMemo(
    () => admins.filter((admin) => admin.role === "admin").length,
    [admins]
  );

  const handleCreateAdmin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setCreateAdminError("");
    setCreateAdminSuccess("");
    setCreateAdminLoading(true);

    try {
      const response = await fetch("/api/admins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          username: newAdminUsername,
          fullName: newAdminName,
          password: newAdminPassword,
          role: newAdminRole,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setCreateAdminError(data.error || "Erro ao criar acesso");
        setCreateAdminLoading(false);
        return;
      }

      const createdAdmin = data.admin as Admin;
      setAdmins((prev) => [createdAdmin, ...prev]);
      setNewAdminUsername("");
      setNewAdminName("");
      setNewAdminPassword("");
      setNewAdminRole("analyst");
      setCreateAdminSuccess("Acesso criado com sucesso.");
    } catch {
      setCreateAdminError("Erro ao conectar com o servidor");
    } finally {
      setCreateAdminLoading(false);
    }
  };

  const toggleReportStatus = async (
    id: string,
    newStatus: "active" | "inactive"
  ) => {
    try {
      const response = await fetch(`/api/reports/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!response.ok) {
        throw new Error("Erro ao atualizar status");
      }

      setReports((prev) =>
        prev.map((report) =>
          report.id === id ? { ...report, status: newStatus } : report
        )
      );
    } catch {
      alert("Erro ao atualizar status do caso");
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  };

  const isDarkMode = resolvedTheme === "dark";

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-muted/40">
      <header className="border-b bg-background/75 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-4 py-2 md:px-6 md:py-2.5">
          <div className="min-w-0">
            <div className="mb-0.5 flex items-center gap-1.5">
              <div className="flex size-5 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <Flower className="size-3" />
              </div>
              <p className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                Valora
              </p>
            </div>
            <h1 className="text-base leading-tight font-semibold md:text-lg">
              Painel de Administração
            </h1>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => (window.location.href = "/")}
              aria-label="Voltar para o início"
            >
              <ArrowLeft />
              <span className="hidden sm:inline">Voltar</span>
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => setTheme(isDarkMode ? "light" : "dark")}
              aria-label="Alternar tema"
            >
              {mounted && isDarkMode ? <Sun /> : <Moon />}
            </Button>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut />
              <span className="hidden sm:inline">Sair</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 md:px-6">
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Card size="sm">
            <CardHeader>
              <CardDescription>Casos ativos</CardDescription>
              <CardTitle>{activeReports}</CardTitle>
            </CardHeader>
          </Card>
          <Card size="sm">
            <CardHeader>
              <CardDescription>Casos inativos</CardDescription>
              <CardTitle>{inactiveReports}</CardTitle>
            </CardHeader>
          </Card>
          <Card size="sm">
            <CardHeader>
              <CardDescription>Usuários cadastrados</CardDescription>
              <CardTitle>{users.length}</CardTitle>
            </CardHeader>
          </Card>
          <Card size="sm">
            <CardHeader>
              <CardDescription>Administradores</CardDescription>
              <CardTitle>{adminCount}</CardTitle>
            </CardHeader>
          </Card>
        </section>

        <Tabs defaultValue="cases" className="gap-4">
          <TabsList>
            <TabsTrigger value="cases">
              <Shield />
              Casos ({reports.length})
            </TabsTrigger>
            <TabsTrigger value="users">
              <Users2 />
              Usuários ({users.length})
            </TabsTrigger>
            {userRole === "admin" && (
              <TabsTrigger value="admins">
                <UserCircle2 />
                Admins ({admins.length})
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="cases">
            <Card className="w-full rounded-2xl">
              <CardHeader className="border-b">
                <CardTitle>Casos registrados</CardTitle>
                <CardDescription>
                  Acompanhe o status e altere rapidamente quando necessário.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-4">
                {reports.length === 0 ? (
                  <div className="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">
                    Nenhum caso registrado.
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border bg-card">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Vítima</TableHead>
                          <TableHead>Categoria</TableHead>
                          <TableHead>Plus Code</TableHead>
                          <TableHead className="w-[130px]">Status</TableHead>
                          <TableHead>Data</TableHead>
                          {userRole === "admin" && (
                            <TableHead className="w-[140px]">Ações</TableHead>
                          )}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {reports.map((report) => (
                          <TableRow key={report.id}>
                            <TableCell>
                              {report.user?.fullName ?? "Sem identificação"}
                            </TableCell>
                            <TableCell>{report.categoryLabel}</TableCell>
                            <TableCell>{report.plusCode}</TableCell>
                            <TableCell>
                              <Badge
                                className="inline-flex w-20 justify-center"
                                variant={
                                  report.status === "active"
                                    ? "default"
                                    : "secondary"
                                }
                              >
                                {report.status === "active"
                                  ? "Ativo"
                                  : "Inativo"}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {new Date(report.createdAt).toLocaleDateString(
                                "pt-BR"
                              )}
                            </TableCell>
                            {userRole === "admin" && (
                              <TableCell>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="w-24 justify-center"
                                  onClick={() =>
                                    toggleReportStatus(
                                      report.id,
                                      report.status === "active"
                                        ? "inactive"
                                        : "active"
                                    )
                                  }
                                >
                                  {report.status === "active"
                                    ? "Desativar"
                                    : "Ativar"}
                                </Button>
                              </TableCell>
                            )}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="users">
            <Card className="w-full rounded-2xl">
              <CardHeader className="border-b">
                <CardTitle>Usuários</CardTitle>
                <CardDescription>
                  Panorama dos cadastros e volume de ocorrências por pessoa.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="overflow-hidden rounded-xl border bg-card">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nome</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Telefone</TableHead>
                        <TableHead>Total de Casos</TableHead>
                        <TableHead>Casos Ativos</TableHead>
                        <TableHead>Registrado em</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {users.map((user) => {
                        const userReports = reports.filter(
                          (report) => report.userId === user.id
                        );
                        const activeCount = userReports.filter(
                          (report) => report.status === "active"
                        ).length;

                        return (
                          <TableRow key={user.id}>
                            <TableCell>{user.fullName}</TableCell>
                            <TableCell>{user.email}</TableCell>
                            <TableCell>{user.phone}</TableCell>
                            <TableCell>{userReports.length}</TableCell>
                            <TableCell>{activeCount}</TableCell>
                            <TableCell>
                              {new Date(user.createdAt).toLocaleDateString(
                                "pt-BR"
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {userRole === "admin" && (
            <TabsContent value="admins">
              <Card className="w-full rounded-2xl">
                <CardHeader className="border-b">
                  <CardTitle>Equipe administrativa</CardTitle>
                  <CardDescription>
                    Controle de acessos com papéis de admin e analista.
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-4">
                  <form
                    onSubmit={handleCreateAdmin}
                    className="mb-4 grid gap-3 rounded-xl border p-3 md:grid-cols-4"
                  >
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      placeholder="ID numérico"
                      value={newAdminUsername}
                      onChange={(e) =>
                        setNewAdminUsername(e.target.value.replace(/\D/g, ""))
                      }
                      className="h-8 rounded-lg border bg-background px-2.5 text-sm"
                      required
                      disabled={createAdminLoading}
                    />
                    <input
                      type="text"
                      placeholder="Nome completo"
                      value={newAdminName}
                      onChange={(e) => setNewAdminName(e.target.value)}
                      className="h-8 rounded-lg border bg-background px-2.5 text-sm"
                      required
                      disabled={createAdminLoading}
                    />
                    <input
                      type="password"
                      placeholder="Senha"
                      value={newAdminPassword}
                      onChange={(e) => setNewAdminPassword(e.target.value)}
                      className="h-8 rounded-lg border bg-background px-2.5 text-sm"
                      required
                      disabled={createAdminLoading}
                    />
                    <div className="flex gap-2">
                      <Select
                        value={newAdminRole}
                        onValueChange={(value) =>
                          setNewAdminRole(value as "admin" | "analyst")
                        }
                        disabled={createAdminLoading}
                      >
                        <SelectTrigger className="flex-1">
                          <SelectValue placeholder={newAdminRole === "admin" ? "Admin" : "Analista"} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="analyst">Analista</SelectItem>
                          <SelectItem value="admin">Admin</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button type="submit" disabled={createAdminLoading}>
                        {createAdminLoading ? "Criando..." : "Adicionar"}
                      </Button>
                    </div>
                  </form>

                  {createAdminError && (
                    <p className="mb-3 text-sm text-destructive">
                      {createAdminError}
                    </p>
                  )}

                  {createAdminSuccess && (
                    <p className="mb-3 text-sm text-green-600 dark:text-green-400">
                      {createAdminSuccess}
                    </p>
                  )}

                  <div className="overflow-hidden rounded-xl border bg-card">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Username</TableHead>
                          <TableHead>Nome</TableHead>
                          <TableHead>Tipo</TableHead>
                          <TableHead>Criado em</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {admins.map((admin) => (
                          <TableRow key={admin.id}>
                            <TableCell>{admin.username}</TableCell>
                            <TableCell>{admin.fullName}</TableCell>
                            <TableCell>
                              <Badge variant="outline">
                                {admin.role === "admin" ? "Admin" : "Analista"}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {new Date(admin.createdAt).toLocaleDateString(
                                "pt-BR"
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          )}
        </Tabs>
      </main>
    </div>
  );
}
