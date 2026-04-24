import { getRequiredAppUser } from "@/lib/app-session";

interface AuthenticatedAppLayoutProps {
  children: React.ReactNode;
}

export default async function AuthenticatedAppLayout({ children }: AuthenticatedAppLayoutProps) {
  await getRequiredAppUser();
  return children;
}
