
import Link from "next/link";
import "./terms.css";

const termsSections = [
  {
    title: "1. Acceptance of Terms",
    text: "By accessing or using the Royal Bazar website, you agree to follow these Terms & Conditions. If you do not agree with these terms, please discontinue using our website.",
  },
  {
    title: "2. Products and Descriptions",
    text: "We aim to display accurate product descriptions, images, prices and availability. However, slight variations in product colours or appearance may occur due to screen settings, lighting or photography.",
  },
  {
    title: "3. Product Prices",
    text: "All product prices are displayed in Pakistani Rupees (PKR), unless stated otherwise. Royal Bazar reserves the right to update product prices and descriptions when necessary. The price applicable to an order will be the price shown at checkout when the order is placed.",
  },
  {
    title: "4. Orders and Confirmation",
    text: "Placing an order represents a request to purchase the selected products. Orders may require confirmation before processing. We reserve the right to cancel or decline an order in cases such as product unavailability, incorrect pricing or suspected fraudulent activity.",
  },
  {
    title: "5. Payment Methods",
    text: "Available payment methods will be displayed during checkout. Cash on Delivery may be offered where available. Customers are responsible for providing accurate information required to complete their orders.",
  },
  {
    title: "6. Shipping and Delivery",
    text: "Delivery arrangements depend on the customer's location and courier availability. Our standard delivery charge is PKR 250 per complete order. Estimated delivery times are provided as guidance and may vary due to circumstances beyond our control.",
  },
  {
    title: "7. Returns and Exchanges",
    text: "Return and exchange requests are subject to Royal Bazar's Shipping & Returns Policy. Customers should review the applicable eligibility conditions and contact our support team before sending an item back.",
  },
  {
    title: "8. Customer Responsibilities",
    text: "Customers must provide accurate names, contact numbers and delivery addresses. Royal Bazar is not responsible for delivery issues caused by incorrect or incomplete information provided during checkout.",
  },
  {
    title: "9. Intellectual Property",
    text: "Website content, including the Royal Bazar name, logo, graphics, text and original design elements, may not be copied, reproduced or used commercially without appropriate permission.",
  },
  {
    title: "10. Website Availability",
    text: "We aim to keep our website accessible and functioning properly. However, temporary interruptions may occur because of maintenance, technical issues or other circumstances.",
  },
  {
    title: "11. Limitation of Liability",
    text: "To the extent permitted by applicable law, Royal Bazar will not be responsible for indirect losses arising from temporary website interruptions, third-party service failures or circumstances outside our reasonable control.",
  },
  {
    title: "12. Changes to These Terms",
    text: "Royal Bazar may update these Terms & Conditions when necessary. Updated terms will be published on this page, and continued use of the website after publication indicates acceptance of the updated terms.",
  },
  {
    title: "13. Contact Information",
    text: "For questions about these Terms & Conditions, orders or store policies, please contact our support team through the Contact Us page.",
  },
];

export default function TermsPage() {
  return (
    <main className="terms-page">
      <div className="terms-top-space" />

      <header className="terms-header">
        <div className="terms-header-inner">
          <Link href="/" className="terms-logo">
            <span className="terms-logo-rb">RB</span>
            <span className="terms-logo-name">ROYAL BAZAR</span>
          </Link>

          <nav className="terms-nav">
            <Link href="/">Home</Link>
            <Link href="/shop">Shop</Link>
            <Link href="/about">About Us</Link>
            <Link href="/contact">Contact</Link>
          </nav>

          <Link href="/shop" className="terms-shop-link">
            Explore Store <span>↗</span>
          </Link>
        </div>
      </header>

      <section className="terms-hero">
        <div className="terms-hero-content">
          <span className="terms-eyebrow">
            CLEAR RULES. BETTER SHOPPING.
          </span>

          <h1>
            Terms & <span>Conditions</span>
          </h1>

          <div className="terms-line" />

          <p>
            Please read the terms that guide your shopping
            experience with Royal Bazar.
          </p>

          <div className="terms-breadcrumb">
            <Link href="/">Home</Link>
            <span>/</span>
            <span>Terms & Conditions</span>
          </div>
        </div>
      </section>

      <section className="terms-main">
        <div className="terms-intro">
          <div className="terms-intro-icon">✦</div>

          <div>
            <span className="terms-small-label">
              ROYAL BAZAR
            </span>

            <h2>Our Shopping Terms</h2>

            <p>
              These terms explain the basic conditions for using
              our online store, placing orders and purchasing
              products from Royal Bazar.
            </p>
          </div>
        </div>

        <div className="terms-content">
          <aside className="terms-sidebar">
            <span className="terms-sidebar-title">
              QUICK NAVIGATION
            </span>

            {termsSections.map((section, index) => (
              <a
                key={section.title}
                href={`#terms-section-${index + 1}`}
              >
                {section.title}
              </a>
            ))}
          </aside>

          <div className="terms-sections">
            {termsSections.map((section, index) => (
              <article
                className="terms-section"
                id={`terms-section-${index + 1}`}
                key={section.title}
              >
                <span className="terms-section-number">
                  {(index + 1).toString().padStart(2, "0")}
                </span>

                <div>
                  <h3>{section.title}</h3>
                  <p>{section.text}</p>
                </div>
              </article>
            ))}

            <div className="terms-note">
              <span>✦</span>

              <p>
                Thank you for choosing Royal Bazar. We appreciate
                your trust and look forward to serving you.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="terms-contact">
        <span>HAVE ANY QUESTIONS?</span>

        <h2>We're Happy to Help.</h2>

        <p>
          If anything about our store policies is unclear,
          our team is here to assist you.
        </p>

        <Link href="/contact">
          Contact Us <span>→</span>
        </Link>
      </section>

      <footer className="terms-footer">
        <div className="terms-footer-inner">
          <Link href="/" className="terms-footer-logo">
            <span>RB</span>
            <small>ROYAL BAZAR</small>
          </Link>

          <p>Premium men's fashion, footwear and accessories.</p>

          <div className="terms-footer-links">
            <Link href="/about">About Us</Link>
            <Link href="/shipping-returns">Shipping & Returns</Link>
            <Link href="/privacy-policy">Privacy Policy</Link>
            <Link href="/terms">Terms & Conditions</Link>
          </div>
        </div>

        <div className="terms-footer-bottom">
          <span>
            © 2026 Royal Bazar. All rights reserved.
          </span>

          <span>Designed with elegance.</span>
        </div>
      </footer>
    </main>
  );
}
