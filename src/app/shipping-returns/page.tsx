
"use client";

import Link from "next/link";
import { useId } from "react";

import "./shipping-returns.css";

import {
  ArrowLeft,
  ArrowRight,
  Truck,
  PackageCheck,
  ShieldCheck,
  RefreshCw,
  MapPin,
  Clock,
  ShoppingBag,
  CheckCircle2,
  Instagram,
  Facebook,
  Youtube,
} from "lucide-react";

function BrandLogo() {
  const uniqueId = useId().replace(/:/g, "");

  return (
    <Link
      href="/"
      className="shipping-logo"
      aria-label="Royal Bazar Home"
    >
      <svg
        viewBox="0 0 300 175"
        className="shipping-logo-svg"
        role="img"
        aria-label="RB Royal Bazar"
      >
        <text
          x="150"
          y="76"
          textAnchor="middle"
          className="shipping-logo-initials"
        >
          RB
        </text>

        <defs>
          <path
            id={uniqueId}
            d="M 25 80 Q 150 153 275 80"
          />
        </defs>

        <text className="shipping-logo-curved">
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

const deliverySteps = [
  {
    number: "01",
    title: "Place Your Order",
    description:
      "Explore our collection, add your favourite products to the cart and complete checkout.",
    icon: ShoppingBag,
  },
  {
    number: "02",
    title: "Order Processing",
    description:
      "Your order details are reviewed before preparation for dispatch.",
    icon: PackageCheck,
  },
  {
    number: "03",
    title: "Order Dispatch",
    description:
      "Your parcel is prepared and handed over for delivery.",
    icon: Truck,
  },
  {
    number: "04",
    title: "Receive Your Parcel",
    description:
      "Receive your order at your provided delivery address and pay through Cash on Delivery.",
    icon: CheckCircle2,
  },
];

export default function ShippingReturnsPage() {
  return (
    <main className="shipping-page">

      {/* TOP STRIP */}
      <div className="shipping-top-strip" />

      {/* HEADER */}
      <header className="shipping-header">
        <div className="shipping-header-inner">

          <BrandLogo />

          <Link href="/" className="shipping-back-link">
            <ArrowLeft size={16} />
            Back to Home
          </Link>

        </div>
      </header>

      {/* HERO */}
      <section className="shipping-hero">

        <div className="shipping-hero-content">

          <span className="shipping-eyebrow">
            DELIVERY & CUSTOMER CARE
          </span>

          <h1>
            Delivered with
            <br />
            <strong>Care & Confidence.</strong>
          </h1>

          <div className="shipping-title-line" />

          <p>
            Everything you need to know about delivery,
            shipping charges, returns and exchanges at
            Royal Bazar.
          </p>

          <Link
            href="/shop"
            className="shipping-primary-button"
          >
            Explore Collection
            <ArrowRight size={17} />
          </Link>

        </div>

        <div className="shipping-hero-visual">

          <div className="shipping-hero-image">
            <img
              src="https://images.unsplash.com/photo-1607082349566-187342175e2f?auto=format&fit=crop&w=1000&q=85"
              alt="Shopping packages and delivery collection"
            />
          </div>

          <div className="shipping-image-label">
            <span>ROYAL BAZAR</span>
            <strong>YOUR ORDER MATTERS</strong>
          </div>

          <div className="shipping-hero-decoration" />

        </div>

      </section>

      {/* DELIVERY HIGHLIGHTS */}
      <section className="shipping-highlights">

        <div className="shipping-highlight">

          <div className="shipping-highlight-icon">
            <Truck size={25} />
          </div>

          <div>
            <strong>Pakistan-wide Delivery</strong>
            <span>Delivery service across Pakistan</span>
          </div>

        </div>

        <div className="shipping-highlight">

          <div className="shipping-highlight-icon">
            <PackageCheck size={25} />
          </div>

          <div>
            <strong>Flat PKR 250</strong>
            <span>Per complete order</span>
          </div>

        </div>

        <div className="shipping-highlight">

          <div className="shipping-highlight-icon">
            <ShieldCheck size={25} />
          </div>

          <div>
            <strong>Cash on Delivery</strong>
            <span>Pay when your parcel arrives</span>
          </div>

        </div>

      </section>

      {/* SHIPPING INFORMATION */}
      <section className="shipping-information">

        <div className="shipping-section-heading">

          <span>SHIPPING INFORMATION</span>

          <h2>
            Your Order,
            <br />
            <strong>Every Step Explained.</strong>
          </h2>

          <p>
            We want your shopping journey to be simple
            and convenient from checkout to delivery.
          </p>

        </div>

        <div className="shipping-info-grid">

          <article className="shipping-info-card">

            <div className="shipping-info-icon">
              <MapPin size={25} />
            </div>

            <span>01 / DELIVERY AREA</span>

            <h3>Where We Deliver</h3>

            <p>
              Royal Bazar aims to serve customers across
              Pakistan. Delivery availability may depend
              on your location.
            </p>

          </article>

          <article className="shipping-info-card">

            <div className="shipping-info-icon">
              <PackageCheck size={25} />
            </div>

            <span>02 / SHIPPING CHARGES</span>

            <h3>Simple Delivery Fee</h3>

            <p>
              A flat PKR 250 delivery charge applies
              per complete order, regardless of the
              number of products.
            </p>

          </article>

          <article className="shipping-info-card">

            <div className="shipping-info-icon">
              <Clock size={25} />
            </div>

            <span>03 / DELIVERY TIME</span>

            <h3>Delivery Estimates</h3>

            <p>
              Delivery timelines may vary depending
              on your location, order processing
              and courier availability.
            </p>

          </article>

        </div>

      </section>

      {/* DELIVERY CHARGE */}
      <section className="shipping-charge-section">

        <div className="shipping-charge-content">

          <span>TRANSPARENT SHIPPING</span>

          <h2>
            One Simple Fee.
            <br />
            <strong>Every Complete Order.</strong>
          </h2>

          <p>
            Whether your cart contains one product or
            several, the delivery charge remains the same
            for your complete order.
          </p>

          <div className="shipping-charge-points">

            <div>
              <CheckCircle2 size={19} />
              <span>Flat delivery charge</span>
            </div>

            <div>
              <CheckCircle2 size={19} />
              <span>No per-item delivery fee</span>
            </div>

            <div>
              <CheckCircle2 size={19} />
              <span>Clear order total at checkout</span>
            </div>

          </div>

        </div>

        <div className="shipping-price-card">

          <span>DELIVERY CHARGES</span>

          <div className="shipping-price">
            <small>PKR</small>
            <strong>250</strong>
          </div>

          <div className="shipping-price-line" />

          <p>
            Per complete order
          </p>

          <span className="shipping-price-note">
            Regardless of item quantity
          </span>

        </div>

      </section>

      {/* HOW DELIVERY WORKS */}
      <section className="shipping-process">

        <div className="shipping-section-heading">

          <span>HOW IT WORKS</span>

          <h2>
            From Checkout
            <br />
            <strong>to Your Doorstep.</strong>
          </h2>

          <p>
            A simple overview of the order delivery journey.
          </p>

        </div>

        <div className="shipping-process-grid">

          {deliverySteps.map((step) => {
            const StepIcon = step.icon;

            return (
              <article
                className="shipping-process-card"
                key={step.number}
              >

                <div className="shipping-process-top">

                  <div className="shipping-process-icon">
                    <StepIcon size={25} />
                  </div>

                  <span>{step.number}</span>

                </div>

                <h3>{step.title}</h3>

                <p>{step.description}</p>

              </article>
            );
          })}

        </div>

      </section>

      {/* RETURNS AND EXCHANGES */}
      <section className="shipping-returns-section">

        <div className="shipping-returns-visual">

          <div className="shipping-returns-image">
            <img
              src="https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=1000&q=85"
              alt="Carefully packed shopping products"
            />
          </div>

          <div className="shipping-returns-decoration" />

        </div>

        <div className="shipping-returns-content">

          <span>RETURNS & EXCHANGES</span>

          <h2>
            Your Satisfaction
            <br />
            <strong>Matters to Us.</strong>
          </h2>

          <p>
            If you have a concern about a product,
            our customer support team is available
            to review your request.
          </p>

          <div className="shipping-policy-item">

            <RefreshCw size={21} />

            <div>
              <h3>Return & Exchange Requests</h3>
              <p>
                Contact our team with your order details
                and reason for requesting a return or exchange.
              </p>
            </div>

          </div>

          <div className="shipping-policy-item">

            <PackageCheck size={21} />

            <div>
              <h3>Damaged or Incorrect Items</h3>
              <p>
                Share clear photographs of the product
                and your order information so your concern
                can be reviewed.
              </p>
            </div>

          </div>

          <div className="shipping-policy-item">

            <Clock size={21} />

            <div>
              <h3>Order Cancellation</h3>
              <p>
                Contact customer support as soon as possible.
                Cancellation may depend on dispatch status.
              </p>
            </div>

          </div>

          <Link
            href="/contact"
            className="shipping-text-link"
          >
            Contact Customer Support
            <ArrowRight size={17} />
          </Link>

        </div>

      </section>

      {/* IMPORTANT NOTE */}
      <section className="shipping-note">

        <div className="shipping-note-icon">
          <ShieldCheck size={27} />
        </div>

        <div>

          <span>IMPORTANT INFORMATION</span>

          <h3>Need help with a delivery or return?</h3>

          <p>
            Please contact Royal Bazar customer support
            with your order details. Specific return,
            exchange and cancellation eligibility will
            be subject to the final official store policy.
          </p>

        </div>

        <Link href="/contact">
          Contact Us
          <ArrowRight size={16} />
        </Link>

      </section>

      {/* FINAL CTA */}
      <section className="shipping-cta">

        <div>

          <span>SHOP WITH ROYAL BAZAR</span>

          <h2>
            Find Your Everyday Essentials.
          </h2>

          <p>
            Discover men's clothing, footwear and
            accessories in one destination.
          </p>

        </div>

        <Link href="/shop" className="shipping-cta-button">
          Shop Now
          <ArrowRight size={17} />
        </Link>

      </section>

      {/* FOOTER */}
      <footer className="shipping-footer">

        <div className="shipping-footer-main">

          <div className="shipping-footer-brand">

            <BrandLogo />

            <p>
              Premium men's fashion, footwear and accessories.
            </p>

          </div>

          <div className="shipping-footer-column">

            <h3>Quick Links</h3>

            <Link href="/">Home</Link>
            <Link href="/shop">Shop</Link>
            <Link href="/about">About Us</Link>
            <Link href="/wishlist">Wishlist</Link>
            <Link href="/cart">Cart</Link>

          </div>

          <div className="shipping-footer-column">

            <h3>Customer Care</h3>

            <Link href="/contact">Contact Us</Link>
            <Link href="/faq">FAQs</Link>
            <Link href="/shipping-returns">Shipping & Returns</Link>
            <Link href="/privacy-policy">Privacy Policy</Link>
            <Link href="/terms">Terms & Conditions</Link>

          </div>

          <div className="shipping-footer-column shipping-footer-contact">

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

            <div className="shipping-social-links">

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

        <div className="shipping-footer-bottom">
          <p>© 2026 Royal Bazar. All rights reserved.</p>
          <p>Proudly Pakistani</p>
        </div>

      </footer>

    </main>
  );
}
