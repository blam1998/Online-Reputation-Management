import { authkitProxy } from "@workos-inc/authkit-nextjs";
import { NextFetchEvent, NextRequest } from "next/server";

const authkit = authkitProxy({
  // Keep this to route users toward sign-up when they hit onboarding/invite flows.
  signUpPaths: ["/onboarding/company", "/invite/:path*"],
});

export default async function proxy(request: NextRequest, event: NextFetchEvent) {
  return authkit(request, event);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
