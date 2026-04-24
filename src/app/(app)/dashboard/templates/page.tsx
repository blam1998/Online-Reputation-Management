import { Box, Container, ContentLayout, Header, SpaceBetween } from "@cloudscape-design/components";
import type { CSSProperties } from "react";
import { listCompanyEmailTemplates } from "@/features/email-templates/lib/company-email-templates";
import { getRequiredDashboardContext } from "@/lib/app-session";
import { EmailTemplateBuilder } from "./email-template-builder";

const COMPANY_HEADER_PANEL_STYLE: CSSProperties = {
  backgroundColor: "var(--site-surface-secondary)",
  border: "1px solid var(--site-border-primary)",
  borderRadius: "12px",
  padding: "12px 14px",
};

export default async function DashboardEmailTemplatesPage() {
  const { membership } = await getRequiredDashboardContext();
  const companyTemplates = await listCompanyEmailTemplates(membership.companyId);

  return (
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
          <EmailTemplateBuilder initialCustomTemplates={companyTemplates} />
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
              Saved templates now live in the database and are scoped to your company. Next step is publishing
              selected layouts to SendGrid Dynamic Templates (`template_id` + `dynamic_template_data`).
            </Box>
          </SpaceBetween>
        </Container>
      </SpaceBetween>
    </ContentLayout>
  );
}
