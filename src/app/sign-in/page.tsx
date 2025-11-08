"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { useSupabaseAuth } from "../hooks/useSupabaseAuth";
import toast from "react-hot-toast";
import { supabase } from "../supabase";
import Image from "next/image";
import "./SignIn.css";



export default function Page() {
  const router = useRouter();
  const { signIn, user, loading } = useSupabaseAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setIsSubmitting(true);

    try {
      const { user, error } = await signIn(email, password);

      if (error) throw error;

      if (!user) {
        setFormError("Failed to sign in. Please check your credentials.");
      } else {
        toast.success("Signed in successfully!");

        const { data: profile } = await supabase
          .from("profiles")
          .select("address, pincode")
          .eq("id", user.id)
          .single();

        if (!profile?.address || !profile?.pincode) {
          router.push("/set-location");
        } else {
          router.push("/");
        }
      }
    } catch (error: any) {
      console.error("Signin error:", error);
      if (error.message) {
        if (error.message.includes("Invalid login")) {
          setFormError("Invalid email or password.");
        } else if (error.message.includes("valid email")) {
          setFormError("Please enter a valid email address.");
        } else if (error.message.includes("too many requests")) {
          setFormError(
            "Too many failed login attempts. Please try again later."
          );
        } else if (error.message.includes("network")) {
          setFormError("Network error. Please check your connection.");
        } else {
          setFormError(`Sign-in failed: ${error.message}`);
        }
      } else {
        setFormError("An unexpected error occurred. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="signin-container">
      <div className="signin-card">
        <form onSubmit={handleSignIn} className="signin-form">
          <div className="logo-wrapper">
            
          
            <Image 
              src="/logo.svg" 
              alt="Logo" 
              className="logo-image"
              width={250}
              height={250}
              priority 
            />

          </div>

          <h1 className="form-title">Sign In</h1>

          <div className="input-group">
            <input
              type="email"
              onChange={(e) => setEmail(e.target.value)}
              value={email}
              placeholder="Email"
              required
              className="form-input"
            />
            <input
              type="password"
              onChange={(e) => setPassword(e.target.value)}
              value={password}
              placeholder="Password"
              required
              className="form-input"
            />
          </div>

          {formError && (
            <div className="error-message">
              {formError}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || isSubmitting}
            className="submit-button"
          >
            {loading || isSubmitting ? "Signing In..." : "SIGN IN"}
          </button>

          <p className="signup-prompt">
            Don&apos;t have an account?{" "}
            <Link href="/sign-up" className="signup-link">
              Create account
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}