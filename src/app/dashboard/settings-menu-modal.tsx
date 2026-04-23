"use client";

import { Badge, Box, Button, Modal, SpaceBetween } from "@cloudscape-design/components";
import Link from "next/link";
import { useState } from "react";
import type { CSSProperties } from "react";

export type SettingsMenuItem = {
  label: string;
  href?: string;
  isComingSoon?: boolean;
};

interface SettingsMenuModalProps {
  items: SettingsMenuItem[];
}

const TRIGGER_STYLE: CSSProperties = {
  width: "100%",
  margin: "0 5px",
  textAlign: "left",
  backgroundColor: "var(--site-surface-secondary)",
  border: "1px solid var(--site-border-secondary)",
  borderRadius: 0,
  padding: "10px 12px",
  color: "var(--site-text-heading)",
  fontSize: "0.95rem",
  fontWeight: 700,
  cursor: "pointer",
  boxShadow: "0 8px 14px rgba(80, 108, 138, 0.08)",
};

const ITEM_STYLE: CSSProperties = {
  backgroundColor: "var(--site-surface-secondary)",
  border: "1px solid var(--site-border-secondary)",
  borderRadius: 8,
  padding: "10px 12px",
};

const ITEM_LINK_STYLE: CSSProperties = {
  color: "var(--site-link)",
  textDecoration: "none",
  fontWeight: 700,
  display: "inline-block",
  width: "100%",
  cursor: "pointer",
};

const ITEM_TEXT_STYLE: CSSProperties = {
  color: "var(--site-text-primary)",
  fontWeight: 700,
  cursor: "pointer",
};

export function SettingsMenuModal({ items }: SettingsMenuModalProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        style={TRIGGER_STYLE}
        className="dashboard-menu-item dashboard-settings-trigger"
        onClick={() => setOpen(true)}
      >
        Settings
      </button>

      <Modal
        visible={open}
        onDismiss={() => setOpen(false)}
        closeAriaLabel="Close settings menu"
        header="Settings"
        footer={
          <Box float="right">
            <Button variant="primary" onClick={() => setOpen(false)}>
              Done
            </Button>
          </Box>
        }
      >
        <SpaceBetween size="s">
          {items.map((item) => (
            <div key={item.label} style={ITEM_STYLE} className="dashboard-menu-item dashboard-settings-item">
              {item.href ? (
                <Link
                  href={item.href}
                  style={ITEM_LINK_STYLE}
                  className="dashboard-menu-link"
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </Link>
              ) : (
                <SpaceBetween direction="horizontal" size="xs" alignItems="center">
                  <span style={ITEM_TEXT_STYLE} className="dashboard-menu-label">
                    {item.label}
                  </span>
                  {item.isComingSoon ? <Badge color="grey">Soon</Badge> : null}
                </SpaceBetween>
              )}
            </div>
          ))}
        </SpaceBetween>
      </Modal>
    </>
  );
}
