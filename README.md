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
