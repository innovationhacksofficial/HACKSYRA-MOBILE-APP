import React, { useEffect } from "react";
import { Slot, useRouter } from "expo-router";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { OrbLoader } from "@/components/OrbLoader";
import { useAuth } from "@/lib/auth";

export default function OrganizerLayout() {
  const router = useRouter();
  const { firebaseUser, loading, isAdmin, isSuperAdmin } = useAuth();

  useEffect(() => {
    if (!loading && !firebaseUser) {
      router.replace("/(auth)/login" as never);
    } else if (!loading && isAdmin && !isSuperAdmin) {
      router.replace("/(admin)" as never);
    }
  }, [loading, firebaseUser, isAdmin, isSuperAdmin, router]);

  if (loading) return <OrbLoader fullScreen size="md" label="Loading Organizer Console..." />;

  return (
    <WorkspaceShell area="organizer">
      <Slot />
    </WorkspaceShell>
  );
}
