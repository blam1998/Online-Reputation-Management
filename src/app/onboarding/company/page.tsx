import { Box, Container, ContentLayout, Header } from "@cloudscape-design/components";
import { withAuth } from "@workos-inc/authkit-nextjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createUniqueCompanySlug, getActiveMemberForUser } from "@/lib/company";
import { deriveMemberName } from "@/lib/member-name";
import { prisma } from "@/lib/prisma";
import { CompanyOnboardingForm } from "./company-onboarding-form";

async function createCompany(formData: FormData) {
  "use server";

  const { user } = await withAuth({ ensureSignedIn: true });
  const companyName = String(formData.get("companyName") ?? "").trim();

  if (!companyName) {
    redirect("/onboarding/company");
  }

  if (!user.email) {
    redirect("/onboarding/company");
  }

  const existingMembership = await prisma.member.findFirst({
    where: { userId: user.id, status: "ACTIVE" },
    select: { companyId: true },
  });

  if (existingMembership) {
    redirect("/dashboard");
  }

  const companySlug = await createUniqueCompanySlug(companyName);

  await prisma.company.create({
    data: {
      name: companyName,
      slug: companySlug,
      ownerUserId: user.id,
      members: {
        create: {
          userId: user.id,
          email: user.email.toLowerCase(),
          name: deriveMemberName({
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
          }),
          firstName: user.firstName ?? null,
          lastName: user.lastName ?? null,
          role: "OWNER",
          status: "ACTIVE",
        },
      },
    },
  });

  revalidatePath("/dashboard");
  redirect("/dashboard");
}

export default async function CompanyOnboardingPage() {
  const { user } = await withAuth({ ensureSignedIn: true });
  const activeMembership = await getActiveMemberForUser(user.id);

  if (activeMembership) {
    redirect("/dashboard");
  }

  return (
    <ContentLayout>
      <Container
        header={
          <Header
            variant="h1"
            description="Your company account becomes the root for users, roles, invites, and future dashboard data."
          >
            Create your company workspace
          </Header>
        }
      >
        <Box variant="small" color="text-body-secondary" padding={{ bottom: "m" }}>
          Step 1 of 2
        </Box>
        <CompanyOnboardingForm action={createCompany} />
      </Container>
    </ContentLayout>
  );
}
