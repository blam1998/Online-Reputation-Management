import type { Metadata } from "next";
import Link from "next/link";

import {
  BLOG_SHOWS_DRAFTS,
  formatBlogDate,
  getAllBlogPosts,
  getFeaturedBlogPost,
} from "@/features/blog/lib/blog";
import { getMarketingLinks } from "@/lib/site-links";

import styles from "./blog.module.css";

export const metadata: Metadata = {
  title: "Blog",
  description:
    "Playbooks, product thinking, and practical review-ops advice from the Corgi Reviews team.",
};

export default async function BlogPage() {
  const posts = await getAllBlogPosts();
  const featuredPost = await getFeaturedBlogPost();
  const remainingPosts = featuredPost
    ? posts.filter((post) => post.slug !== featuredPost.slug)
    : posts;
  const { authConfigured, homeUrl, signInUrl, signUpUrl } = getMarketingLinks();
  const hasVisibleDrafts = BLOG_SHOWS_DRAFTS && posts.some((post) => post.draft);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link className={styles.brand} href={homeUrl}>
            Corgi Reviews
          </Link>
          <nav className={styles.navigationMenu} aria-label="Company header navigation">
            <Link className={styles.secondary} href={homeUrl}>
              Home
            </Link>
            <Link aria-current="page" className={styles.secondaryActive} href="/blog">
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
        <section className={styles.hero}>
          <div className={styles.heroIntro}>
            <p className={styles.eyebrow}>Corgi Reviews Blog</p>
            <h1>Helpful review-ops writing for teams that want repeatable growth.</h1>
            <p className={styles.heroText}>
              This section is designed to be easy to maintain: every post lives in
              <code>content/blog</code> as a markdown file, and the site builds the index and article
              pages automatically.
            </p>
            {hasVisibleDrafts ? (
              <p className={styles.previewNote}>
                Draft posts are visible in development so you can preview them before publishing.
              </p>
            ) : null}
          </div>

          {featuredPost ? (
            <article className={styles.featuredCard}>
              <div className={styles.cardMeta}>
                <span className={styles.badge}>Featured</span>
                <span>
                  {formatBlogDate(featuredPost.publishedAt)} | {featuredPost.readingMinutes} min read
                </span>
              </div>
              <h2>{featuredPost.title}</h2>
              <p>{featuredPost.description}</p>
              <div className={styles.tagRow}>
                {featuredPost.tags.map((tag) => (
                  <span className={styles.tag} key={tag}>
                    {tag}
                  </span>
                ))}
              </div>
              <Link className={styles.readLink} href={`/blog/${featuredPost.slug}`}>
                Read featured post
              </Link>
            </article>
          ) : (
            <div className={styles.emptyState}>
              <h2>No posts yet</h2>
              <p>Drop your first markdown file into <code>content/blog</code> and it will appear here.</p>
            </div>
          )}
        </section>

        {remainingPosts.length > 0 ? (
          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <h2>Recent posts</h2>
              <p>New files become new routes automatically. No page wiring required.</p>
            </div>
            <div className={styles.postGrid}>
              {remainingPosts.map((post) => (
                <article className={styles.postCard} key={post.slug}>
                  <div className={styles.cardMeta}>
                    <span>{formatBlogDate(post.publishedAt)}</span>
                    <span>{post.readingMinutes} min read</span>
                  </div>
                  <h3>{post.title}</h3>
                  <p>{post.description}</p>
                  <div className={styles.tagRow}>
                    {post.draft ? <span className={styles.tagMuted}>Draft</span> : null}
                    {post.tags.map((tag) => (
                      <span className={styles.tag} key={tag}>
                        {tag}
                      </span>
                    ))}
                  </div>
                  <Link className={styles.readLink} href={`/blog/${post.slug}`}>
                    Open article
                  </Link>
                </article>
              ))}
            </div>
          </section>
        ) : null}
      </main>
    </div>
  );
}
