import { getSignUpUrl } from "@workos-inc/authkit-nextjs";
import { NextRequest, NextResponse } from "next/server";

function normalizeReturnPathname(raw: string | null) {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/onboarding/company";
  }

  return raw;
}

export async function GET(request: NextRequest) {
  const returnTo = normalizeReturnPathname(request.nextUrl.searchParams.get("returnTo"));
  const loginHint = request.nextUrl.searchParams.get("loginHint") ?? undefined;
  const state = request.nextUrl.searchParams.get("state") ?? undefined;

  const signUpUrl = await getSignUpUrl({
    returnTo,
    ...(loginHint ? { loginHint } : {}),
    ...(state ? { state } : {}),
  });

  return NextResponse.redirect(signUpUrl);
}
