"use client";

import { Button, FormField, Input, SpaceBetween } from "@cloudscape-design/components";
import { useState } from "react";

type CreateCompanyAction = (formData: FormData) => void | Promise<void>;

interface CompanyOnboardingFormProps {
  action: CreateCompanyAction;
}

export function CompanyOnboardingForm({ action }: CompanyOnboardingFormProps) {
  const [companyName, setCompanyName] = useState("");

  return (
    <form action={action}>
      <SpaceBetween size="l">
        <FormField label="Company name" stretch>
          <Input
            type="text"
            name="companyName"
            value={companyName}
            placeholder="Acme Logistics"
            onChange={({ detail }) => setCompanyName(detail.value)}
            autoComplete="organization"
            nativeInputAttributes={{
              required: true,
              minLength: 2,
              maxLength: 80,
            }}
          />
        </FormField>
        <Button variant="primary" formAction="submit" disabled={companyName.trim().length < 2}>
          Create company and continue
        </Button>
      </SpaceBetween>
    </form>
  );
}
