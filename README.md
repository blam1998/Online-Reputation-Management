# OrbitOps Starter (B2B Company + Invite-Only Employees)

This project is a starter web app using:

- Next.js App Router + TypeScript
- WorkOS AuthKit (`@workos-inc/authkit-nextjs`)
- Prisma ORM + PostgreSQL

It includes the starter flow for:

- Public home page
- Company account creation (`/onboarding/company`)
- Protected company dashboard (`/dashboard`)
- Team invite management (`/dashboard/team`)
- Invite acceptance (`/invite/[token]`)
- Email template builder (`/dashboard/templates`)
- Review request composer (`/dashboard/request-review`)
- Secure template preview (`/dashboard/templates/preview`)

## Module Architecture

### Dashboard Navigation (Shared)

- `src/app/dashboard/navigation-shared.ts`
  - Shared role helpers, settings menu logic, and reusable dashboard navigation styles/constants.
  - Used by `/dashboard`, `/dashboard/templates`, and `/dashboard/request-review` to avoid duplicated menu code.

### Email Template Builder

- `src/lib/email-template-presets.ts`
  - Canonical default template presets and preset lookup helpers.
- `src/features/email-templates/lib/template-sanitization.ts`
  - Centralized sanitization and safe URL generation for template inputs/links.
- `src/app/dashboard/templates/email-template-builder.tsx`
  - Drag-and-drop template editor UI, preset loading, preview generation, footer editing, and HTML export.
- `src/app/dashboard/templates/template-preview-storage.ts`
  - Stable localStorage key helper for preview payloads.
- `src/app/dashboard/templates/preview/page.tsx`
  - Preview route guard and safe preview id validation.
- `src/app/dashboard/templates/preview/email-template-preview-client.tsx`
  - Renders the preview iframe with sandboxing and local payload retrieval.

### Review Request Composer

- `src/features/review-requests/lib/request-review-validation.ts`
  - Validation rules + normalization for request-review user input.
- `src/app/dashboard/request-review/request-review-form.tsx`
  - Request form UI, field validation, error display, and scaffold queue behavior.
- `src/app/dashboard/request-review/page.tsx`
  - Protected dashboard page wiring template selection and request form.

### Security + Monitoring

- `src/lib/security/input-sanitization.ts`
  - Shared text sanitization, email validation, template-token support, and safe URL allow-list checks.
- `src/lib/monitoring/logger.ts`
  - Lightweight structured logging utility used by form/template flows.
- `src/app/global-error.tsx`
  - Global client error boundary that logs uncaught runtime errors and provides retry UI.

## Validation and Security Rules

- User-entered text is length-limited and sanitized before use.
- User-entered URLs are protocol-validated (`http`, `https`, `mailto`, `tel`) and invalid values are dropped.
- Template token placeholders (for example `{{review_link}}`) are explicitly recognized where allowed.
- Template preview iframe runs with a restricted sandbox and `no-referrer` policy.
- Preview ids are validated before loading preview payloads.

## Quick Start

1. Install dependencies

```bash
npm install
```

2. Configure environment variables

```bash
cp .env.example .env
```

Then fill in `.env` with your real WorkOS and Postgres values.

3. Generate Prisma client

```bash
npm run prisma:generate
```

4. Create your first migration

```bash
npm run prisma:migrate -- --name init
```

5. Run the app

```bash
npm run dev
```

Visit `http://localhost:3000`.

## WorkOS Notes

- Set `NEXT_PUBLIC_WORKOS_REDIRECT_URI` to `http://localhost:3000/auth/callback` in local dev.
- Add the same callback URL in the WorkOS dashboard Redirects settings.
- Configure a default logout URL in WorkOS to support sign-out redirects.

## Scripts

- `npm run dev` - start local dev server
- `npm run build` - production build
- `npm run lint` - lint source code
- `npm run typecheck` - TypeScript check
- `npm run prisma:generate` - generate Prisma client
- `npm run prisma:migrate` - create/apply local migrations
