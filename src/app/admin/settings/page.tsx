
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Store,
  Truck,
  CreditCard,
  Globe,
  Instagram,
  Facebook,
  Youtube,
  Save,
  RotateCcw,
  Mail,
  Phone,
  MapPin,
  CheckCircle2,
  Settings,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

import "../admin.css";
import "./settings.css";

type StoreSettings = {
  store_name: string;
  store_email: string;
  store_phone: string;
  store_address: string;
  delivery_charge: number;
  cod_enabled: boolean;
  online_payment_enabled: boolean;
  country: string;
  currency: string;
  timezone: string;
  instagram: string;
  facebook: string;
  youtube: string;
};

const defaultSettings: StoreSettings = {
  store_name: "ROYAL BAZAR",
  store_email: "support@royalbazar.pk",
  store_phone: "03001234567",
  store_address: "Rawalpindi, Pakistan",
  delivery_charge: 250,
  cod_enabled: true,
  online_payment_enabled: false,
  country: "Pakistan",
  currency: "PKR",
  timezone: "Asia/Karachi",
  instagram: "",
  facebook: "",
  youtube: "",
};

export default function AdminSettingsPage() {
  const supabase = createClient();

  const [settings, setSettings] =
    useState<StoreSettings>(defaultSettings);

  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadSettings() {
      try {
        const { data, error } = await supabase
          .from("store_settings")
          .select("*")
          .eq("id", true)
          .maybeSingle();

        if (error) throw error;

        if (data) {
          setSettings({
            store_name: data.store_name ?? defaultSettings.store_name,
            store_email: data.store_email ?? defaultSettings.store_email,
            store_phone: data.store_phone ?? defaultSettings.store_phone,
            store_address: data.store_address ?? defaultSettings.store_address,
            delivery_charge: 250,
            cod_enabled: data.cod_enabled ?? true,
            online_payment_enabled:
              data.online_payment_enabled ?? false,
            country: data.country ?? "Pakistan",
            currency: data.currency ?? "PKR",
            timezone: data.timezone ?? "Asia/Karachi",
            instagram: data.instagram ?? "",
            facebook: data.facebook ?? "",
            youtube: data.youtube ?? "",
          });
        }
      } catch (err) {
        console.error("Settings loading error:", err);
        setError("Unable to load settings from database.");
      } finally {
        setLoaded(true);
      }
    }

    loadSettings();
  }, [supabase]);

  function updateSetting(
    field: keyof StoreSettings,
    value: string | boolean | number
  ) {
    setSettings((previous) => ({
      ...previous,
      [field]: value,
    }));

    setSaved(false);
    setError("");
  }

  async function saveSettings(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setSaving(true);
    setSaved(false);
    setError("");

    try {
      const { error } = await supabase
        .from("store_settings")
        .upsert(
          {
            id: true,
            ...settings,
            delivery_charge: 250,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "id" }
        );

      if (error) throw error;

      setSaved(true);
    } catch (err) {
      console.error("Settings saving error:", err);
      setError("Settings could not be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function resetSettings() {
    const confirmed = window.confirm(
      "Are you sure you want to reset all settings to default?"
    );

    if (!confirmed) return;

    setSaving(true);
    setSaved(false);
    setError("");

    try {
      const { error } = await supabase
        .from("store_settings")
        .upsert(
          {
            id: true,
            ...defaultSettings,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "id" }
        );

      if (error) throw error;

      setSettings(defaultSettings);
      setSaved(true);
    } catch (err) {
      console.error("Settings reset error:", err);
      setError("Unable to reset settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="admin-settings-page">
      <header className="settings-page-header">
        <div>
          <Link href="/admin" className="settings-back-link">
            <ArrowLeft size={16} />
            Back to Dashboard
          </Link>

          <p className="settings-eyebrow">STORE CONFIGURATION</p>
          <h1>Store Settings</h1>
          <p>
            Manage your Royal Bazar store information and preferences.
          </p>
        </div>

        <div className="settings-header-icon">
          <Settings size={25} />
        </div>
      </header>

      {!loaded ? (
        <div className="settings-loading">
          Loading store settings...
        </div>
      ) : (
        <form onSubmit={saveSettings}>
          <section className="settings-panel">
            <div className="settings-section-heading">
              <div className="settings-section-icon">
                <Store size={20} />
              </div>
              <div>
                <h2>Store Information</h2>
                <p>Basic information about your online store.</p>
              </div>
            </div>

            <div className="settings-form-grid">
              <div className="settings-field">
                <label htmlFor="storeName">Store Name</label>
                <input
                  id="storeName"
                  value={settings.store_name}
                  onChange={(e) =>
                    updateSetting("store_name", e.target.value)
                  }
                  required
                />
              </div>

              <div className="settings-field">
                <label htmlFor="storeEmail">
                  <Mail size={14} /> Store Email
                </label>
                <input
                  id="storeEmail"
                  type="email"
                  value={settings.store_email}
                  onChange={(e) =>
                    updateSetting("store_email", e.target.value)
                  }
                  required
                />
              </div>

              <div className="settings-field">
                <label htmlFor="storePhone">
                  <Phone size={14} /> Contact Number
                </label>
                <input
                  id="storePhone"
                  type="tel"
                  value={settings.store_phone}
                  onChange={(e) =>
                    updateSetting("store_phone", e.target.value)
                  }
                  required
                />
              </div>

              <div className="settings-field full">
                <label htmlFor="storeAddress">
                  <MapPin size={14} /> Store Address
                </label>
                <textarea
                  id="storeAddress"
                  rows={3}
                  value={settings.store_address}
                  onChange={(e) =>
                    updateSetting("store_address", e.target.value)
                  }
                />
              </div>
            </div>
          </section>

          <section className="settings-panel">
            <div className="settings-section-heading">
              <div className="settings-section-icon">
                <Truck size={20} />
              </div>
              <div>
                <h2>Delivery Settings</h2>
                <p>Configure your standard shipping charge.</p>
              </div>
            </div>

            <div className="settings-form-grid">
              <div className="settings-field">
                <label>Standard Delivery Charge</label>
                <input value="PKR 250" readOnly />
                <small>
                  Flat PKR 250 delivery charge per complete order.
                </small>
              </div>
            </div>
          </section>

          <section className="settings-panel">
            <div className="settings-section-heading">
              <div className="settings-section-icon">
                <CreditCard size={20} />
              </div>
              <div>
                <h2>Payment Settings</h2>
                <p>Choose which payment methods your store offers.</p>
              </div>
            </div>

            <div className="settings-toggle-list">
              <div className="settings-toggle-item">
                <div>
                  <strong>Cash on Delivery (COD)</strong>
                  <span>
                    Allow customers to pay when their order arrives.
                  </span>
                </div>

                <label className="settings-switch">
                  <input
                    type="checkbox"
                    checked={settings.cod_enabled}
                    onChange={(e) =>
                      updateSetting("cod_enabled", e.target.checked)
                    }
                  />
                  <span />
                </label>
              </div>

              <div className="settings-toggle-item">
                <div>
                  <strong>Online Payments</strong>
                  <span>
                    Enable online payments after gateway integration.
                  </span>
                </div>

                <label className="settings-switch">
                  <input
                    type="checkbox"
                    checked={settings.online_payment_enabled}
                    onChange={(e) =>
                      updateSetting(
                        "online_payment_enabled",
                        e.target.checked
                      )
                    }
                  />
                  <span />
                </label>
              </div>
            </div>

            {settings.online_payment_enabled && (
              <div className="settings-info-note">
                A payment gateway must be integrated before customers
                can actually pay online.
              </div>
            )}

            {!settings.cod_enabled &&
              !settings.online_payment_enabled && (
                <div className="settings-warning-note">
                  At least one payment method should be enabled.
                </div>
              )}
          </section>

          <section className="settings-panel">
            <div className="settings-section-heading">
              <div className="settings-section-icon">
                <Globe size={20} />
              </div>
              <div>
                <h2>Regional Preferences</h2>
                <p>Set your store country, currency and timezone.</p>
              </div>
            </div>

            <div className="settings-form-grid">
              <div className="settings-field">
                <label htmlFor="country">Country</label>
                <select
                  id="country"
                  value={settings.country}
                  onChange={(e) =>
                    updateSetting("country", e.target.value)
                  }
                >
                  <option value="Pakistan">Pakistan</option>
                </select>
              </div>

              <div className="settings-field">
                <label htmlFor="currency">Currency</label>
                <select
                  id="currency"
                  value={settings.currency}
                  onChange={(e) =>
                    updateSetting("currency", e.target.value)
                  }
                >
                  <option value="PKR">PKR - Pakistani Rupee</option>
                </select>
              </div>

              <div className="settings-field full">
                <label htmlFor="timezone">Timezone</label>
                <select
                  id="timezone"
                  value={settings.timezone}
                  onChange={(e) =>
                    updateSetting("timezone", e.target.value)
                  }
                >
                  <option value="Asia/Karachi">
                    Pakistan Standard Time (PKT)
                  </option>
                </select>
              </div>
            </div>
          </section>

          <section className="settings-panel">
            <div className="settings-section-heading">
              <div className="settings-section-icon">
                <Instagram size={20} />
              </div>
              <div>
                <h2>Social Media Links</h2>
                <p>Connect your store's social media profiles.</p>
              </div>
            </div>

            <div className="settings-form-grid">
              <div className="settings-field">
                <label htmlFor="instagram">
                  <Instagram size={14} /> Instagram URL
                </label>
                <input
                  id="instagram"
                  type="url"
                  value={settings.instagram}
                  onChange={(e) =>
                    updateSetting("instagram", e.target.value)
                  }
                  placeholder="https://instagram.com/..."
                />
              </div>

              <div className="settings-field">
                <label htmlFor="facebook">
                  <Facebook size={14} /> Facebook URL
                </label>
                <input
                  id="facebook"
                  type="url"
                  value={settings.facebook}
                  onChange={(e) =>
                    updateSetting("facebook", e.target.value)
                  }
                  placeholder="https://facebook.com/..."
                />
              </div>

              <div className="settings-field full">
                <label htmlFor="youtube">
                  <Youtube size={14} /> YouTube URL
                </label>
                <input
                  id="youtube"
                  type="url"
                  value={settings.youtube}
                  onChange={(e) =>
                    updateSetting("youtube", e.target.value)
                  }
                  placeholder="https://youtube.com/..."
                />
              </div>
            </div>
          </section>

          <div className="settings-save-bar">
            <div className="settings-save-message">
              {saved && (
                <>
                  <CheckCircle2 size={17} />
                  Settings saved successfully.
                </>
              )}
              {error && <span>{error}</span>}
            </div>

            <div className="settings-save-actions">
              <button
                type="button"
                className="settings-reset-btn"
                onClick={resetSettings}
                disabled={saving}
              >
                <RotateCcw size={16} />
                Reset
              </button>

              <button
                type="submit"
                className="settings-save-btn"
                disabled={saving}
              >
                <Save size={16} />
                {saving ? "Saving..." : "Save Settings"}
              </button>
            </div>
          </div>
        </form>
      )}
    </main>
  );
}
