import { promises as fs } from "node:fs";
import path from "node:path";
import type { Report, Store, User, Admin } from "./types";

const storePath = path.join(process.cwd(), "data", "store.json");

let writeQueue = Promise.resolve();

async function ensureStoreFile() {
  await fs.mkdir(path.dirname(storePath), { recursive: true });
  try {
    await fs.access(storePath);
  } catch {
    const initialStore: Store = { users: [], reports: [], admins: [] };
    await fs.writeFile(storePath, JSON.stringify(initialStore, null, 2), "utf8");
  }
}

export async function readStore(): Promise<Store> {
  await ensureStoreFile();
  const raw = await fs.readFile(storePath, "utf8");
  const parsed = JSON.parse(raw) as Store;

  const normalizedReports = parsed.reports.map((report) => ({
    ...report,
    status: report.status ?? "active",
  }));

  if (normalizedReports.some((item, index) => item.status !== parsed.reports[index]?.status)) {
    parsed.reports = normalizedReports as Report[];
    await writeStore(parsed);
  }

  return {
    ...parsed,
    reports: normalizedReports as Report[],
    admins: parsed.admins ?? [],
  };
}

export async function writeStore(nextStore: Store): Promise<void> {
  await ensureStoreFile();

  writeQueue = writeQueue.then(() =>
    fs.writeFile(storePath, JSON.stringify(nextStore, null, 2), "utf8")
  );

  await writeQueue;
}

export async function saveUser(user: User): Promise<User> {
  const store = await readStore();
  store.users.push(user);
  await writeStore(store);
  return user;
}

export async function updateUser(
  id: string,
  updater: (user: User) => User
): Promise<User | null> {
  const store = await readStore();
  const index = store.users.findIndex((item) => item.id === id);

  if (index < 0) {
    return null;
  }

  store.users[index] = updater(store.users[index]);
  await writeStore(store);
  return store.users[index];
}

export async function saveReport(report: Report): Promise<Report> {
  const store = await readStore();
  store.reports.unshift(report);
  await writeStore(store);
  return report;
}

export async function updateReport(
  id: string,
  updater: (report: Report) => Report
): Promise<Report | null> {
  const store = await readStore();
  const index = store.reports.findIndex((item) => item.id === id);

  if (index < 0) {
    return null;
  }

  store.reports[index] = updater(store.reports[index]);
  await writeStore(store);
  return store.reports[index];
}

export async function saveAdmin(admin: Admin): Promise<Admin> {
  const store = await readStore();
  store.admins.push(admin);
  await writeStore(store);
  return admin;
}

export async function findAdminByUsername(username: string): Promise<Admin | null> {
  const store = await readStore();
  return store.admins.find((admin) => admin.username === username) ?? null;
}

export async function findAdminById(id: string): Promise<Admin | null> {
  const store = await readStore();
  return store.admins.find((admin) => admin.id === id) ?? null;
}

export async function updateAdmin(
  id: string,
  updater: (admin: Admin) => Admin
): Promise<Admin | null> {
  const store = await readStore();
  const index = store.admins.findIndex((item) => item.id === id);

  if (index < 0) {
    return null;
  }

  store.admins[index] = updater(store.admins[index]);
  await writeStore(store);
  return store.admins[index];
}

export async function getAllAdmins(): Promise<Admin[]> {
  const store = await readStore();
  return store.admins;
}

export async function deleteUser(id: string): Promise<boolean> {
  const store = await readStore();
  const index = store.users.findIndex((item) => item.id === id);

  if (index < 0) {
    return false;
  }

  store.users.splice(index, 1);
  
  store.reports = store.reports.filter((report) => report.userId !== id);
  
  await writeStore(store);
  return true;
}

export async function deleteAdmin(id: string): Promise<boolean> {
  const store = await readStore();
  const index = store.admins.findIndex((item) => item.id === id);

  if (index < 0) {
    return false;
  }

  store.admins.splice(index, 1);
  await writeStore(store);
  return true;
}
