import {
  Box,
  Button,
  ColumnLayout,
  Container,
  ContentLayout,
  Header,
  SpaceBetween,
  StatusIndicator,
} from "@cloudscape-design/components";
import type { CSSProperties } from "react";
import type { CompanyRole } from "@/generated/prisma/enums";
import { getRequiredDashboardContext } from "@/lib/app-session";
import { prisma } from "@/lib/prisma";
import { ReviewRangeForm } from "./review-range-form";

type DashboardSearchParams = Record<string, string | string[] | undefined>;

interface DashboardPageProps {
  searchParams?: Promise<DashboardSearchParams> | DashboardSearchParams;
}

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

const TEAM_MANAGE_ROLES = new Set<CompanyRole>(["OWNER", "ADMIN"]);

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

  const { user, membership, userRole } = await getRequiredDashboardContext();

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

  return (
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
          {TEAM_MANAGE_ROLES.has(userRole) ? (
            <Button href="/dashboard/team" variant="primary">
              Manage team invites
            </Button>
          ) : null}
          <Button href="/">Back to home</Button>
        </SpaceBetween>
      </SpaceBetween>
    </ContentLayout>
  );
}
