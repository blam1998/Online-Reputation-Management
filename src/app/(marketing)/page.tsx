import Link from "next/link";

import { getMarketingLinks } from "@/lib/site-links";

import styles from "./page.module.css";

export default function Home() {
  const { authConfigured, blogUrl, signInUrl, signUpUrl } = getMarketingLinks();

  return (
    <div className={styles.page}>
      <header className={styles.companyHeader}>
        <div className={styles.companyHeaderInner}>
          <div className={styles.brand}>Corgi Reviews</div>
          <nav className={styles.navigationMenu} aria-label="Company header navigation">
            <Link className={styles.secondary} href={blogUrl}>
              Blog
            </Link>
            {authConfigured && signInUrl && signUpUrl ? (
              <>
                <Link className={styles.secondary} href={signInUrl}>
                  Sign in
                </Link>
                <Link className={styles.primary} href={signUpUrl}>
                  Create company account
                </Link>
              </>
            ) : null}
          </nav>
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
          <div className={styles.ctas}>
            <Link className={styles.secondary} href={blogUrl}>
              Read the blog
            </Link>
            {authConfigured && signUpUrl ? (
              <Link className={styles.primary} href={signUpUrl}>
                Create company account
              </Link>
            ) : null}
          </div>
        </div>
        {!authConfigured ? (
          <p className={styles.note}>
            Add WorkOS keys in <code>.env</code> to enable sign in and company onboarding. The blog is
            already live and file-driven under <code>content/blog</code>.
          </p>
        ) : null}
      </main>
    </div>
  );
}
