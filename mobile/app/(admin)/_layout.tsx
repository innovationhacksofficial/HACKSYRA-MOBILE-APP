import React, { useEffect } from "react";
import { Slot, useRouter } from "expo-router";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { OrbLoader } from "@/components/OrbLoader";
import { useAuth } from "@/lib/auth";

export default function AdminLayout() {
  const router = useRouter();
  const { firebaseUser, isAdmin, loading } = useAuth();

  useEffect(() => {
    if (!loading && !firebaseUser) router.replace("/(auth)/login" as never);
    else if (!loading && !isAdmin) router.replace("/(dashboard)" as never);
  }, [loading, firebaseUser, isAdmin, router]);

  if (loading) return <OrbLoader fullScreen size="md" label="Loading Admin Console..." />;

  return (
    <WorkspaceShell area="admin">
      <Slot />
    </WorkspaceShell>
  );
}
