interface NameInput {
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
}

export function deriveMemberName({ firstName, lastName, email }: NameInput): string {
  const merged = [firstName?.trim(), lastName?.trim()].filter(Boolean).join(" ").trim();
  if (merged) {
    return merged;
  }

  const emailPrefix = email?.trim().split("@")[0]?.trim();
  if (emailPrefix) {
    return emailPrefix;
  }

  return "Unknown User";
}
