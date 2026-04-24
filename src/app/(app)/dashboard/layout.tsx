import { Badge, Button, SpaceBetween } from "@cloudscape-design/components";
import { signOut } from "@workos-inc/authkit-nextjs";
import Link from "next/link";
import type { CompanyRole } from "@/generated/prisma/enums";
import { getRequiredDashboardContext } from "@/lib/app-session";
import { DashboardShell } from "./dashboard-shell";
import {
  type DashboardCompanyRole,
  type DashboardMenuItem,
  MENU_BOTTOM_STYLE,
  MENU_COLUMN_STYLE,
  MENU_EMPTY_DIVIDER_STYLE,
  MENU_H2_STYLE,
  MENU_H3_STYLE,
  MENU_HEADER_PANEL_STYLE,
  MENU_ITEM_STYLE,
  MENU_LINK_STYLE,
  MENU_SIGN_OUT_WRAP_STYLE,
  MENU_TEXT_STYLE,
  getDashboardMenuPrimaryHeading,
  getSettingsMenu,
  toRoleAccessHeading,
} from "./navigation-shared";
import { SettingsMenuModal } from "./settings-menu-modal";

const TEAM_MANAGE_ROLES = new Set<CompanyRole>(["OWNER", "ADMIN"]);

const DASHBOARD_MENU: DashboardMenuItem[] = [
  { label: "Dashboard overview", href: "/dashboard" },
  { label: "Request review", href: "/dashboard/request-review" },
  { label: "Email templates", href: "/dashboard/templates" },
  { label: "Company reviews", isComingSoon: true },
];

interface DashboardLayoutProps {
  children: React.ReactNode;
}

async function signOutAction() {
  "use server";
  await signOut({ returnTo: "/" });
}

export default async function DashboardLayout({ children }: DashboardLayoutProps) {
  const { user, membership } = await getRequiredDashboardContext();
  const userRole = membership.role as DashboardCompanyRole;
  const settingsMenu = getSettingsMenu(userRole);
  const menuPrimaryHeading = getDashboardMenuPrimaryHeading(user.firstName, membership.name);
  const menuItems: DashboardMenuItem[] = [...DASHBOARD_MENU];

  if (TEAM_MANAGE_ROLES.has(membership.role as CompanyRole)) {
    menuItems.push({ label: "Team invites", href: "/dashboard/team" });
  }

  const navigation = (
    <div style={MENU_COLUMN_STYLE}>
      <div style={MENU_EMPTY_DIVIDER_STYLE} aria-hidden />
      <div style={MENU_HEADER_PANEL_STYLE}>
        <h2 style={MENU_H2_STYLE}>{menuPrimaryHeading}</h2>
        <h3 style={MENU_H3_STYLE}>{toRoleAccessHeading(userRole)}</h3>
      </div>

      {menuItems.map((item) => (
        <div key={`menu-${item.label}`} style={MENU_ITEM_STYLE} className="dashboard-menu-item">
          {item.href ? (
            <Link href={item.href} style={MENU_LINK_STYLE} className="dashboard-menu-link">
              {item.label}
            </Link>
          ) : (
            <SpaceBetween direction="horizontal" size="xs" alignItems="center">
              <span style={MENU_TEXT_STYLE} className="dashboard-menu-label">
                {item.label}
              </span>
              {item.isComingSoon ? <Badge color="grey">Soon</Badge> : null}
            </SpaceBetween>
          )}
        </div>
      ))}

      <SettingsMenuModal items={settingsMenu} />

      <div style={MENU_BOTTOM_STYLE}>
        <form action={signOutAction} style={MENU_SIGN_OUT_WRAP_STYLE}>
          <Button formAction="submit" variant="primary" fullWidth>
            Sign out
          </Button>
        </form>
      </div>
    </div>
  );

  return <DashboardShell navigation={navigation}>{children}</DashboardShell>;
}
