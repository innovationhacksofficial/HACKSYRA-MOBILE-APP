import React, { useEffect } from "react";
import { Slot, useRouter } from "expo-router";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { OrbLoader } from "@/components/OrbLoader";
import { useAuth } from "@/lib/auth";

export default function JudgeLayout() {
  const router = useRouter();
  const { firebaseUser, loading } = useAuth();

  useEffect(() => {
    if (!loading && !firebaseUser) router.replace("/(auth)/login" as never);
  }, [loading, firebaseUser, router]);

  if (loading) return <OrbLoader fullScreen size="md" label="Loading Judge Portal..." />;

  return (
    <WorkspaceShell area="judge">
      <Slot />
    </WorkspaceShell>
  );
}
