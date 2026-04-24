import { withAuth } from "@workos-inc/authkit-nextjs";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { CompanyRole } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";

export const getRequiredAppUser = cache(async () => {
  const { user } = await withAuth({ ensureSignedIn: true });
  return user;
});

export const getRequiredDashboardContext = cache(async () => {
  const user = await getRequiredAppUser();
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

  return {
    user,
    membership,
    userRole: membership.role as CompanyRole,
  };
});
