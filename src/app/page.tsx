import styles from "./page.module.css";

export default function Home() {
  const authConfigured =
    !!process.env.WORKOS_CLIENT_ID &&
    !!process.env.WORKOS_API_KEY &&
    !!process.env.WORKOS_COOKIE_PASSWORD &&
    !!process.env.NEXT_PUBLIC_WORKOS_REDIRECT_URI;

  const signInUrl = authConfigured
    ? `/auth/sign-in?${new URLSearchParams({
        returnTo: "/dashboard",
      }).toString()}`
    : undefined;

  const signUpUrl = authConfigured
    ? `/auth/sign-up?${new URLSearchParams({
        returnTo: "/onboarding/company",
        state: JSON.stringify({ intent: "create-company" }),
      }).toString()}`
    : undefined;

  return (
    <div className={styles.page}>
      <header className={styles.companyHeader}>
        <div className={styles.companyHeaderInner}>
          <div className={styles.brand}>Corgi Reviews</div>
          {authConfigured ? (
            <nav className={styles.navigationMenu} aria-label="Company header navigation">
              <a className={styles.secondary} href={signInUrl}>
                Sign in
              </a>
              <a className={styles.primary} href={signUpUrl}>
                Create company account
              </a>
            </nav>
          ) : null}
        </div>
      </header>

      <main className={styles.main}>
        <div className={styles.intro}>
          <p className={styles.eyebrow}>Review platform for teams</p>
          <h1>Grow your reputation with smart review workflows.</h1>
          <p>
            Corgi Reviews helps your company onboard team members, request customer reviews, and track
            engagement from one dashboard.
          </p>
        </div>
        {!authConfigured ? (
          <p className={styles.note}>
            Add WorkOS keys in <code>.env</code> to enable sign in and company onboarding.
          </p>
        ) : null}
      </main>
    </div>
  );
}
