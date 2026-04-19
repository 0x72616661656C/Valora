import type { Report, ReportCategory, User } from "@/lib/types";

export type PublicUser = Pick<User, "id" | "fullName" | "email" | "phone">;
export type PublicListUser = Pick<
  User,
  "id" | "fullName" | "email" | "phone" | "createdAt"
>;

export type ReportWithUser = Report & {
  user: PublicUser | null;
  categoryLabel: string;
};

export type ClientMessage =
  | {
      event: "create_report";
      requestId?: string;
      payload: {
        userId: string;
        category: ReportCategory;
        plusCode: string;
        latitude: number;
        longitude: number;
        description?: string;
      };
    }
  | {
      event: "update_location";
      requestId?: string;
      payload: {
        reportId: string;
        plusCode: string;
        latitude: number;
        longitude: number;
        trackingEnabled?: boolean;
      };
    };

export type ServerMessage =
  | {
      event: "report_created";
      payload: {
        report: ReportWithUser;
      };
    }
  | {
      event: "report_updated";
      payload: {
        report: ReportWithUser;
      };
    }
  | {
      event: "user_created";
      payload: {
        user: PublicListUser;
      };
    }
  | {
      event: "ack";
      requestId?: string;
      payload: {
        ok: boolean;
        error?: string;
        report?: ReportWithUser;
      };
    };
