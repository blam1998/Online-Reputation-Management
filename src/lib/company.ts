import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/slugs";

export async function getActiveMemberForUser(userId: string) {
  return prisma.member.findFirst({
    where: {
      userId,
      status: "ACTIVE",
    },
    include: {
      company: true,
    },
  });
}

export async function createUniqueCompanySlug(companyName: string) {
  const normalized = slugify(companyName) || "company";
  let slug = normalized;
  let suffix = 1;

  while (await prisma.company.findUnique({ where: { slug }, select: { id: true } })) {
    slug = `${normalized}-${suffix}`;
    suffix += 1;
  }

  return slug;
}
