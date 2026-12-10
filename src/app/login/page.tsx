
"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  User,
} from "lucide-react";

import { createClient } from "../../lib/supabase/client";

import "./login.css";

function BrandLogo() {
  return (
    <Link href="/" className="login-logo" aria-label="Royal Bazar Home">
      <svg
        viewBox="0 0 180 92"
        className="login-logo-svg"
        aria-label="Royal Bazar"
      >
        <text
          x="90"
          y="54"
          textAnchor="middle"
          className="login-logo-initials"
        >
          RB
        </text>

        <path
          id="loginLogoCurve"
          d="M 22 65 Q 90 108 158 65"
          fill="none"
        />

        <text className="login-logo-name">
          <textPath
            href="#loginLogoCurve"
            startOffset="50%"
            textAnchor="middle"
          >
            ROYAL BAZAR
          </textPath>
        </text>
      </svg>
    </Link>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [isSignup, setIsSignup] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessage("");
    setIsError(false);

    if (!email.trim() || !password.trim()) {
      setMessage("Please enter your email and password.");
      setIsError(true);
      return;
    }

    if (isSignup && !fullName.trim()) {
      setMessage("Please enter your full name.");
      setIsError(true);
      return;
    }

    if (password.length < 6) {
      setMessage("Password must be at least 6 characters.");
      setIsError(true);
      return;
    }

    setIsLoading(true);

    try {
      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
            },
            emailRedirectTo: `${window.location.origin}/auth/confirm?next=/`,
          },
        });

        if (error) {
          throw error;
        }

        if (data.session) {
          setMessage("Account created successfully! Welcome to Royal Bazar.");
          setIsError(false);

          setTimeout(() => {
            router.push("/");
            router.refresh();
          }, 1000);
        } else {
          setMessage(
            "Account created! Please check your email and confirm your account before logging in."
          );
          setIsError(false);
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) {
          throw error;
        }

        setMessage("Login successful! Welcome to Royal Bazar.");
        setIsError(false);

        setTimeout(() => {
          router.push("/");
          router.refresh();
        }, 800);
      }
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.";

      setMessage(errorMessage);
      setIsError(true);
    } finally {
      setIsLoading(false);
    }
  }

  function changeMode() {
    setIsSignup((previous) => !previous);
    setMessage("");
    setIsError(false);
    setPassword("");
  }

  return (
    <main className="login-page">
      <div className="login-top-strip" />

      <header className="login-header">
        <BrandLogo />

        <Link href="/" className="login-home-link">
          Back to Home
        </Link>
      </header>

      <section className="login-main">
        <div className="login-card">
          <div className="login-card-top">
            <span className="login-eyebrow">
              {isSignup ? "JOIN ROYAL BAZAR" : "WELCOME BACK"}
            </span>

            <h1>
              {isSignup ? (
                <>
                  Create Your <span>Account</span>
                </>
              ) : (
                <>
                  Sign In to <span>Royal Bazar</span>
                </>
              )}
            </h1>

            <p>
              {isSignup
                ? "Create your account to enjoy a personalized shopping experience."
                : "Welcome back! Please enter your details to access your account."}
            </p>
          </div>

          <form className="login-form" onSubmit={handleSubmit}>
            {isSignup && (
              <div className="login-field">
                <label htmlFor="login-fullname">
                  Full Name
                </label>

                <div className="login-input-wrapper">
                  <User size={18} />

                  <input
                    id="login-fullname"
                    type="text"
                    placeholder="Enter your full name"
                    value={fullName}
                    onChange={(event) => {
                      setFullName(event.target.value);
                      setMessage("");
                    }}
                    autoComplete="name"
                    required
                  />
                </div>
              </div>
            )}

            <div className="login-field">
              <label htmlFor="login-email">
                Email Address
              </label>

              <div className="login-input-wrapper">
                <Mail size={18} />

                <input
                  id="login-email"
                  type="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setMessage("");
                  }}
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div className="login-field">
              <label htmlFor="login-password">
                Password
              </label>

              <div className="login-input-wrapper">
                <LockKeyhole size={18} />

                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setMessage("");
                  }}
                  autoComplete={
                    isSignup ? "new-password" : "current-password"
                  }
                  minLength={6}
                  required
                />

                <button
                  type="button"
                  className="login-password-toggle"
                  onClick={() =>
                    setShowPassword((previous) => !previous)
                  }
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                >
                  {showPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
            </div>

            {message && (
              <div
                className="login-message"
                role="status"
                style={{
                  color: isError ? "#b42318" : "#26734d",
                }}
              >
                {message}
              </div>
            )}

            <button
              type="submit"
              className="login-submit-button"
              disabled={isLoading}
            >
              {isLoading
                ? "Please wait..."
                : isSignup
                  ? "Create Account"
                  : "Login"}

              {!isLoading && <ArrowRight size={18} />}
            </button>
          </form>

          <div className="login-security-note">
            <ShieldCheck size={17} />

            <span>
              Your account information is protected.
            </span>
          </div>

          <div className="login-divider">
            <span />
            <p>ROYAL BAZAR</p>
            <span />
          </div>

          <p className="login-bottom-text">
            {isSignup
              ? "Already have an account? "
              : "New to Royal Bazar? "}

            <button
              type="button"
              onClick={changeMode}
              style={{
                border: "none",
                background: "transparent",
                padding: 0,
                color: "inherit",
                font: "inherit",
                fontWeight: 600,
                cursor: "pointer",
                textDecoration: "underline",
              }}
            >
              {isSignup ? "Login here" : "Create an account"}
            </button>
          </p>
        </div>
      </section>

      <footer className="login-footer">
        <p>
          © 2026 ROYAL BAZAR. All rights reserved.
        </p>

        <div>
          <Link href="/privacy-policy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/contact">Support</Link>
        </div>
      </footer>
    </main>
  );
}
