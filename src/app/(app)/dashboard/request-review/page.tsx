import {
  Box,
  Container,
  ContentLayout,
  Header,
  SpaceBetween,
} from "@cloudscape-design/components";
import type { CSSProperties } from "react";
import { listAvailableEmailTemplates, listCompanyEmailTemplates } from "@/features/email-templates/lib/company-email-templates";
import { getRequiredDashboardContext } from "@/lib/app-session";
import {
  DEFAULT_EMAIL_TEMPLATE_ID,
  EMAIL_TEMPLATE_PRESETS,
} from "@/lib/email-template-presets";
import { RequestReviewForm } from "./request-review-form";

const COMPANY_HEADER_PANEL_STYLE: CSSProperties = {
  backgroundColor: "var(--site-surface-secondary)",
  border: "1px solid var(--site-border-primary)",
  borderRadius: "12px",
  padding: "12px 14px",
};

const TEMPLATE_CARD_STYLE: CSSProperties = {
  backgroundColor: "var(--site-surface-primary)",
  border: "1px solid var(--site-border-secondary)",
  borderRadius: "10px",
  padding: "10px 12px",
};

export default async function DashboardRequestReviewPage() {
  const { membership } = await getRequiredDashboardContext();
  const [companyTemplates, availableTemplates] = await Promise.all([
    listCompanyEmailTemplates(membership.companyId),
    listAvailableEmailTemplates(membership.companyId),
  ]);

  return (
    <ContentLayout
      header={
        <div style={COMPANY_HEADER_PANEL_STYLE}>
          <Header
            variant="h1"
            description="Pick a default or company email template and queue a review request with dynamic placeholders."
          >
            Request Review
          </Header>
        </div>
      }
    >
      <SpaceBetween size="l">
        <Container header={<Header variant="h2">Review Request Composer</Header>}>
          <RequestReviewForm
            templates={availableTemplates}
            defaultTemplateId={DEFAULT_EMAIL_TEMPLATE_ID}
          />
        </Container>

        <Container header={<Header variant="h2">Available Templates</Header>}>
          <SpaceBetween size="s">
            <div style={{ color: "var(--site-text-heading)", fontWeight: 800 }}>Default templates</div>
            {EMAIL_TEMPLATE_PRESETS.map((template) => (
              <div key={template.id} style={TEMPLATE_CARD_STYLE}>
                <div style={{ color: "var(--site-text-heading)", fontWeight: 700, marginBottom: "4px" }}>
                  {template.name}
                </div>
                <Box color="text-body-secondary" fontSize="body-s">
                  {template.blocks.length} blocks
                </Box>
              </div>
            ))}

            <div style={{ color: "var(--site-text-heading)", fontWeight: 800, marginTop: "6px" }}>
              Company templates
            </div>
            {companyTemplates.length > 0 ? (
              companyTemplates.map((template) => (
                <div key={template.id} style={TEMPLATE_CARD_STYLE}>
                  <div style={{ color: "var(--site-text-heading)", fontWeight: 700, marginBottom: "4px" }}>
                    {template.name}
                  </div>
                  <Box color="text-body-secondary" fontSize="body-s">
                    {template.blocks.length} blocks
                  </Box>
                </div>
              ))
            ) : (
              <Box color="text-body-secondary" fontSize="body-s">
                No company templates saved yet.
              </Box>
            )}
          </SpaceBetween>
        </Container>
      </SpaceBetween>
    </ContentLayout>
  );
}
