import { Box, Button, Container, ContentLayout, Header, SpaceBetween, StatusIndicator } from "@cloudscape-design/components";
import { withAuth } from "@workos-inc/authkit-nextjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { deriveMemberName } from "@/lib/member-name";
import { prisma } from "@/lib/prisma";

interface InvitePageProps {
  params: Promise<{ token: string }> | { token: string };
}

function normalizeEmail(value?: string | null) {
  return value?.trim().toLowerCase() ?? "";
}

interface InviteStatePanelProps {
  title: string;
  description: React.ReactNode;
  eyebrow?: string;
  actions: React.ReactNode;
}

function InviteStatePanel({ title, description, eyebrow, actions }: InviteStatePanelProps) {
  return (
    <ContentLayout
      header={
        <Header variant="h1" description={typeof description === "string" ? description : undefined}>
          {title}
        </Header>
      }
    >
      <Container>
        <SpaceBetween size="l">
          {eyebrow ? (
            <Box variant="small" color="text-body-secondary">
              {eyebrow}
            </Box>
          ) : null}
          {typeof description === "string" ? null : description}
          <SpaceBetween direction="horizontal" size="xs">
            {actions}
          </SpaceBetween>
        </SpaceBetween>
      </Container>
    </ContentLayout>
  );
}

export default async function InviteTokenPage({ params }: InvitePageProps) {
  const { token } = await Promise.resolve(params);

  const activeInvitation = await prisma.invitation.findFirst({
    where: {
      token,
      status: "PENDING",
      expiresAt: {
        gt: new Date(),
      },
    },
    include: {
      company: true,
    },
  });

  const closedInvitation = activeInvitation
    ? null
    : await prisma.invitation.findUnique({
        where: { token },
        include: {
          company: true,
        },
      });

  if (!activeInvitation && !closedInvitation) {
    return (
      <InviteStatePanel
        title="Invite not found"
        description="This invite link is invalid. Ask your company admin for a fresh invitation."
        actions={<Button href="/">Return home</Button>}
      />
    );
  }

  const invitation = activeInvitation ?? closedInvitation;

  if (!invitation) {
    return (
      <InviteStatePanel
        title="Invite unavailable"
        description="Unable to load this invitation."
        actions={<Button href="/">Return home</Button>}
      />
    );
  }

  const { user } = await withAuth();

  async function acceptInvite() {
    "use server";

    const { user: currentUser } = await withAuth({ ensureSignedIn: true });
    const freshInvite = await prisma.invitation.findFirst({
      where: {
        token,
        status: "PENDING",
        expiresAt: {
          gt: new Date(),
        },
      },
    });

    if (!freshInvite) {
      redirect(`/invite/${token}`);
    }

    const inviteEmail = normalizeEmail(freshInvite.email);
    const userEmail = normalizeEmail(currentUser.email);

    if (!userEmail || inviteEmail !== userEmail) {
      redirect(`/invite/${token}`);
    }

    await prisma.$transaction(async (tx) => {
      await tx.member.upsert({
        where: {
          companyId_userId: {
            companyId: freshInvite.companyId,
            userId: currentUser.id,
          },
        },
        create: {
          companyId: freshInvite.companyId,
          userId: currentUser.id,
          email: userEmail,
          name: deriveMemberName({
            firstName: currentUser.firstName,
            lastName: currentUser.lastName,
            email: currentUser.email,
          }),
          firstName: currentUser.firstName ?? null,
          lastName: currentUser.lastName ?? null,
          role: freshInvite.role,
          status: "ACTIVE",
        },
        update: {
          email: userEmail,
          name: deriveMemberName({
            firstName: currentUser.firstName,
            lastName: currentUser.lastName,
            email: currentUser.email,
          }),
          firstName: currentUser.firstName ?? null,
          lastName: currentUser.lastName ?? null,
          role: freshInvite.role,
          status: "ACTIVE",
        },
      });

      await tx.invitation.update({
        where: { id: freshInvite.id },
        data: {
          status: "ACCEPTED",
          acceptedAt: new Date(),
        },
      });
    });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/team");
    redirect("/dashboard");
  }

  if (!activeInvitation) {
    return (
      <InviteStatePanel
        title="Invite closed"
        description={
          <Box variant="p">
            This invite is no longer active for <strong>{invitation.email}</strong>. Ask your admin for a new link.
          </Box>
        }
        eyebrow={`Invite to ${invitation.company.name}`}
        actions={<Button href="/">Return home</Button>}
      />
    );
  }

  if (!user) {
    const returnPathname = `/invite/${token}`;
    const signInUrl = `/auth/sign-in?${new URLSearchParams({
      returnTo: returnPathname,
      loginHint: invitation.email,
    }).toString()}`;
    const signUpUrl = `/auth/sign-up?${new URLSearchParams({
      returnTo: returnPathname,
      loginHint: invitation.email,
    }).toString()}`;

    return (
      <InviteStatePanel
        title={`Join as ${invitation.role.toLowerCase()}`}
        description={
          <SpaceBetween size="m">
            <StatusIndicator type="info">
              Sign in with <strong>{invitation.email}</strong> or create an account with that same email.
            </StatusIndicator>
          </SpaceBetween>
        }
        eyebrow={`Invite to ${invitation.company.name}`}
        actions={
          <>
            <Button href={signUpUrl} variant="primary">
              Create account
            </Button>
            <Button href={signInUrl}>Sign in</Button>
          </>
        }
      />
    );
  }

  const inviteEmail = normalizeEmail(invitation.email);
  const userEmail = normalizeEmail(user.email);

  if (inviteEmail !== userEmail) {
    return (
      <InviteStatePanel
        title="Email mismatch"
        description={
          <Box variant="p">
            This invite was sent to <strong>{invitation.email}</strong>, but you are signed in as{" "}
            <strong>{user.email}</strong>.
          </Box>
        }
        actions={<Button href="/">Return home</Button>}
      />
    );
  }

  return (
    <InviteStatePanel
      title="Accept your invite"
      description={
        <Box variant="p">
          You are about to join <strong>{invitation.company.name}</strong> as{" "}
          <strong>{invitation.role.toLowerCase()}</strong>.
        </Box>
      }
      eyebrow={`Invite to ${invitation.company.name}`}
      actions={
        <form action={acceptInvite}>
          <SpaceBetween direction="horizontal" size="xs">
            <Button variant="primary" formAction="submit">
              Accept and open dashboard
            </Button>
            <Button href="/">Not now</Button>
          </SpaceBetween>
        </form>
      }
    />
  );
}
