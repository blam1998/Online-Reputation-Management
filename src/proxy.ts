import { authkitProxy } from "@workos-inc/authkit-nextjs";
import { NextFetchEvent, NextRequest } from "next/server";

const authkit = authkitProxy({
  middlewareAuth: {
    enabled: true,
    unauthenticatedPaths: ["/", "/invite/:path*", "/auth/callback"],
  },
  signUpPaths: ["/onboarding/company", "/invite/:path*"],
});

export default async function proxy(request: NextRequest, event: NextFetchEvent) {
  return authkit(request, event);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
