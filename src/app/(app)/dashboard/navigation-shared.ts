import type { CSSProperties } from "react";

export type DashboardCompanyRole = "OWNER" | "ADMIN" | "MANAGER" | "EMPLOYEE";

export type DashboardMenuItem = {
  label: string;
  href?: string;
  isCurrent?: boolean;
  isComingSoon?: boolean;
};

export type DashboardSettingsMenuItem = {
  label: string;
  href?: string;
  isComingSoon?: boolean;
};

const ROLE_RANK: Record<DashboardCompanyRole, number> = {
  EMPLOYEE: 0,
  MANAGER: 1,
  ADMIN: 2,
  OWNER: 3,
};

const BASE_SETTINGS_MENU: DashboardSettingsMenuItem[] = [
  { label: "Account info", href: "/account_info" },
  { label: "My Personalized Message", isComingSoon: true },
];

const MANAGER_SETTINGS_ADDITIONS: DashboardSettingsMenuItem[] = [{ label: "Manager analytics", isComingSoon: true }];
const ADMIN_SETTINGS_ADDITIONS: DashboardSettingsMenuItem[] = [{ label: "Team invites", href: "/dashboard/team" }];
const OWNER_SETTINGS_ADDITIONS: DashboardSettingsMenuItem[] = [{ label: "Ownership controls", isComingSoon: true }];

export const MENU_COLUMN_STYLE: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  minHeight: "100%",
  gap: "6px",
};

export const MENU_BOTTOM_STYLE: CSSProperties = {
  marginTop: "auto",
};

export const MENU_SIGN_OUT_WRAP_STYLE: CSSProperties = {
  margin: "10px 5px",
};

export const MENU_HEADER_PANEL_STYLE: CSSProperties = {
  backgroundColor: "var(--site-surface-secondary)",
  border: "1px solid var(--site-border-primary)",
  borderRadius: 0,
  padding: "12px 14px",
  margin: "20px 5px 10px",
};

export const MENU_H2_STYLE: CSSProperties = {
  margin: 0,
  color: "var(--site-text-heading)",
  fontSize: "1.95rem",
  fontWeight: 800,
  letterSpacing: "0.01em",
};

export const MENU_H3_STYLE: CSSProperties = {
  margin: 0,
  color: "var(--site-text-secondary)",
  fontSize: "1.15rem",
  fontWeight: 700,
};

export const MENU_EMPTY_DIVIDER_STYLE: CSSProperties = {
  margin: "10px 5px",
  borderTop: "1px solid var(--site-border-secondary)",
  minHeight: "10px",
};

export const MENU_ITEM_STYLE: CSSProperties = {
  backgroundColor: "var(--site-surface-secondary)",
  border: "1px solid var(--site-border-secondary)",
  borderRadius: 0,
  margin: "0 5px",
  padding: "10px 12px",
  boxShadow: "0 8px 14px rgba(80, 108, 138, 0.08)",
  cursor: "pointer",
};

export const MENU_LINK_STYLE: CSSProperties = {
  color: "var(--site-link)",
  fontWeight: 700,
  fontSize: "0.95rem",
  textDecoration: "none",
  display: "inline-block",
  width: "100%",
  cursor: "pointer",
};

export const MENU_TEXT_STYLE: CSSProperties = {
  color: "var(--site-text-primary)",
  fontWeight: 700,
  fontSize: "0.95rem",
  cursor: "pointer",
};

export function toRoleAccessHeading(role: DashboardCompanyRole) {
  const lower = role.toLowerCase();
  return `${lower[0].toUpperCase()}${lower.slice(1)} Access`;
}

export function getSettingsMenu(role: DashboardCompanyRole) {
  const rank = ROLE_RANK[role] ?? ROLE_RANK.EMPLOYEE;
  const menu = [...BASE_SETTINGS_MENU];

  if (rank >= ROLE_RANK.MANAGER) {
    menu.push(...MANAGER_SETTINGS_ADDITIONS);
  }

  if (rank >= ROLE_RANK.ADMIN) {
    menu.push(...ADMIN_SETTINGS_ADDITIONS);
  }

  if (rank >= ROLE_RANK.OWNER) {
    menu.push(...OWNER_SETTINGS_ADDITIONS);
  }

  return menu;
}

export function getDashboardMenuPrimaryHeading(firstName: string | null | undefined, membershipName: string) {
  return firstName?.trim() || membershipName.split(" ").filter(Boolean)[0] || "Menu";
}
