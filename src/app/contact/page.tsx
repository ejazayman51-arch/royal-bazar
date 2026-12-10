
"use client";

import Link from "next/link";
import { useId, useState } from "react";

import "./contact.css";

import {
  ArrowLeft,
  ArrowRight,
  Truck,
  ShieldCheck,
  PackageCheck,
  Mail,
  Phone,
  MapPin,
  Clock,
  Send,
  Instagram,
  Facebook,
  Youtube,
  CheckCircle2,
} from "lucide-react";

function BrandLogo() {
  const uniqueId = useId().replace(/:/g, "");

  return (
    <Link href="/" className="contact-logo" aria-label="Royal Bazar Home">
      <svg
        viewBox="0 0 300 175"
        className="contact-logo-svg"
        role="img"
        aria-label="RB Royal Bazar"
      >
        <text
          x="150"
          y="76"
          textAnchor="middle"
          className="contact-logo-initials"
        >
          RB
        </text>

        <defs>
          <path id={uniqueId} d="M 25 80 Q 150 153 275 80" />
        </defs>

        <text className="contact-logo-curved">
          <textPath
            href={`#${uniqueId}`}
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

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "General Inquiry",
    message: "",
  });

  const [submitted, setSubmitted] = useState(false);

  function handleChange(
    event: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
  }

  return (
    <main className="contact-page">

      {/* TOP STRIP */}

      <div className="contact-top-strip" />

      {/* HEADER */}

      <header className="contact-header">
        <div className="contact-header-inner">

          <BrandLogo />

          <Link href="/" className="contact-back-link">
            <ArrowLeft size={16} />
            Back to Home
          </Link>

        </div>
      </header>

      {/* HERO */}

      <section className="contact-hero">

        <div className="contact-hero-content">

          <span className="contact-eyebrow">
            WE WOULD LOVE TO HEAR FROM YOU
          </span>

          <h1>
            Let's Start a
            <br />
            <strong>Conversation.</strong>
          </h1>

          <div className="contact-title-line" />

          <p>
            Have a question about an order, our products or delivery?
            Our team is here to help make your Royal Bazar experience
            simple and enjoyable.
          </p>

          <div className="contact-hero-note">
            <Mail size={18} />
            <span>We're always happy to help.</span>
          </div>

        </div>

        <div className="contact-hero-visual">

          <div className="contact-hero-image">
            <img
              src="https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=1000&q=85"
              alt="Royal Bazar men's fashion collection"
            />
          </div>

          <div className="contact-image-label">
            <span>ROYAL BAZAR</span>
            <strong>HERE FOR YOU</strong>
          </div>

          <div className="contact-hero-decoration" />

        </div>

      </section>

      {/* CONTACT INFORMATION */}

      <section className="contact-information">

        <div className="contact-section-heading">

          <span>GET IN TOUCH</span>

          <h2>
            We're Just a
            <br />
            <strong>Message Away.</strong>
          </h2>

          <p>
            Choose the best way to reach us. We're ready to assist
            you with your shopping queries.
          </p>

        </div>

        <div className="contact-info-grid">

          <article className="contact-info-card">

            <div className="contact-info-icon">
              <Mail size={24} />
            </div>

            <span>EMAIL SUPPORT</span>

            <h3>Email Us</h3>

            <p>
              For general questions and order assistance.
            </p>

            <a href="mailto:support@royalbazar.pk">
              support@royalbazar.pk
            </a>

          </article>

          <article className="contact-info-card">

            <div className="contact-info-icon">
              <Phone size={24} />
            </div>

            <span>PHONE SUPPORT</span>

            <h3>Call Us</h3>

            <p>
              Speak with our customer support team.
            </p>

            <span className="contact-detail-pending">
              Contact number coming soon
            </span>

          </article>

          <article className="contact-info-card">

            <div className="contact-info-icon">
              <MapPin size={24} />
            </div>

            <span>OUR SERVICE AREA</span>

            <h3>Pakistan</h3>

            <p>
              We aim to serve customers across Pakistan.
            </p>

            <span className="contact-detail-pending">
              Pakistan-wide delivery
            </span>

          </article>

        </div>

      </section>

      {/* CONTACT FORM */}

      <section className="contact-form-section">

        <div className="contact-form-intro">

          <span>CONTACT FORM</span>

          <h2>
            Send Us a
            <br />
            <strong>Message.</strong>
          </h2>

          <p>
            Fill out the form and share your question with us.
            Please provide accurate details so we can assist you.
          </p>

          <div className="contact-form-points">

            <div>
              <CheckCircle2 size={19} />
              <span>Order-related assistance</span>
            </div>

            <div>
              <CheckCircle2 size={19} />
              <span>Product information</span>
            </div>

            <div>
              <CheckCircle2 size={19} />
              <span>Delivery and general queries</span>
            </div>

          </div>

          <div className="contact-working-hours">

            <Clock size={21} />

            <div>
              <strong>Customer Support</strong>
              <p>We're here to help with your queries.</p>
            </div>

          </div>

        </div>

        <div className="contact-form-wrapper">

          {submitted ? (

            <div className="contact-success">

              <div className="contact-success-icon">
                <CheckCircle2 size={42} />
              </div>

              <span>MESSAGE SUBMITTED</span>

              <h2>Thank You!</h2>

              <p>
                Your message has been accepted in this demo.
                No email has been sent because the contact form
                is not connected to a backend yet.
              </p>

              <button
                type="button"
                className="contact-reset-button"
                onClick={() => {
                  setSubmitted(false);
                  setFormData({
                    name: "",
                    email: "",
                    phone: "",
                    subject: "General Inquiry",
                    message: "",
                  });
                }}
              >
                Send Another Message
                <ArrowRight size={17} />
              </button>

            </div>

          ) : (

            <form
              className="contact-form"
              onSubmit={handleSubmit}
            >

              <div className="contact-form-heading">
                <h3>Write to Us</h3>
                <p>All fields marked with * are required.</p>
              </div>

              <div className="contact-input-grid">

                <div className="contact-field">

                  <label htmlFor="contact-name">
                    Full Name *
                  </label>

                  <input
                    id="contact-name"
                    name="name"
                    type="text"
                    placeholder="Enter your full name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                  />

                </div>

                <div className="contact-field">

                  <label htmlFor="contact-email">
                    Email Address *
                  </label>

                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    placeholder="Enter your email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                  />

                </div>

                <div className="contact-field">

                  <label htmlFor="contact-phone">
                    Phone Number
                  </label>

                  <input
                    id="contact-phone"
                    name="phone"
                    type="tel"
                    placeholder="03XX XXXXXXX"
                    value={formData.phone}
                    onChange={handleChange}
                  />

                </div>

                <div className="contact-field">

                  <label htmlFor="contact-subject">
                    Subject *
                  </label>

                  <select
                    id="contact-subject"
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    required
                  >
                    <option>General Inquiry</option>
                    <option>Order Status</option>
                    <option>Product Information</option>
                    <option>Delivery Question</option>
                    <option>Return or Exchange</option>
                    <option>Other</option>
                  </select>

                </div>

              </div>

              <div className="contact-field contact-message-field">

                <label htmlFor="contact-message">
                  Your Message *
                </label>

                <textarea
                  id="contact-message"
                  name="message"
                  rows={6}
                  placeholder="Write your message here..."
                  value={formData.message}
                  onChange={handleChange}
                  required
                />

              </div>

              <button
                type="submit"
                className="contact-submit-button"
              >
                Send Message
                <Send size={17} />
              </button>

              <p className="contact-form-disclaimer">
                This is currently a frontend demo form.
              </p>

            </form>

          )}

        </div>

      </section>

      {/* CUSTOMER SUPPORT */}

      <section className="contact-support">

        <div className="contact-support-heading">

          <span>HOW CAN WE HELP?</span>

          <h2>
            Here for Every
            <br />
            <strong>Shopping Step.</strong>
          </h2>

        </div>

        <div className="contact-support-grid">

          <div className="contact-support-item">
            <Truck size={29} />

            <h3>Delivery Assistance</h3>

            <p>
              Questions about delivery across Pakistan?
              We're happy to help.
            </p>
          </div>

          <div className="contact-support-item">
            <PackageCheck size={29} />

            <h3>Order Support</h3>

            <p>
              Need help with your order details?
              Send us your query.
            </p>
          </div>

          <div className="contact-support-item">
            <ShieldCheck size={29} />

            <h3>Secure Shopping</h3>

            <p>
              Cash on Delivery is available for your convenience.
            </p>
          </div>

        </div>

      </section>

      {/* FINAL CTA */}

      <section className="contact-cta">

        <div>

          <span>EXPLORE ROYAL BAZAR</span>

          <h2>
            Your Style. Your Collection.
          </h2>

          <p>
            Discover men's fashion, footwear and accessories
            selected for everyday style.
          </p>

        </div>

        <Link href="/shop" className="contact-cta-button">
          Explore Collection
          <ArrowRight size={17} />
        </Link>

      </section>

      {/* FOOTER */}

      <footer className="contact-footer">

        <div className="contact-footer-main">

          <div className="contact-footer-brand">

            <BrandLogo />

            <p>
              Premium men's fashion, footwear and accessories.
            </p>

          </div>

          <div className="contact-footer-column">

            <h3>Quick Links</h3>

            <Link href="/">Home</Link>
            <Link href="/shop">Shop</Link>
            <Link href="/about">About Us</Link>
            <Link href="/wishlist">Wishlist</Link>

          </div>

          <div className="contact-footer-column">

            <h3>Customer Care</h3>

            <Link href="/contact">Contact Us</Link>
            <Link href="/faq">FAQs</Link>
            <Link href="/shipping-returns">Shipping & Returns</Link>

          </div>

          <div className="contact-footer-column contact-footer-contact">

            <h3>Delivery & Support</h3>

            <p>
              <Truck size={17} />
              Pakistan-wide delivery
            </p>

            <p>
              <PackageCheck size={17} />
              PKR 250 per complete order
            </p>

            <p>
              <ShieldCheck size={17} />
              Cash on Delivery
            </p>

            <div className="contact-social-links">

              <Link href="/contact" aria-label="Facebook">
                <Facebook size={17} />
              </Link>

              <Link href="/contact" aria-label="Instagram">
                <Instagram size={17} />
              </Link>

              <Link href="/contact" aria-label="YouTube">
                <Youtube size={17} />
              </Link>

            </div>

          </div>

        </div>

        <div className="contact-footer-bottom">
          <p>© 2026 Royal Bazar. All rights reserved.</p>
          <p>Proudly Pakistani</p>
        </div>

      </footer>

    </main>
  );
}
