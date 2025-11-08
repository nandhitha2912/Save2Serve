"use client";

import { useState } from "react";
import { IconFidgetSpinner } from "@tabler/icons-react";
import Link from "next/link";
import { SignedIn } from "./components/signed-in";
import { SignedOut } from "./components/signed-out";
import Dashboard from "./components/Dashboard";
import { useSupabaseAuth } from "./hooks/useSupabaseAuth";

export default function Home() {
  const { user, loading, signOut } = useSupabaseAuth();
  const [signOutLoading, setSignOutLoading] = useState(false);

  const handleSignOut = async () => {
    setSignOutLoading(true);
    try {
      await signOut();
    } catch (error) {
      console.error("Error signing out:", error);
    } finally {
      setSignOutLoading(false);
    }
  };

  return (
    <div className="bg-white text-gray-800 min-h-screen">
      <header className="bg-[#64b687] text-white p-4 shadow-md">
        <div className="container mx-auto flex justify-between items-center">
          <h1 className="text-2xl font-bold">Save2Serve</h1>
          {loading ? (
            <IconFidgetSpinner className="animate-spin w-6 h-6" />
          ) : (
            <div className="flex items-center gap-4">
              <SignedIn>
                <div className="flex items-center gap-2">
                  <span>{user?.email}</span>
                  <button
                    onClick={handleSignOut}
                    disabled={signOutLoading}
                    className="bg-white text-[#64b687] px-3 py-1 rounded-md text-sm font-medium hover:bg-gray-100 disabled:opacity-50"
                  >
                    {signOutLoading ? "Signing out..." : "Sign out"}
                  </button>
                </div>
              </SignedIn>
              <SignedOut>
                <div className="flex gap-2">
                  <Link
                    className="bg-white text-[#64b687] px-3 py-1 rounded-md text-sm font-medium hover:bg-gray-100"
                    href="/sign-in"
                  >
                    Sign in
                  </Link>
                  <Link
                    className="bg-[#f9b97f] text-white px-3 py-1 rounded-md text-sm font-medium hover:bg-[#f0a76b]"
                    href="/sign-up"
                  >
                    Create account
                  </Link>
                </div>
              </SignedOut>
            </div>
          )}
        </div>
      </header>

      <main className="container mx-auto p-4">
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <IconFidgetSpinner className="animate-spin w-12 h-12 text-[#64b687]" />
          </div>
        ) : (
          <>
            <SignedIn>
              <Dashboard user={user} />
            </SignedIn>
            <SignedOut>
              <div className="text-center py-16">
                <h2 className="text-3xl font-bold mb-4 text-[#64b687]">
                  Welcome to Save2Serve
                </h2>
                <p className="text-xl mb-8 max-w-2xl mx-auto text-gray-700">
                  Track food expiry dates, reduce waste, and get recipe suggestions with our AI-powered app.
                </p>
                <div className="flex justify-center gap-4">
                  <Link
                    className="bg-[#64b687] text-white px-6 py-3 rounded-md text-lg font-medium hover:bg-[#529b70] transition"
                    href="/sign-up"
                  >
                    Get Started
                  </Link>
                  <Link
                    className="bg-white border border-[#64b687] text-[#64b687] px-6 py-3 rounded-md text-lg font-medium hover:bg-gray-50 transition"
                    href="/sign-in"
                  >
                    Sign In
                  </Link>
                </div>
              </div>
            </SignedOut>
          </>
        )}
      </main>
    </div>
  );
}
