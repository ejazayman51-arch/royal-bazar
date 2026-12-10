
import Link from "next/link";
import "./privacy-policy.css";

const sections = [
  {
    title: "1. Information We Collect",
    text: "When you visit Royal Bazar or place an order, we may collect information such as your name, phone number, email address, shipping address and order details. This information helps us process orders and provide customer support.",
  },
  {
    title: "2. How We Use Your Information",
    text: "We use collected information to process and deliver orders, communicate order updates, respond to customer questions, improve our website and provide a better shopping experience.",
  },
  {
    title: "3. Payment Information",
    text: "Royal Bazar may offer different payment methods, including Cash on Delivery. We do not intend to store sensitive payment card details on our website. Any online payment processing will be handled through the relevant payment provider, if available.",
  },
  {
    title: "4. Sharing of Information",
    text: "We do not sell customers' personal information. We may share necessary order details with delivery partners or service providers when required to complete an order or operate our services.",
  },
  {
    title: "5. Cookies and Website Data",
    text: "Our website may use cookies or similar technologies to remember preferences, understand website activity and improve website performance. You can manage cookies through your browser settings.",
  },
  {
    title: "6. Data Security",
    text: "We take reasonable steps to protect customer information against unauthorized access, misuse or disclosure. However, no method of transmitting or storing information online can be guaranteed to be completely secure.",
  },
  {
    title: "7. Third-Party Services",
    text: "Our website may contain links or integrations with third-party services. Their privacy practices are governed by their own policies, and we encourage customers to review those policies before using their services.",
  },
  {
    title: "8. Your Privacy Choices",
    text: "You may contact us to ask about the personal information associated with your orders or to request correction of inaccurate information, subject to applicable requirements.",
  },
  {
    title: "9. Policy Updates",
    text: "We may update this Privacy Policy when our website, services or business practices change. Any updated version will be published on this page.",
  },
  {
    title: "10. Contact Us",
    text: "If you have questions about this Privacy Policy or how your information is handled, please contact the Royal Bazar support team through our Contact Us page.",
  },
];

export default function PrivacyPolicyPage() {
  return (
    <main className="privacy-page">
      <div className="privacy-top-space" />

      <header className="privacy-header">
        <div className="privacy-header-inner">
          <Link href="/" className="privacy-logo">
            <span className="privacy-logo-rb">RB</span>
            <span className="privacy-logo-name">ROYAL BAZAR</span>
          </Link>

          <nav className="privacy-nav">
            <Link href="/">Home</Link>
            <Link href="/shop">Shop</Link>
            <Link href="/about">About Us</Link>
            <Link href="/contact">Contact</Link>
          </nav>

          <Link href="/shop" className="privacy-shop-link">
            Explore Store <span>↗</span>
          </Link>
        </div>
      </header>

      <section className="privacy-hero">
        <div className="privacy-hero-content">
          <span className="privacy-eyebrow">
            YOUR PRIVACY MATTERS
          </span>

          <h1>
            Privacy <span>Policy</span>
          </h1>

          <div className="privacy-line" />

          <p>
            Your trust matters to us. Learn how Royal Bazar
            collects, uses and protects your information.
          </p>

          <div className="privacy-breadcrumb">
            <Link href="/">Home</Link>
            <span>/</span>
            <span>Privacy Policy</span>
          </div>
        </div>
      </section>

      <section className="privacy-main">
        <div className="privacy-intro">
          <div className="privacy-intro-icon">✦</div>

          <div>
            <span className="privacy-small-label">
              ROYAL BAZAR
            </span>

            <h2>Your Information, Our Responsibility</h2>

            <p>
              This Privacy Policy explains how information may be
              collected and used when you browse our website or
              purchase products from Royal Bazar.
            </p>
          </div>
        </div>

        <div className="privacy-content">
          <aside className="privacy-sidebar">
            <span className="privacy-sidebar-title">
              ON THIS PAGE
            </span>

            {sections.map((section, index) => (
              <a
                key={section.title}
                href={`#privacy-section-${index + 1}`}
              >
                {section.title}
              </a>
            ))}
          </aside>

          <div className="privacy-sections">
            {sections.map((section, index) => (
              <article
                className="privacy-section"
                id={`privacy-section-${index + 1}`}
                key={section.title}
              >
                <span className="privacy-section-number">
                  {(index + 1).toString().padStart(2, "0")}
                </span>

                <div>
                  <h3>{section.title}</h3>
                  <p>{section.text}</p>
                </div>
              </article>
            ))}

            <div className="privacy-note">
              <span>✦</span>
              <p>
                By using the Royal Bazar website, you acknowledge
                that you have read this Privacy Policy.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="privacy-contact">
        <span>NEED MORE INFORMATION?</span>

        <h2>We're Here to Help.</h2>

        <p>
          Have a question about your privacy or personal information?
          Get in touch with our team.
        </p>

        <Link href="/contact">
          Contact Us <span>→</span>
        </Link>
      </section>

      <footer className="privacy-footer">
        <div className="privacy-footer-inner">
          <Link href="/" className="privacy-footer-logo">
            <span>RB</span>
            <small>ROYAL BAZAR</small>
          </Link>

          <p>Premium men's fashion, footwear and accessories.</p>

          <div className="privacy-footer-links">
            <Link href="/about">About Us</Link>
            <Link href="/shipping-returns">Shipping & Returns</Link>
            <Link href="/privacy-policy">Privacy Policy</Link>
            <Link href="/terms">Terms & Conditions</Link>
          </div>
        </div>

        <div className="privacy-footer-bottom">
          <span>
            © 2026 Royal Bazar. All rights reserved.
          </span>

          <span>Designed with elegance.</span>
        </div>
      </footer>
    </main>
  );
}
