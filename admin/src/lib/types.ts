export type ReportCategory =
  | "assedio"
  | "estupro_marital"
  | "violencia_fisica_emocional"
  | "sequestro";

export type ReportStatus = "active" | "inactive";

export type AdminRole = "admin" | "analyst";

export type User = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  passwordHash: string;
  createdAt: string;
};

export type Report = {
  id: string;
  userId: string;
  category: ReportCategory;
  status: ReportStatus;
  plusCode: string;
  latitude: number;
  longitude: number;
  description?: string;
  trackingEnabled: boolean;
  createdAt: string;
  updatedAt: string;
};

export type Admin = {
  id: string;
  username: string;
  fullName: string;
  role: AdminRole;
  passwordHash: string;
  createdAt: string;
  createdBy?: string;
};

export type Store = {
  users: User[];
  reports: Report[];
  admins: Admin[];
};
