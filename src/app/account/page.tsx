
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  Mail,
  Package,
  LogOut,
  ArrowLeft,
  LoaderCircle,
} from "lucide-react";

import { createClient } from "../../lib/supabase/client";

import "./account.css";

type CustomerProfile = {
  full_name: string | null;
  phone: string | null;
};

export default function AccountPage() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadAccount() {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/login");
        return;
      }

      setEmail(user.email ?? "");

      const { data, error: profileError } = await supabase
        .from("profiles")
        .select("full_name, phone")
        .eq("id", user.id)
        .maybeSingle();

      if (profileError) {
        setError("Unable to load your profile. Please try again.");
      } else {
        setProfile(data);
      }

      setLoading(false);
    }

    loadAccount();
  }, [router, supabase]);

  async function handleLogout() {
    setLoggingOut(true);

    const { error } = await supabase.auth.signOut();

    if (error) {
      setError("Logout failed. Please try again.");
      setLoggingOut(false);
      return;
    }

    router.replace("/login");
    router.refresh();
  }

  if (loading) {
    return (
      <main className="account-loading">
        <LoaderCircle size={30} className="account-spinner" />
        <p>Loading your account...</p>
      </main>
    );
  }

  return (
    <main className="account-page">
      <header className="account-header">
        <Link href="/" className="account-brand">
          ROYAL BAZAR
        </Link>

        <Link href="/" className="account-back">
          <ArrowLeft size={17} />
          Back to Shop
        </Link>
      </header>

      <section className="account-container">
        <div className="account-heading">
          <span>MY ACCOUNT</span>
          <h1>Welcome, {profile?.full_name || "Customer"}</h1>
          <p>Manage your Royal Bazar customer account.</p>
        </div>

        {error && (
          <p className="account-error" role="alert">
            {error}
          </p>
        )}

        <div className="account-card">
          <div className="account-card-heading">
            <User size={21} />
            <h2>Personal Information</h2>
          </div>

          <div className="account-info">
            <span>Full Name</span>
            <strong>{profile?.full_name || "Not available"}</strong>
          </div>

          <div className="account-info">
            <span>Email Address</span>
            <strong>{email}</strong>
          </div>

          <div className="account-info">
            <span>Phone Number</span>
            <strong>{profile?.phone || "Not added yet"}</strong>
          </div>
        </div>

        <div className="account-actions">
          <Link href="/orders" className="account-action-link">
            <Package size={19} />
            My Orders
          </Link>

          <button
            type="button"
            className="account-logout-button"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            <LogOut size={18} />
            {loggingOut ? "Logging out..." : "Logout"}
          </button>
        </div>
      </section>
    </main>
  );
}
