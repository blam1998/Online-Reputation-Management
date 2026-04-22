"use client";

import { Button, DatePicker, FormField, SpaceBetween } from "@cloudscape-design/components";
import { useState } from "react";

interface ReviewRangeFormProps {
  startDate: string;
  endDate: string;
}

const DATE_PICKER_I18N_STRINGS = {
  todayAriaLabel: "Today",
  nextMonthAriaLabel: "Next month",
  previousMonthAriaLabel: "Previous month",
  openCalendarAriaLabel: (selectedDate: string | null) =>
    `Choose date${selectedDate ? `, selected date is ${selectedDate}` : ""}`,
};

export function ReviewRangeForm({ startDate, endDate }: ReviewRangeFormProps) {
  const [start, setStart] = useState(startDate);
  const [end, setEnd] = useState(endDate);

  return (
    <form method="get">
      <SpaceBetween direction="horizontal" size="xs" alignItems="end">
        <FormField label="Start">
          <DatePicker
            name="start"
            value={start}
            onChange={({ detail }) => setStart(detail.value)}
            format="iso"
            inputFormat="iso"
            i18nStrings={DATE_PICKER_I18N_STRINGS}
            placeholder="YYYY-MM-DD"
          />
        </FormField>
        <FormField label="End">
          <DatePicker
            name="end"
            value={end}
            onChange={({ detail }) => setEnd(detail.value)}
            format="iso"
            inputFormat="iso"
            i18nStrings={DATE_PICKER_I18N_STRINGS}
            placeholder="YYYY-MM-DD"
          />
        </FormField>
        <Button variant="normal" formAction="submit">
          Apply range
        </Button>
      </SpaceBetween>
    </form>
  );
}
