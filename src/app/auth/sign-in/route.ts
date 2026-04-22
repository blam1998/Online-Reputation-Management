import { getSignInUrl } from "@workos-inc/authkit-nextjs";
import { NextRequest, NextResponse } from "next/server";

function normalizeReturnPathname(raw: string | null) {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/dashboard";
  }

  return raw;
}

export async function GET(request: NextRequest) {
  const returnTo = normalizeReturnPathname(request.nextUrl.searchParams.get("returnTo"));
  const loginHint = request.nextUrl.searchParams.get("loginHint") ?? undefined;

  const signInUrl = await getSignInUrl({
    returnTo,
    ...(loginHint ? { loginHint } : {}),
  });

  return NextResponse.redirect(signInUrl);
}
