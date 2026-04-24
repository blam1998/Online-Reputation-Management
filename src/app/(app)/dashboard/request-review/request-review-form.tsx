"use client";

import { Button, FormField, Input, Select, SpaceBetween, Textarea, type SelectProps } from "@cloudscape-design/components";
import { useMemo, useState } from "react";
import type { EmailTemplatePreset } from "@/lib/email-template-presets";
import { appLogger } from "@/lib/monitoring/logger";
import { sanitizeUserText } from "@/lib/security/input-sanitization";
import {
  REQUEST_REVIEW_INPUT_LIMITS,
  type RequestReviewDraft,
  validateRequestReviewDraft,
} from "@/features/review-requests/lib/request-review-validation";

interface RequestReviewFormProps {
  templates: EmailTemplatePreset[];
  defaultTemplateId: string;
}

const TOKEN_LIST = [
  "{{customer_name}}",
  "{{employee_name}}",
  "{{review_link}}",
  "{{company_name}}",
  "{{unsubscribe_link}}",
];

function toTemplateOption(template: EmailTemplatePreset): SelectProps.Option {
  return {
    label: template.name,
    value: template.id,
    description: `${template.blocks.length} blocks`,
  };
}

function findTemplateById(templates: EmailTemplatePreset[], templateId: string | undefined) {
  return templates.find((template) => template.id === templateId) ?? templates[0];
}

export function RequestReviewForm({ templates, defaultTemplateId }: RequestReviewFormProps) {
  const templateIds = useMemo(() => new Set(templates.map((template) => template.id)), [templates]);
  const templateOptions = useMemo<ReadonlyArray<SelectProps.Option>>(
    () => templates.map((template) => toTemplateOption(template)),
    [templates],
  );

  const initialSelection =
    templateOptions.find((option) => option.value === defaultTemplateId) ??
    templateOptions[0] ??
    null;

  const [selectedTemplateOption, setSelectedTemplateOption] = useState<SelectProps.Option | null>(
    initialSelection,
  );
  const [companyName, setCompanyName] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [employeeName, setEmployeeName] = useState("");
  const [reviewLink, setReviewLink] = useState("");
  const [internalNotes, setInternalNotes] = useState("");
  const [sendStatus, setSendStatus] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof RequestReviewDraft, string>>>({});

  const selectedTemplateId = selectedTemplateOption?.value ?? defaultTemplateId;
  const selectedTemplate = findTemplateById(templates, selectedTemplateId);

  const resolvedCompany = companyName.trim() || "{{company_name}}";
  const resolvedCustomer = customerName.trim() || "{{customer_name}}";
  const resolvedEmployee = employeeName.trim() || "{{employee_name}}";
  const resolvedReviewLink = reviewLink.trim() || "{{review_link}}";

  const previewText = `Hi ${resolvedCustomer}, Thanks for choosing ${resolvedCompany}.\n${resolvedEmployee} would love your feedback.\n${resolvedReviewLink}`;
  const canQueueRequest = Boolean(selectedTemplate && customerEmail.trim() && reviewLink.trim());

  function handleQueueRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSendStatus(null);

    const validation = validateRequestReviewDraft(
      {
        templateId: selectedTemplateId,
        companyName,
        customerName,
        customerEmail,
        employeeName,
        reviewLink,
        internalNotes,
      },
      templateIds,
    );

    setFieldErrors(validation.errors);

    if (!validation.isValid) {
      setSendStatus("Please fix the highlighted fields before queuing a request.");
      appLogger.warn("request_review_validation_failed", {
        templateId: selectedTemplateId,
        errorKeys: Object.keys(validation.errors),
      });
      return;
    }

    const queuedTemplate = findTemplateById(templates, validation.normalized.templateId);

    setSendStatus(
      `Queued in scaffold mode with "${queuedTemplate.name}". Next step is wiring this form to your SendGrid/Twilio send action.`,
    );
    appLogger.info("request_review_queued_scaffold", {
      templateId: validation.normalized.templateId,
      hasInternalNotes: Boolean(validation.normalized.internalNotes),
    });
  }

  return (
    <form onSubmit={handleQueueRequest}>
      <SpaceBetween size="m">
        <FormField label="Email template" errorText={fieldErrors.templateId}>
          <Select
            selectedOption={selectedTemplateOption}
            options={templateOptions}
            onChange={({ detail }) => {
              setSelectedTemplateOption(detail.selectedOption);
              setFieldErrors((previous) => ({ ...previous, templateId: undefined }));
              setSendStatus(null);
            }}
            triggerVariant="option"
          />
        </FormField>

        <FormField label="Company name" errorText={fieldErrors.companyName}>
          <Input
            value={companyName}
            placeholder="{{company_name}}"
            onChange={({ detail }) => {
              setCompanyName(sanitizeUserText(detail.value, REQUEST_REVIEW_INPUT_LIMITS.companyName));
              setFieldErrors((previous) => ({ ...previous, companyName: undefined }));
              setSendStatus(null);
            }}
            nativeInputAttributes={{ maxLength: REQUEST_REVIEW_INPUT_LIMITS.companyName }}
          />
        </FormField>

        <FormField label="Customer name" errorText={fieldErrors.customerName}>
          <Input
            value={customerName}
            placeholder="{{customer_name}}"
            onChange={({ detail }) => {
              setCustomerName(sanitizeUserText(detail.value, REQUEST_REVIEW_INPUT_LIMITS.customerName));
              setFieldErrors((previous) => ({ ...previous, customerName: undefined }));
              setSendStatus(null);
            }}
            nativeInputAttributes={{ maxLength: REQUEST_REVIEW_INPUT_LIMITS.customerName }}
          />
        </FormField>

        <FormField label="Customer email" errorText={fieldErrors.customerEmail}>
          <Input
            type="email"
            value={customerEmail}
            placeholder="customer@example.com"
            onChange={({ detail }) => {
              setCustomerEmail(sanitizeUserText(detail.value, REQUEST_REVIEW_INPUT_LIMITS.customerEmail));
              setFieldErrors((previous) => ({ ...previous, customerEmail: undefined }));
              setSendStatus(null);
            }}
            inputMode="email"
            autoComplete="email"
            nativeInputAttributes={{ maxLength: REQUEST_REVIEW_INPUT_LIMITS.customerEmail }}
          />
        </FormField>

        <FormField label="Employee name" errorText={fieldErrors.employeeName}>
          <Input
            value={employeeName}
            placeholder="{{employee_name}}"
            onChange={({ detail }) => {
              setEmployeeName(sanitizeUserText(detail.value, REQUEST_REVIEW_INPUT_LIMITS.employeeName));
              setFieldErrors((previous) => ({ ...previous, employeeName: undefined }));
              setSendStatus(null);
            }}
            nativeInputAttributes={{ maxLength: REQUEST_REVIEW_INPUT_LIMITS.employeeName }}
          />
        </FormField>

        <FormField label="Review link" errorText={fieldErrors.reviewLink}>
          <Input
            value={reviewLink}
            placeholder="{{review_link}}"
            onChange={({ detail }) => {
              setReviewLink(sanitizeUserText(detail.value, REQUEST_REVIEW_INPUT_LIMITS.reviewLink));
              setFieldErrors((previous) => ({ ...previous, reviewLink: undefined }));
              setSendStatus(null);
            }}
            type="url"
            nativeInputAttributes={{ maxLength: REQUEST_REVIEW_INPUT_LIMITS.reviewLink }}
          />
        </FormField>

        <FormField label="Internal notes (optional)" errorText={fieldErrors.internalNotes}>
          <Textarea
            value={internalNotes}
            onChange={({ detail }) => {
              setInternalNotes(sanitizeUserText(detail.value, REQUEST_REVIEW_INPUT_LIMITS.internalNotes));
              setFieldErrors((previous) => ({ ...previous, internalNotes: undefined }));
              setSendStatus(null);
            }}
            placeholder="Optional notes for your team before sending."
            rows={3}
          />
        </FormField>

        <FormField label="Rendered message preview">
          <Textarea readOnly value={previewText} rows={4} />
        </FormField>

        <div style={{ color: "var(--site-text-secondary)", fontSize: "0.84rem", lineHeight: 1.45 }}>
          Available tokens: {TOKEN_LIST.join(", ")}
        </div>

        <Button variant="primary" formAction="submit" disabled={!canQueueRequest}>
          Queue review request
        </Button>

        {sendStatus ? (
          <div style={{ color: "var(--site-text-secondary)", fontSize: "0.84rem", lineHeight: 1.45 }}>
            {sendStatus}
          </div>
        ) : null}
      </SpaceBetween>
    </form>
  );
}
