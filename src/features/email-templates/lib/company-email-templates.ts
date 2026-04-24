import { EMAIL_TEMPLATE_PRESETS, type EmailTemplatePreset } from "@/lib/email-template-presets";
import { prisma } from "@/lib/prisma";
import { normalizePersistedEmailTemplate } from "./custom-template-records";

export async function listCompanyEmailTemplates(companyId: string): Promise<EmailTemplatePreset[]> {
  const records = await prisma.emailTemplate.findMany({
    where: {
      companyId,
    },
    orderBy: [{ updatedAt: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      name: true,
      blocks: true,
      footerRegion: true,
    },
  });

  return records
    .map((record) => normalizePersistedEmailTemplate(record))
    .filter((template): template is EmailTemplatePreset => Boolean(template));
}

export async function listAvailableEmailTemplates(companyId: string): Promise<EmailTemplatePreset[]> {
  return [...EMAIL_TEMPLATE_PRESETS, ...(await listCompanyEmailTemplates(companyId))];
}
