"use client";

import { Button, FormField, Input, Select, SpaceBetween, type SelectProps } from "@cloudscape-design/components";
import { useMemo, useState } from "react";

type InviteEmployeeAction = (formData: FormData) => void | Promise<void>;

interface InviteEmployeeFormProps {
  action: InviteEmployeeAction;
  roles: readonly string[];
}

export function InviteEmployeeForm({ action, roles }: InviteEmployeeFormProps) {
  const options = useMemo<ReadonlyArray<SelectProps.Option>>(
    () =>
      roles.map((role) => ({
        label: role,
        value: role,
      })),
    [roles]
  );

  const defaultRole = options.find((option) => option.value === "EMPLOYEE") ?? options[0] ?? null;
  const [selectedRole, setSelectedRole] = useState<SelectProps.Option | null>(defaultRole);
  const [email, setEmail] = useState("");

  const selectedRoleValue = selectedRole?.value ?? "EMPLOYEE";

  return (
    <form action={action}>
      <SpaceBetween size="m">
        <FormField label="Employee email" stretch>
          <Input
            type="email"
            name="email"
            value={email}
            onChange={({ detail }) => setEmail(detail.value)}
            placeholder="employee@company.com"
            autoComplete="email"
            nativeInputAttributes={{ required: true }}
          />
        </FormField>

        <FormField label="Role" stretch>
          <Select
            selectedOption={selectedRole}
            options={options}
            onChange={({ detail }) => setSelectedRole(detail.selectedOption)}
            triggerVariant="option"
          />
        </FormField>

        <input type="hidden" name="role" value={selectedRoleValue} />

        <Button variant="primary" formAction="submit" disabled={!email.trim()}>
          Create invite
        </Button>
      </SpaceBetween>
    </form>
  );
}
