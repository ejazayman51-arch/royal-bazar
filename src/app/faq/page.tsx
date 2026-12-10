
"use client";

import Link from "next/link";
import { useId, useState } from "react";

import "./faq.css";

import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Truck,
  PackageCheck,
  ShieldCheck,
  ShoppingBag,
  RefreshCw,
  CreditCard,
  Instagram,
  Facebook,
  Youtube,
  HelpCircle,
} from "lucide-react";

function BrandLogo() {
  const uniqueId = useId().replace(/:/g, "");

  return (
    <Link href="/" className="faq-logo" aria-label="Royal Bazar Home">
      <svg
        viewBox="0 0 300 175"
        className="faq-logo-svg"
        role="img"
        aria-label="RB Royal Bazar"
      >
        <text
          x="150"
          y="76"
          textAnchor="middle"
          className="faq-logo-initials"
        >
          RB
        </text>

        <defs>
          <path id={uniqueId} d="M 25 80 Q 150 153 275 80" />
        </defs>

        <text className="faq-logo-curved">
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

const faqCategories = [
  {
    title: "Orders & Shopping",
    icon: ShoppingBag,
    questions: [
      {
        question: "How can I place an order?",
        answer:
          "Browse our Shop page, select your favourite product, choose the available options and add it to your cart. Proceed to checkout, enter your delivery details and place your order.",
      },
      {
        question: "Can I order more than one product?",
        answer:
          "Yes! You can add multiple products to your cart and place them together in one complete order.",
      },
      {
        question: "How can I check my order details?",
        answer:
          "For order-related questions, contact our customer support and provide your order information. Order tracking functionality will be available once the order system is connected.",
      },
      {
        question: "Are the products available in different sizes?",
        answer:
          "Available sizes and product options will be displayed on the relevant product detail page.",
      },
    ],
  },
  {
    title: "Delivery & Shipping",
    icon: Truck,
    questions: [
      {
        question: "Do you deliver across Pakistan?",
        answer:
          "Royal Bazar aims to provide delivery services across Pakistan. Delivery availability can depend on your location.",
      },
      {
        question: "What are the delivery charges?",
        answer:
          "A flat delivery charge of PKR 250 applies per complete order, regardless of the number of products in that order.",
      },
      {
        question: "How long does delivery take?",
        answer:
          "Delivery timelines may vary depending on your location and order processing. The estimated delivery time should be confirmed when your order is placed.",
      },
      {
        question: "Can I change my delivery address?",
        answer:
          "If you need to update your delivery address, contact customer support as soon as possible. Changes may not be possible once an order has been dispatched.",
      },
    ],
  },
  {
    title: "Payments",
    icon: CreditCard,
    questions: [
      {
        question: "Which payment method is available?",
        answer:
          "Cash on Delivery (COD) is the payment method currently planned for Royal Bazar orders.",
      },
      {
        question: "When do I pay for my order?",
        answer:
          "With Cash on Delivery, you pay the order amount when your parcel arrives.",
      },
      {
        question: "Is delivery included in the product price?",
        answer:
          "No. A separate flat delivery charge of PKR 250 is added once per complete order.",
      },
    ],
  },
  {
    title: "Returns & Exchanges",
    icon: RefreshCw,
    questions: [
      {
        question: "Can I return or exchange a product?",
        answer:
          "Please contact customer support with your order details and the reason for your request. Return and exchange eligibility will be subject to the official Royal Bazar policy.",
      },
      {
        question: "What should I do if I receive a damaged item?",
        answer:
          "Contact customer support and share your order details along with clear photographs of the damaged product so your concern can be reviewed.",
      },
      {
        question: "Can I cancel my order?",
        answer:
          "If you need to cancel an order, contact customer support as soon as possible. Cancellation may depend on the order's processing or dispatch status.",
      },
    ],
  },
];

export default function FAQPage() {
  const [activeCategory, setActiveCategory] = useState(0);
  const [openQuestion, setOpenQuestion] = useState<number | null>(0);

  const selectedCategory = faqCategories[activeCategory];

  function toggleQuestion(index: number) {
    setOpenQuestion((previous) =>
      previous === index ? null : index
    );
  }

  function changeCategory(index: number) {
    setActiveCategory(index);
    setOpenQuestion(0);
  }

  return (
    <main className="faq-page">

      {/* TOP STRIP */}

      <div className="faq-top-strip" />

      {/* HEADER */}

      <header className="faq-header">
        <div className="faq-header-inner">

          <BrandLogo />

          <Link href="/" className="faq-back-link">
            <ArrowLeft size={16} />
            Back to Home
          </Link>

        </div>
      </header>

      {/* HERO */}

      <section className="faq-hero">

        <div className="faq-hero-content">

          <span className="faq-eyebrow">
            WE'RE HERE TO HELP
          </span>

          <h1>
            Frequently Asked
            <br />
            <strong>Questions.</strong>
          </h1>

          <div className="faq-title-line" />

          <p>
            Find answers to common questions about shopping,
            orders, delivery, payments and more at Royal Bazar.
          </p>

          <Link href="/contact" className="faq-primary-button">
            Contact Support
            <ArrowRight size={17} />
          </Link>

        </div>

        <div className="faq-hero-visual">

          <div className="faq-hero-image">
            <img
              src="https://images.unsplash.com/photo-1603252109303-2751441dd157?auto=format&fit=crop&w=1000&q=85"
              alt="Men's clothing collection"
            />
          </div>

          <div className="faq-image-label">
            <span>ROYAL BAZAR</span>
            <strong>YOUR QUESTIONS MATTER</strong>
          </div>

          <div className="faq-hero-decoration" />

        </div>

      </section>

      {/* FAQ SECTION */}

      <section className="faq-main-section">

        <div className="faq-section-heading">

          <span>HELP CENTRE</span>

          <h2>
            How Can We
            <br />
            <strong>Help You?</strong>
          </h2>

          <p>
            Select a category below to find the information
            you're looking for.
          </p>

        </div>

        {/* CATEGORIES */}

        <div className="faq-category-list">

          {faqCategories.map((category, index) => {
            const CategoryIcon = category.icon;

            return (
              <button
                type="button"
                key={category.title}
                className={`faq-category-button ${
                  activeCategory === index
                    ? "faq-category-active"
                    : ""
                }`}
                onClick={() => changeCategory(index)}
              >
                <CategoryIcon size={19} />

                <span>{category.title}</span>
              </button>
            );
          })}

        </div>

        {/* QUESTIONS */}

        <div className="faq-questions-wrapper">

          <div className="faq-questions-heading">

            <div className="faq-heading-icon">
              <selectedCategory.icon size={23} />
            </div>

            <div>
              <span>EXPLORE ANSWERS</span>
              <h3>{selectedCategory.title}</h3>
            </div>

          </div>

          <div className="faq-questions-list">

            {selectedCategory.questions.map((item, index) => {
              const isOpen = openQuestion === index;

              return (
                <article
                  className={`faq-item ${
                    isOpen ? "faq-item-open" : ""
                  }`}
                  key={item.question}
                >

                  <button
                    type="button"
                    className="faq-question-button"
                    aria-expanded={isOpen}
                    onClick={() => toggleQuestion(index)}
                  >

                    <span className="faq-question-number">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <span className="faq-question-text">
                      {item.question}
                    </span>

                    <ChevronDown
                      size={19}
                      className="faq-chevron"
                    />

                  </button>

                  {isOpen && (
                    <div className="faq-answer">
                      <p>{item.answer}</p>
                    </div>
                  )}

                </article>
              );
            })}

          </div>

          <div className="faq-count">
            Showing {selectedCategory.questions.length} questions
          </div>

        </div>

      </section>

      {/* HELP CARDS */}

      <section className="faq-help-section">

        <div className="faq-section-heading">

          <span>NEED MORE ASSISTANCE?</span>

          <h2>
            We're Always
            <br />
            <strong>Happy to Help.</strong>
          </h2>

        </div>

        <div className="faq-help-grid">

          <article className="faq-help-card">

            <div className="faq-help-icon">
              <Truck size={26} />
            </div>

            <h3>Delivery Support</h3>

            <p>
              Need help with delivery information or your
              shipping address?
            </p>

            <Link href="/contact">
              Get Assistance
              <ArrowRight size={15} />
            </Link>

          </article>

          <article className="faq-help-card">

            <div className="faq-help-icon">
              <PackageCheck size={26} />
            </div>

            <h3>Order Questions</h3>

            <p>
              Have a question about placing or managing
              your order?
            </p>

            <Link href="/contact">
              Contact Us
              <ArrowRight size={15} />
            </Link>

          </article>

          <article className="faq-help-card">

            <div className="faq-help-icon">
              <ShieldCheck size={26} />
            </div>

            <h3>Payment Assistance</h3>

            <p>
              Learn more about Cash on Delivery and
              payment information.
            </p>

            <Link href="/contact">
              Ask a Question
              <ArrowRight size={15} />
            </Link>

          </article>

        </div>

      </section>

      {/* DELIVERY INFORMATION */}

      <section className="faq-delivery-strip">

        <div className="faq-delivery-item">
          <Truck size={25} />
          <div>
            <strong>Pakistan-wide Delivery</strong>
            <span>Delivery service across Pakistan</span>
          </div>
        </div>

        <div className="faq-delivery-item">
          <PackageCheck size={25} />
          <div>
            <strong>Flat Delivery Charges</strong>
            <span>PKR 250 per complete order</span>
          </div>
        </div>

        <div className="faq-delivery-item">
          <ShieldCheck size={25} />
          <div>
            <strong>Cash on Delivery</strong>
            <span>Pay when your order arrives</span>
          </div>
        </div>

      </section>

      {/* FINAL CTA */}

      <section className="faq-cta">

        <div>
          <span>STILL HAVE QUESTIONS?</span>

          <h2>
            Let's Talk. We're Listening.
          </h2>

          <p>
            Reach out to our team and we'll be happy to help.
          </p>
        </div>

        <Link href="/contact" className="faq-cta-button">
          Contact Us
          <ArrowRight size={17} />
        </Link>

      </section>

      {/* FOOTER */}

      <footer className="faq-footer">

        <div className="faq-footer-main">

          <div className="faq-footer-brand">

            <BrandLogo />

            <p>
              Premium men's fashion, footwear and accessories.
            </p>

          </div>

          <div className="faq-footer-column">

            <h3>Quick Links</h3>

            <Link href="/">Home</Link>
            <Link href="/shop">Shop</Link>
            <Link href="/about">About Us</Link>
            <Link href="/wishlist">Wishlist</Link>

          </div>

          <div className="faq-footer-column">

            <h3>Customer Care</h3>

            <Link href="/contact">Contact Us</Link>
            <Link href="/faq">FAQs</Link>
            <Link href="/shipping-returns">Shipping & Returns</Link>

          </div>

          <div className="faq-footer-column faq-footer-contact">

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

            <div className="faq-social-links">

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

        <div className="faq-footer-bottom">
          <p>© 2026 Royal Bazar. All rights reserved.</p>
          <p>Proudly Pakistani</p>
        </div>

      </footer>

    </main>
  );
}
