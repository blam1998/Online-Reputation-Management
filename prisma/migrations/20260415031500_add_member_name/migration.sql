-- Add a persistent display name to each member.
ALTER TABLE "Member" ADD COLUMN "name" TEXT;

-- Backfill existing members from first/last name, then email prefix, then fallback.
UPDATE "Member"
SET "name" = COALESCE(
  NULLIF(TRIM(CONCAT(COALESCE("firstName", ''), ' ', COALESCE("lastName", ''))), ''),
  NULLIF(split_part("email", '@', 1), ''),
  'Unknown User'
)
WHERE "name" IS NULL OR "name" = '';

-- Requested explicit seed/update for current user.
UPDATE "Member"
SET "name" = 'Bao'
WHERE lower("email") = 'blam@mds.email';

ALTER TABLE "Member" ALTER COLUMN "name" SET DEFAULT 'Unknown User';
ALTER TABLE "Member" ALTER COLUMN "name" SET NOT NULL;
