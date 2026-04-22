"use client";

import { AppLayout } from "@cloudscape-design/components";
import { useState } from "react";

interface DashboardShellProps {
  navigation: React.ReactNode;
  children: React.ReactNode;
}

export function DashboardShell({ navigation, children }: DashboardShellProps) {
  const [navigationOpen, setNavigationOpen] = useState(true);

  return (
    <AppLayout
      contentType="dashboard"
      navigation={navigation}
      navigationOpen={navigationOpen}
      onNavigationChange={({ detail }) => setNavigationOpen(detail.open)}
      navigationWidth={300}
      toolsHide
      content={children}
      maxContentWidth={Number.MAX_VALUE}
      ariaLabels={{
        navigation: "Dashboard navigation",
        navigationToggle: "Open dashboard menu",
        navigationClose: "Close dashboard menu",
      }}
    />
  );
}
