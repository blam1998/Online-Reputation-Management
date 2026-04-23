import {
  Badge,
  Box,
  Button,
  ColumnLayout,
  Container,
  ContentLayout,
  Header,
  SpaceBetween,
  StatusIndicator,
} from "@cloudscape-design/components";
import { signOut, withAuth } from "@workos-inc/authkit-nextjs";
import { redirect } from "next/navigation";
import type { CSSProperties } from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { DashboardShell } from "./dashboard-shell";
import { ReviewRangeForm } from "./review-range-form";
import { SettingsMenuModal, type SettingsMenuItem } from "./settings-menu-modal";

type CompanyRole = "OWNER" | "ADMIN" | "MANAGER" | "EMPLOYEE";

type DashboardSearchParams = Record<string, string | string[] | undefined>;

type MenuItem = {
  label: string;
  href?: string;
  isComingSoon?: boolean;
};

interface DashboardPageProps {
  searchParams?: Promise<DashboardSearchParams> | DashboardSearchParams;
}

const ROLE_RANK: Record<CompanyRole, number> = {
  EMPLOYEE: 0,
  MANAGER: 1,
  ADMIN: 2,
  OWNER: 3,
};

const MENU_SUB_ITEM_STYLE: CSSProperties = {
  backgroundColor: "var(--site-surface-secondary)",
  border: "1px solid var(--site-border-secondary)",
  borderRadius: 0,
  margin: "0 5px",
  padding: "10px 12px",
  boxShadow: "0 8px 14px rgba(80, 108, 138, 0.08)",
  cursor: "pointer",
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

const METRIC_CARD_STYLE: CSSProperties = {
  backgroundColor: "var(--site-surface-primary)",
  border: "1px solid var(--site-border-secondary)",
  borderRadius: "14px",
  padding: "14px 16px",
};

const METRIC_LABEL_STYLE: CSSProperties = {
  color: "var(--site-text-secondary)",
  fontSize: "0.85rem",
  fontWeight: 600,
};

const METRIC_VALUE_STYLE: CSSProperties = {
  color: "var(--site-text-primary)",
};

const EMPLOYEE_MENU: MenuItem[] = [
  { label: "Email templates", href: "/dashboard/templates" },
  { label: "My review", isComingSoon: true },
  { label: "Request review", isComingSoon: true },
  { label: "Company reviews", isComingSoon: true },
];

const BASE_SETTINGS_MENU: SettingsMenuItem[] = [
  { label: "Account info", href: "/account_info" },
  { label: "My Personalized Message", isComingSoon: true },
];

const MANAGER_SETTINGS_ADDITIONS: SettingsMenuItem[] = [{ label: "Manager analytics", isComingSoon: true }];
const ADMIN_SETTINGS_ADDITIONS: SettingsMenuItem[] = [{ label: "Team invites", href: "/dashboard/team" }];
const OWNER_SETTINGS_ADDITIONS: SettingsMenuItem[] = [{ label: "Ownership controls", isComingSoon: true }];

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function parseDateInput(value?: string) {
  if (!value) {
    return null;
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function toInputDate(value: Date) {
  return value.toISOString().slice(0, 10);
}

function toPercent(part: number, total: number) {
  if (total <= 0) {
    return "0.0%";
  }

  return `${((part / total) * 100).toFixed(1)}%`;
}

function toRoleAccessHeading(role: CompanyRole) {
  const lower = role.toLowerCase();
  return `${lower[0].toUpperCase()}${lower.slice(1)} Access`;
}

function getRoleMenu() {
  return EMPLOYEE_MENU;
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

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const query = await Promise.resolve(searchParams ?? {});
  const today = new Date();
  const defaultEnd = toInputDate(today);
  const defaultStartDate = new Date(today);
  defaultStartDate.setDate(defaultStartDate.getDate() - 29);
  const defaultStart = toInputDate(defaultStartDate);

  const requestedStart = firstValue(query.start) ?? defaultStart;
  const requestedEnd = firstValue(query.end) ?? defaultEnd;
  const parsedStart = parseDateInput(requestedStart) ?? parseDateInput(defaultStart) ?? today;
  const parsedEnd = parseDateInput(requestedEnd) ?? parseDateInput(defaultEnd) ?? today;

  const rangeStartDate = parsedStart <= parsedEnd ? parsedStart : parsedEnd;
  const rangeEndDate = parsedStart <= parsedEnd ? parsedEnd : parsedStart;
  const rangeStartValue = toInputDate(rangeStartDate);
  const rangeEndValue = toInputDate(rangeEndDate);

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
  const roleMenu = getRoleMenu();
  const settingsMenu = getSettingsMenu(userRole);

  const [memberCount, pendingInvites] = await Promise.all([
    prisma.member.count({
      where: {
        companyId: membership.companyId,
        status: "ACTIVE",
      },
    }),
    prisma.invitation.count({
      where: {
        companyId: membership.companyId,
        status: "PENDING",
        expiresAt: {
          gt: new Date(),
        },
      },
    }),
  ]);

  const reviewMetrics = {
    sent: 0,
    opened: 0,
    uniqueClicks: 0,
  };
  const openRate = toPercent(reviewMetrics.opened, reviewMetrics.sent);
  const clickRate = toPercent(reviewMetrics.uniqueClicks, reviewMetrics.sent);
  const menuPrimaryHeading =
    user.firstName?.trim() ||
    membership.name.split(" ").filter(Boolean)[0] ||
    "Menu";

  const navigation = (
    <div style={MENU_COLUMN_STYLE}>
      <div style={MENU_EMPTY_DIVIDER_STYLE} aria-hidden />
      <div style={MENU_HEADER_PANEL_STYLE}>
        <h2 style={MENU_H2_STYLE}>{menuPrimaryHeading}</h2>
        <h3 style={MENU_H3_STYLE}>{toRoleAccessHeading(membership.role as CompanyRole)}</h3>
      </div>
      {roleMenu.map((item) => (
        <div key={`menu-${item.label}`} style={MENU_SUB_ITEM_STYLE} className="dashboard-menu-item">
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

  return (
    <DashboardShell navigation={navigation}>
      <ContentLayout
        header={
          <div style={COMPANY_HEADER_PANEL_STYLE}>
            <Header
              variant="h1"
              description={`Signed in as ${user.email ?? "unknown"} - Role: ${membership.role}`}
            >
              {membership.company.name}
            </Header>
          </div>
        }
      >
        <SpaceBetween size="l">
          <Container header={<Header variant="h2">Team snapshot</Header>}>
            <Box padding="s">
              <ColumnLayout columns={2}>
                <div style={METRIC_CARD_STYLE}>
                  <SpaceBetween size="xxs">
                    <div style={METRIC_LABEL_STYLE}>
                      Active members
                    </div>
                    <div style={METRIC_VALUE_STYLE}>
                      <Box variant="awsui-value-large">{memberCount}</Box>
                    </div>
                  </SpaceBetween>
                </div>
                <div style={METRIC_CARD_STYLE}>
                  <SpaceBetween size="xxs">
                    <div style={METRIC_LABEL_STYLE}>
                      Pending invites
                    </div>
                    <div style={METRIC_VALUE_STYLE}>
                      <Box variant="awsui-value-large">{pendingInvites}</Box>
                    </div>
                  </SpaceBetween>
                </div>
              </ColumnLayout>
            </Box>
          </Container>

          <Container header={<Header variant="h2">Review metrics</Header>}>
            <SpaceBetween size="l">
              <ReviewRangeForm startDate={rangeStartValue} endDate={rangeEndValue} />
              <Box color="text-body-secondary" fontSize="body-s">
                Filtered from {rangeStartValue} to {rangeEndValue}
              </Box>

              <Box padding="s">
                <ColumnLayout columns={3}>
                  <div style={METRIC_CARD_STYLE}>
                    <SpaceBetween size="xxs">
                      <div style={METRIC_LABEL_STYLE}>
                        Reviews sent
                      </div>
                      <div style={METRIC_VALUE_STYLE}>
                        <Box variant="awsui-value-large">{reviewMetrics.sent}</Box>
                      </div>
                    </SpaceBetween>
                  </div>
                  <div style={METRIC_CARD_STYLE}>
                    <SpaceBetween size="xxs">
                      <div style={METRIC_LABEL_STYLE}>
                        Reviews opened
                      </div>
                      <div style={METRIC_VALUE_STYLE}>
                        <Box variant="awsui-value-large">{reviewMetrics.opened}</Box>
                      </div>
                    </SpaceBetween>
                  </div>
                  <div style={METRIC_CARD_STYLE}>
                    <SpaceBetween size="xxs">
                      <div style={METRIC_LABEL_STYLE}>
                        Unique review clicks
                      </div>
                      <div style={METRIC_VALUE_STYLE}>
                        <Box variant="awsui-value-large">{reviewMetrics.uniqueClicks}</Box>
                      </div>
                    </SpaceBetween>
                  </div>
                  <div style={METRIC_CARD_STYLE}>
                    <SpaceBetween size="xxs">
                      <div style={METRIC_LABEL_STYLE}>
                        Open rate
                      </div>
                      <div style={METRIC_VALUE_STYLE}>
                        <Box variant="awsui-value-large">{openRate}</Box>
                      </div>
                    </SpaceBetween>
                  </div>
                  <div style={METRIC_CARD_STYLE}>
                    <SpaceBetween size="xxs">
                      <div style={METRIC_LABEL_STYLE}>
                        Click rate
                      </div>
                      <div style={METRIC_VALUE_STYLE}>
                        <Box variant="awsui-value-large">{clickRate}</Box>
                      </div>
                    </SpaceBetween>
                  </div>
                </ColumnLayout>
              </Box>

              <StatusIndicator type="info">
                Review event tracking UI is wired with date filtering, but metric data persistence is not connected yet.
              </StatusIndicator>
            </SpaceBetween>
          </Container>

          <SpaceBetween direction="horizontal" size="xs">
            {ROLE_RANK[userRole] >= ROLE_RANK.ADMIN ? (
              <Button href="/dashboard/team" variant="primary">
                Manage team invites
              </Button>
            ) : null}
            <Button href="/">Back to home</Button>
          </SpaceBetween>
        </SpaceBetween>
      </ContentLayout>
    </DashboardShell>
  );
}
