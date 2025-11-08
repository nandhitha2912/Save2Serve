"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useSupabaseAuth } from "../hooks/useSupabaseAuth";
import toast from "react-hot-toast";
import AuthCard from "../components/AuthCard";
import "./SignUp.css";  

export default function Page() {
  const router = useRouter();
  const { signUp, loading, user } = useSupabaseAuth();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validatePassword = (password: string): boolean => {
    return password.length >= 6;
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!fullName.trim()) {
      setFormError("Full name is required");
      return;
    }

    if (password !== confirmPassword) {
      setFormError("Passwords do not match");
      return;
    }

    if (!validatePassword(password)) {
      setFormError("Password must be at least 6 characters long");
      return;
    }

    setIsSubmitting(true);
    try {
      const { user, error } = await signUp(email, password, fullName);
      if (error) throw error;

      if (!user) {
        setFormError("Failed to create account. Please try again.");
      } else {
        toast.success("Account created! Check your email for confirmation.");
        router.push("/sign-in"); 
      }
    } catch (error: any) {
      console.error("Signup error:", error);
      if (error.message) {
        if (error.message.includes("already registered")) {
          setFormError("This email is already in use. Try signing in instead.");
        } else if (error.message.includes("valid email")) {
          setFormError("Please enter a valid email address.");
        } else if (error.message.includes("password")) {
          setFormError("Password is too weak. Please use a stronger password.");
        } else if (error.message.includes("network")) {
          setFormError("Network error. Please check your connection and try again.");
        } else {
          setFormError(`Sign-up failed: ${error.message}`);
        }
      } else {
        setFormError("An unexpected error occurred. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (user) {
      router.push("/");
    }
  }, [user, router]);

  return (
    <AuthCard title="Create Account">
      <form onSubmit={handleSignUp} className="signup-form">
        <input
          type="text"
          onChange={(e) => setFullName(e.target.value)}
          value={fullName}
          placeholder="Full Name"
          required
          className="form-input"
        />
        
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
          placeholder="Password (min. 6 characters)"
          required
          className="form-input"
        />
        <input
          type="password"
          onChange={(e) => setConfirmPassword(e.target.value)}
          value={confirmPassword}
          placeholder="Confirm Password"
          required
          className="form-input"
        />

        {formError && (
          <div className="error-message" role="alert">
            {formError}
          </div>
        )}

        <button
          type="submit"
          className="submit-button"
          disabled={loading || isSubmitting}
        >
          {loading || isSubmitting ? "Creating Account..." : "CREATE ACCOUNT"}
        </button>

        <p className="signin-prompt">
          Already have an account?{" "}
          <Link href="/sign-in" className="signin-link">
            Sign in
          </Link>
        </p>
      </form>
    </AuthCard>
  );
}
