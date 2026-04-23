import { Badge, Box, Button, Container, ContentLayout, Header, SpaceBetween } from "@cloudscape-design/components";
import { signOut, withAuth } from "@workos-inc/authkit-nextjs";
import { redirect } from "next/navigation";
import type { CSSProperties } from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { DashboardShell } from "../dashboard-shell";
import { SettingsMenuModal, type SettingsMenuItem } from "../settings-menu-modal";
import { EmailTemplateBuilder } from "./email-template-builder";

type CompanyRole = "OWNER" | "ADMIN" | "MANAGER" | "EMPLOYEE";

type MenuItem = {
  label: string;
  href?: string;
  isCurrent?: boolean;
};

const ROLE_RANK: Record<CompanyRole, number> = {
  EMPLOYEE: 0,
  MANAGER: 1,
  ADMIN: 2,
  OWNER: 3,
};

const MENU_COLUMN_STYLE: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  minHeight: "100%",
  gap: "6px",
};

const MENU_BOTTOM_STYLE: CSSProperties = {
  marginTop: "auto",
};

const MENU_SIGN_OUT_WRAP_STYLE: CSSProperties = {
  margin: "10px 5px",
};

const MENU_HEADER_PANEL_STYLE: CSSProperties = {
  backgroundColor: "var(--site-surface-secondary)",
  border: "1px solid var(--site-border-primary)",
  borderRadius: 0,
  padding: "12px 14px",
  margin: "20px 5px 10px",
};

const MENU_H2_STYLE: CSSProperties = {
  margin: 0,
  color: "var(--site-text-heading)",
  fontSize: "1.95rem",
  fontWeight: 800,
  letterSpacing: "0.01em",
};

const MENU_H3_STYLE: CSSProperties = {
  margin: 0,
  color: "var(--site-text-secondary)",
  fontSize: "1.15rem",
  fontWeight: 700,
};

const MENU_EMPTY_DIVIDER_STYLE: CSSProperties = {
  margin: "10px 5px",
  borderTop: "1px solid var(--site-border-secondary)",
  minHeight: "10px",
};

const MENU_ITEM_STYLE: CSSProperties = {
  backgroundColor: "var(--site-surface-secondary)",
  border: "1px solid var(--site-border-secondary)",
  borderRadius: 0,
  margin: "0 5px",
  padding: "10px 12px",
  boxShadow: "0 8px 14px rgba(80, 108, 138, 0.08)",
  cursor: "pointer",
};

const MENU_LINK_STYLE: CSSProperties = {
  color: "var(--site-link)",
  fontWeight: 700,
  fontSize: "0.95rem",
  textDecoration: "none",
  display: "inline-block",
  width: "100%",
  cursor: "pointer",
};

const MENU_TEXT_STYLE: CSSProperties = {
  color: "var(--site-text-primary)",
  fontWeight: 700,
  fontSize: "0.95rem",
  cursor: "pointer",
};

const COMPANY_HEADER_PANEL_STYLE: CSSProperties = {
  backgroundColor: "var(--site-surface-secondary)",
  border: "1px solid var(--site-border-primary)",
  borderRadius: "12px",
  padding: "12px 14px",
};

const TEMPLATE_MENU: MenuItem[] = [
  { label: "Dashboard overview", href: "/dashboard" },
  { label: "Email templates", href: "/dashboard/templates", isCurrent: true },
];

const BASE_SETTINGS_MENU: SettingsMenuItem[] = [
  { label: "Account info", href: "/account_info" },
  { label: "My Personalized Message", isComingSoon: true },
];

const MANAGER_SETTINGS_ADDITIONS: SettingsMenuItem[] = [{ label: "Manager analytics", isComingSoon: true }];
const ADMIN_SETTINGS_ADDITIONS: SettingsMenuItem[] = [{ label: "Team invites", href: "/dashboard/team" }];
const OWNER_SETTINGS_ADDITIONS: SettingsMenuItem[] = [{ label: "Ownership controls", isComingSoon: true }];

function toRoleAccessHeading(role: CompanyRole) {
  const lower = role.toLowerCase();
  return `${lower[0].toUpperCase()}${lower.slice(1)} Access`;
}

function getSettingsMenu(role: CompanyRole) {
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

async function signOutAction() {
  "use server";
  await signOut({ returnTo: "/" });
}

export default async function DashboardEmailTemplatesPage() {
  const { user } = await withAuth({ ensureSignedIn: true });
  const membership = await prisma.member.findFirst({
    where: {
      userId: user.id,
      status: "ACTIVE",
    },
    include: {
      company: true,
    },
  });

  if (!membership) {
    redirect("/onboarding/company");
  }

  const userRole = membership.role as CompanyRole;
  const menuPrimaryHeading =
    user.firstName?.trim() ||
    membership.name.split(" ").filter(Boolean)[0] ||
    "Menu";
  const settingsMenu = getSettingsMenu(userRole);

  const navigation = (
    <div style={MENU_COLUMN_STYLE}>
      <div style={MENU_EMPTY_DIVIDER_STYLE} aria-hidden />
      <div style={MENU_HEADER_PANEL_STYLE}>
        <h2 style={MENU_H2_STYLE}>{menuPrimaryHeading}</h2>
        <h3 style={MENU_H3_STYLE}>{toRoleAccessHeading(userRole)}</h3>
      </div>

      {TEMPLATE_MENU.map((item) => (
        <div key={item.label} style={MENU_ITEM_STYLE} className="dashboard-menu-item">
          {item.href && !item.isCurrent ? (
            <Link href={item.href} style={MENU_LINK_STYLE} className="dashboard-menu-link">
              {item.label}
            </Link>
          ) : (
            <SpaceBetween direction="horizontal" size="xs" alignItems="center">
              <span style={MENU_TEXT_STYLE} className="dashboard-menu-label">
                {item.label}
              </span>
              {item.isCurrent ? <Badge color="grey">Current</Badge> : null}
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

  return (
    <DashboardShell navigation={navigation}>
      <ContentLayout
        header={
          <div style={COMPANY_HEADER_PANEL_STYLE}>
            <Header
              variant="h1"
              description={`Drag-and-drop scaffold for SendGrid-compatible email composition`}
            >
              Email Template Builder
            </Header>
          </div>
        }
      >
        <SpaceBetween size="l">
          <Container>
            <EmailTemplateBuilder />
          </Container>

          <Container header={<Header variant="h2">Scaffold Notes</Header>}>
            <SpaceBetween size="s">
              <Box>
                This is a scaffold focused on email only: draggable blocks, image-fit behavior, clickable icons/buttons,
                and 2-column container rows.
              </Box>
              <Box>
                Button settings include text, href, color, and radius. Images render at full parent width so column
                images inherit their container size.
              </Box>
              <Box>
                Next step is wiring persisted templates and publishing to SendGrid Dynamic Templates (`template_id` +
                `dynamic_template_data`).
              </Box>
            </SpaceBetween>
          </Container>
        </SpaceBetween>
      </ContentLayout>
    </DashboardShell>
  );
}
