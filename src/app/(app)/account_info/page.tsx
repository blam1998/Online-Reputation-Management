import { Box, Button, Container, ContentLayout, Header, SpaceBetween, Table } from "@cloudscape-design/components";
import { withAuth } from "@workos-inc/authkit-nextjs";
import { prisma } from "@/lib/prisma";

export default async function AccountInfoPage() {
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

  const details = [
    { field: "Name", value: membership?.name ?? "Unknown User" },
    { field: "Email", value: user.email ?? "Not available" },
    { field: "First name", value: user.firstName ?? "Not set" },
    { field: "Last name", value: user.lastName ?? "Not set" },
    { field: "Role", value: membership?.role ?? "No active role" },
    { field: "Company", value: membership?.company.name ?? "No active company" },
  ];

  return (
    <ContentLayout
      header={
        <Header variant="h1" description="View your profile and current company membership details.">
          Account info
        </Header>
      }
    >
      <SpaceBetween size="l">
        <Container>
          <Table
            items={details}
            columnDefinitions={[
              {
                id: "field",
                header: "Field",
                cell: (item) => <Box variant="awsui-key-label">{item.field}</Box>,
              },
              {
                id: "value",
                header: "Value",
                cell: (item) => item.value,
              },
            ]}
            variant="embedded"
            empty={<Box>No account details found.</Box>}
          />
        </Container>
        <SpaceBetween direction="horizontal" size="xs">
          <Button href="/dashboard">Back to dashboard</Button>
        </SpaceBetween>
      </SpaceBetween>
    </ContentLayout>
  );
}
