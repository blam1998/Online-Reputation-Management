import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { BlogContent } from "@/features/blog/components/blog-content";
import {
  BLOG_SHOWS_DRAFTS,
  formatBlogDate,
  getAllBlogPosts,
  getBlogPost,
  getBlogStaticParams,
} from "@/features/blog/lib/blog";
import { getMarketingLinks } from "@/lib/site-links";

import styles from "./page.module.css";

type BlogPostPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export const dynamicParams = false;

export async function generateStaticParams() {
  return getBlogStaticParams();
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPost(slug);

  if (!post) {
    notFound();
  }

  return {
    title: post.title,
    description: post.description,
    openGraph: {
      type: "article",
      title: post.title,
      description: post.description,
      publishedTime: post.publishedAt,
      authors: [post.author],
    },
  };
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const post = await getBlogPost(slug);

  if (!post) {
    notFound();
  }

  const allPosts = await getAllBlogPosts();
  const relatedPosts = allPosts.filter((entry) => entry.slug !== post.slug).slice(0, 2);
  const { authConfigured, homeUrl, signInUrl, signUpUrl } = getMarketingLinks();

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
        <div className={styles.breadcrumbs}>
          <Link href="/">Home</Link>
          <span>/</span>
          <Link href="/blog">Blog</Link>
          <span>/</span>
          <span>{post.title}</span>
        </div>

        <article className={styles.article}>
          <div className={styles.articleIntro}>
            <p className={styles.eyebrow}>Corgi Reviews Blog</p>
            <h1>{post.title}</h1>
            <p className={styles.description}>{post.description}</p>

            <div className={styles.metaRow}>
              <span>
                {formatBlogDate(post.publishedAt)} | {post.readingMinutes} min read
              </span>
              <span>By {post.author}</span>
              {post.updatedAt ? <span>Updated {formatBlogDate(post.updatedAt)}</span> : null}
              {BLOG_SHOWS_DRAFTS && post.draft ? <span className={styles.draftBadge}>Draft</span> : null}
            </div>

            {post.tags.length > 0 ? (
              <div className={styles.tagRow}>
                {post.tags.map((tag) => (
                  <span className={styles.tag} key={tag}>
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}
          </div>

          <div className={styles.body}>
            <BlogContent blocks={post.content} />
          </div>
        </article>

        <section className={styles.footerPanel}>
          <div className={styles.footerCopy}>
            <h2>Adding the next post is just a new file.</h2>
            <p>
              Copy <code>content/blog/_template.md</code>, rename it, update the frontmatter, and the
              route appears automatically.
            </p>
          </div>
          <Link className={styles.backLink} href="/blog">
            Back to all posts
          </Link>
        </section>

        {relatedPosts.length > 0 ? (
          <section className={styles.relatedSection}>
            <div className={styles.relatedHeader}>
              <h2>Keep reading</h2>
              <p>A couple more examples are already wired in so the blog doesn&apos;t start empty.</p>
            </div>
            <div className={styles.relatedGrid}>
              {relatedPosts.map((relatedPost) => (
                <article className={styles.relatedCard} key={relatedPost.slug}>
                  <span className={styles.relatedMeta}>
                    {formatBlogDate(relatedPost.publishedAt)} | {relatedPost.readingMinutes} min read
                  </span>
                  <h3>{relatedPost.title}</h3>
                  <p>{relatedPost.description}</p>
                  <Link className={styles.readLink} href={`/blog/${relatedPost.slug}`}>
                    Read article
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
