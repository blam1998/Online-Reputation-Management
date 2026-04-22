import { Box, Button, Container, ContentLayout, Header, SpaceBetween, StatusIndicator, Table } from "@cloudscape-design/components";
import { withAuth } from "@workos-inc/authkit-nextjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { CompanyRole } from "@/generated/prisma/enums";
import { createInvitationToken, getInvitePath } from "@/lib/invitations";
import { prisma } from "@/lib/prisma";
import { InviteEmployeeForm } from "./invite-employee-form";

const MANAGER_ROLES = new Set<CompanyRole>(["OWNER", "ADMIN"]);
const INVITABLE_ROLES = ["ADMIN", "MANAGER", "EMPLOYEE"] as const satisfies readonly CompanyRole[];

function parseInvitableRole(rawRole: string): CompanyRole {
  return INVITABLE_ROLES.find((role) => role === rawRole) ?? "EMPLOYEE";
}

async function inviteEmployee(formData: FormData) {
  "use server";

  const { user } = await withAuth({ ensureSignedIn: true });
  const membership = await prisma.member.findFirst({
    where: {
      userId: user.id,
      status: "ACTIVE",
    },
    select: {
      companyId: true,
      role: true,
    },
  });

  if (!membership) {
    redirect("/onboarding/company");
  }

  if (!MANAGER_ROLES.has(membership.role)) {
    redirect("/dashboard/team");
  }

  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();

  const rawRole = String(formData.get("role") ?? "EMPLOYEE")
    .trim()
    .toUpperCase();
  const role = parseInvitableRole(rawRole);

  if (!email) {
    redirect("/dashboard/team");
  }

  const existingMember = await prisma.member.findFirst({
    where: {
      companyId: membership.companyId,
      email,
      status: "ACTIVE",
    },
    select: { id: true },
  });

  if (existingMember) {
    redirect("/dashboard/team");
  }

  await prisma.invitation.create({
    data: {
      companyId: membership.companyId,
      email,
      role,
      token: createInvitationToken(),
      invitedByUserId: user.id,
      expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7),
      status: "PENDING",
    },
  });

  revalidatePath("/dashboard/team");
  redirect("/dashboard/team");
}

export default async function TeamPage() {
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

  const invitations = await prisma.invitation.findMany({
    where: {
      companyId: membership.companyId,
      status: "PENDING",
      expiresAt: {
        gt: new Date(),
      },
    },
    orderBy: {
      createdAt: "desc",
    },
    take: 20,
  });

  const canInvite = MANAGER_ROLES.has(membership.role);
  const invitationRows = invitations.map((invite) => ({
    id: invite.id,
    email: invite.email,
    role: invite.role,
    expires: invite.expiresAt.toLocaleDateString(),
    link: getInvitePath(invite.token),
  }));

  return (
    <ContentLayout
      header={
        <Header
          variant="h1"
          description="Send invite links to employees. Employees can join your dashboard after invite acceptance."
          actions={<Button href="/dashboard">Back to dashboard</Button>}
        >
          {membership.company.name} invites
        </Header>
      }
    >
      <SpaceBetween size="l">
        <Container header={<Header variant="h2">Invite employee</Header>}>
          {canInvite ? (
            <InviteEmployeeForm action={inviteEmployee} roles={INVITABLE_ROLES} />
          ) : (
            <StatusIndicator type="warning">
              Your role is <strong>{membership.role}</strong>. Ask an owner/admin to invite or manage team members.
            </StatusIndicator>
          )}
        </Container>

        <Container header={<Header variant="h2">Open invitations</Header>}>
          <Table
            items={invitationRows}
            columnDefinitions={[
              { id: "email", header: "Email", cell: (item) => item.email },
              { id: "role", header: "Role", cell: (item) => item.role },
              { id: "expires", header: "Expires", cell: (item) => item.expires },
              {
                id: "link",
                header: "Link",
                cell: (item) => (
                  <Button href={item.link} variant="inline-link">
                    {item.link}
                  </Button>
                ),
              },
            ]}
            trackBy="id"
            empty={<Box>No active invites yet.</Box>}
            variant="embedded"
          />
        </Container>
      </SpaceBetween>
    </ContentLayout>
  );
}
