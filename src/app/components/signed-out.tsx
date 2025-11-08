"use client";
import { useSupabaseAuth } from "../hooks/useSupabaseAuth";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";

export const SignedOut = ({ children }: { children: ReactNode }) => {
  const { user, loading } = useSupabaseAuth();
  const [shouldRender, setShouldRender] = useState(false);
  
  useEffect(() => {
    if (!loading) {
      setShouldRender(!user);
    }
  }, [user, loading]);

  // Only render after initial loading and when there's no user
  if (loading) return null;
  return shouldRender ? <>{children}</> : null;
};