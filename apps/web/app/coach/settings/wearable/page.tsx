"use client";

import { DesktopShell } from "@/components/layout/desktop-shell";
import { useAuth } from "@/lib/auth";
import { WearableSettings } from "@/app/(client)/cuenta/wearable/_components/wearable-settings";

export default function CoachWearablePage() {
  const { user } = useAuth();
  return (
    <DesktopShell active="dashboard" coachName={user?.name ?? user?.email ?? "Coach"}>
      <WearableSettings backHref="/coach/settings" />
    </DesktopShell>
  );
}
