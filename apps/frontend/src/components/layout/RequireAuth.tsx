"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import Loader from "@/components/shared/Loader";
import { useAuth } from "@/contexts/AuthContext";
import type { UserRole } from "@/lib/api/types";

export function RequireAuth({
  children,
  role,
}: {
  children: ReactNode;
  /** When set, also requires the logged-in user to have this role — redirects to "/" otherwise. */
  role?: UserRole;
}) {
  const { token, user, isLoading } = useAuth();
  const router = useRouter();
  const roleMismatch = !!role && user?.role !== role;

  useEffect(() => {
    if (isLoading) return;
    if (!token) {
      router.replace("/login");
    } else if (roleMismatch) {
      router.replace("/");
    }
  }, [isLoading, token, roleMismatch, router]);

  if (isLoading || !token || roleMismatch) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader size="lg" />
      </div>
    );
  }

  return <>{children}</>;
}
