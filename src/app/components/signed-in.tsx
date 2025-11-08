
"use client";
import { useSupabaseAuth } from "../hooks/useSupabaseAuth";
import type { ReactNode } from "react";

export const SignedIn = ({ children }: { children: ReactNode }) => {
  const { user } = useSupabaseAuth();

  
  return user ? <>{children}</> : null;
};