"use server";

import { withAuth } from "@workos-inc/authkit-nextjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@/generated/prisma/client";
import type { EmailTemplatePreset } from "@/lib/email-template-presets";
import { prisma } from "@/lib/prisma";
import {
  normalizePersistedEmailTemplate,
  sanitizeCustomTemplateName,
} from "@/features/email-templates/lib/custom-template-records";

export interface SaveCompanyEmailTemplateInput {
  templateId?: string | null;
  name: string;
  blocks: unknown;
  footerRegion: unknown;
}

export interface SaveCompanyEmailTemplateResult {
  ok: boolean;
  error?: string;
  template?: EmailTemplatePreset;
}

export async function saveCompanyEmailTemplateAction(
  input: SaveCompanyEmailTemplateInput,
): Promise<SaveCompanyEmailTemplateResult> {
  const { user } = await withAuth({ ensureSignedIn: true });
  const membership = await prisma.member.findFirst({
    where: {
      userId: user.id,
      status: "ACTIVE",
    },
    select: {
      companyId: true,
    },
  });

  if (!membership) {
    redirect("/onboarding/company");
  }

  const templateId = typeof input.templateId === "string" ? input.templateId.trim() : "";
  const normalizedTemplate = normalizePersistedEmailTemplate({
    id: templateId || "pending_template_id",
    name: sanitizeCustomTemplateName(typeof input.name === "string" ? input.name : ""),
    blocks: input.blocks,
    footerRegion: input.footerRegion,
  });

  if (!normalizedTemplate) {
    return {
      ok: false,
      error: "Please enter a valid template name and try saving again.",
    };
  }

  const duplicateName = await prisma.emailTemplate.findFirst({
    where: {
      companyId: membership.companyId,
      name: {
        equals: normalizedTemplate.name,
        mode: "insensitive",
      },
      ...(templateId
        ? {
            NOT: {
              id: templateId,
            },
          }
        : {}),
    },
    select: {
      id: true,
    },
  });

  if (duplicateName) {
    return {
      ok: false,
      error: "That saved template name is already in use.",
    };
  }

  try {
    const existingTemplate = templateId
      ? await prisma.emailTemplate.findFirst({
          where: {
            id: templateId,
            companyId: membership.companyId,
          },
          select: {
            id: true,
          },
        })
      : null;

    if (templateId && !existingTemplate) {
      return {
        ok: false,
        error: "That template is no longer available. Reload and try again.",
      };
    }

    const savedRecord = existingTemplate
      ? await prisma.emailTemplate.update({
          where: {
            id: existingTemplate.id,
          },
          data: {
            name: normalizedTemplate.name,
            blocks: normalizedTemplate.blocks as unknown as Prisma.InputJsonValue,
            footerRegion: normalizedTemplate.footerRegion as unknown as Prisma.InputJsonValue,
          },
          select: {
            id: true,
            name: true,
            blocks: true,
            footerRegion: true,
          },
        })
      : await prisma.emailTemplate.create({
        data: {
          companyId: membership.companyId,
          createdByUserId: user.id,
          name: normalizedTemplate.name,
          blocks: normalizedTemplate.blocks as unknown as Prisma.InputJsonValue,
          footerRegion: normalizedTemplate.footerRegion as unknown as Prisma.InputJsonValue,
        },
          select: {
            id: true,
            name: true,
            blocks: true,
            footerRegion: true,
          },
        });

    const savedTemplate = normalizePersistedEmailTemplate(savedRecord);
    if (!savedTemplate) {
      return {
        ok: false,
        error: "Template saved, but the returned payload could not be read.",
      };
    }

    revalidatePath("/dashboard/templates");
    revalidatePath("/dashboard/request-review");

    return {
      ok: true,
      template: savedTemplate,
    };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return {
        ok: false,
        error: "That saved template name is already in use.",
      };
    }

    return {
      ok: false,
      error: "Could not save this template right now. Please try again.",
    };
  }
}
