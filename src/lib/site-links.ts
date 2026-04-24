export function getMarketingLinks() {
  const authConfigured =
    !!process.env.WORKOS_CLIENT_ID &&
    !!process.env.WORKOS_API_KEY &&
    !!process.env.WORKOS_COOKIE_PASSWORD &&
    !!process.env.NEXT_PUBLIC_WORKOS_REDIRECT_URI;

  return {
    authConfigured,
    blogUrl: "/blog",
    homeUrl: "/",
    signInUrl: authConfigured
      ? `/auth/sign-in?${new URLSearchParams({
          returnTo: "/dashboard",
        }).toString()}`
      : undefined,
    signUpUrl: authConfigured
      ? `/auth/sign-up?${new URLSearchParams({
          returnTo: "/onboarding/company",
          state: JSON.stringify({ intent: "create-company" }),
        }).toString()}`
      : undefined,
  };
}
