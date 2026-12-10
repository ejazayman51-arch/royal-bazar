
"use client";

import Link from "next/link";
import { useId } from "react";

import "./about.css";

import {
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  Truck,
  Heart,
  ShoppingBag,
  PackageCheck,
  Instagram,
  Facebook,
  Youtube,
  Award,
  Gem,
} from "lucide-react";

function BrandLogo() {
  const uniqueId = useId().replace(/:/g, "");

  return (
    <Link href="/" className="about-logo" aria-label="Royal Bazar Home">
      <svg
        viewBox="0 0 300 175"
        className="about-logo-svg"
        role="img"
        aria-label="RB Royal Bazar"
      >
        <text
          x="150"
          y="76"
          textAnchor="middle"
          className="about-logo-initials"
        >
          RB
        </text>

        <defs>
          <path
            id={uniqueId}
            d="M 25 80 Q 150 153 275 80"
          />
        </defs>

        <text className="about-logo-curved">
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

export default function AboutPage() {
  return (
    <main className="about-page">

      {/* TOP STRIP */}

      <div className="about-top-strip" />

      {/* HEADER */}

      <header className="about-header">
        <div className="about-header-inner">
          <BrandLogo />

          <Link href="/" className="about-back-link">
            <ArrowLeft size={16} />
            Back to Home
          </Link>
        </div>
      </header>

      {/* HERO */}

      <section className="about-hero">

        <div className="about-hero-content">

          <span className="about-eyebrow">
            THE STORY OF ROYAL BAZAR
          </span>

          <h1>
            A Touch of
            <br />
            <strong>Everyday Luxury.</strong>
          </h1>

          <div className="about-title-line" />

          <p>
            Bringing together timeless style, quality essentials
            and carefully selected products for the modern man.
          </p>

          <Link href="/shop" className="about-primary-button">
            Explore Collection
            <ArrowRight size={17} />
          </Link>

        </div>

        <div className="about-hero-visual">

          <div className="about-hero-image">
            <img
              src="https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=1000&q=85"
              alt="Premium men's formal shirt collection"
            />
          </div>

          <div className="about-image-label">
            <span>ROYAL BAZAR</span>
            <strong>STYLE WITH PURPOSE</strong>
          </div>

          <div className="about-hero-decoration" />

        </div>

      </section>

      {/* INTRODUCTION */}

      <section className="about-intro">

        <div className="about-intro-label">
          <span>01</span>
          <p>WHO WE ARE</p>
        </div>

        <div className="about-intro-content">

          <h2>
            More Than Shopping.
            <br />
            A Better Way to Style.
          </h2>

          <p>
            Royal Bazar is an online shopping destination focused
            on men's fashion, footwear and everyday accessories.
            Our goal is to make discovering stylish essentials
            simple, convenient and enjoyable.
          </p>

          <p>
            From wardrobe basics to carefully selected accessories,
            we bring together products that combine practical use
            with a refined look.
          </p>

        </div>

      </section>

      {/* VALUES */}

      <section className="about-values">

        <div className="about-section-heading">

          <span>WHAT DEFINES US</span>

          <h2>
            The Royal Bazar
            <br />
            <strong>Promise.</strong>
          </h2>

          <p>
            The values behind every collection and every shopping
            experience.
          </p>

        </div>

        <div className="about-values-grid">

          <article className="about-value-card">
            <div className="about-value-icon">
              <Gem size={27} />
            </div>

            <span>01</span>

            <h3>Timeless Style</h3>

            <p>
              Carefully selected fashion and accessories
              designed to complement everyday style.
            </p>
          </article>

          <article className="about-value-card">
            <div className="about-value-icon">
              <Award size={27} />
            </div>

            <span>02</span>

            <h3>Quality Focus</h3>

            <p>
              We aim to bring together useful products with
              thoughtful designs and dependable quality.
            </p>
          </article>

          <article className="about-value-card">
            <div className="about-value-icon">
              <Heart size={27} />
            </div>

            <span>03</span>

            <h3>Customer First</h3>

            <p>
              A simple shopping journey with clear information
              and a customer-focused approach.
            </p>
          </article>

        </div>

      </section>

      {/* COLLECTION SECTION */}

      <section className="about-collection">

        <div className="about-collection-image">
          <img
            src="https://images.unsplash.com/photo-1603252109303-2751441dd157?auto=format&fit=crop&w=1000&q=85"
            alt="Men's clothing and traditional fashion collection"
          />
        </div>

        <div className="about-collection-content">

          <span>OUR COLLECTION</span>

          <h2>
            Everything You Need.
            <br />
            One Royal Destination.
          </h2>

          <p>
            Discover a growing selection of men's clothing,
            footwear, watches, bags and accessories in one place.
            Find everyday essentials and pieces that complete
            your personal style.
          </p>

          <Link href="/shop" className="about-text-link">
            Discover Our Products
            <ArrowRight size={17} />
          </Link>

        </div>

      </section>

      {/* SHOPPING BENEFITS */}

      <section className="about-benefits">

        <div className="about-section-heading">
          <span>SHOP WITH CONFIDENCE</span>
          <h2>A Convenient Shopping Experience.</h2>
        </div>

        <div className="about-benefits-grid">

          <div className="about-benefit">
            <Truck size={29} />

            <h3>Pakistan-wide Delivery</h3>

            <p>
              Delivery service available across Pakistan.
            </p>
          </div>

          <div className="about-benefit">
            <PackageCheck size={29} />

            <h3>Simple Delivery Charges</h3>

            <p>
              Flat PKR 250 delivery charge per complete order.
            </p>
          </div>

          <div className="about-benefit">
            <ShieldCheck size={29} />

            <h3>Cash on Delivery</h3>

            <p>
              Pay for your order when it arrives.
            </p>
          </div>

          <div className="about-benefit">
            <ShoppingBag size={29} />

            <h3>Easy Collection Browsing</h3>

            <p>
              Explore fashion and accessories in one place.
            </p>
          </div>

        </div>

      </section>

      {/* FINAL CTA */}

      <section className="about-cta">

        <div>
          <span>YOUR STYLE. YOUR COLLECTION.</span>

          <h2>
            Discover Your Next Favourite.
          </h2>

          <p>
            Explore the Royal Bazar collection and find
            something that feels right for you.
          </p>
        </div>

        <Link href="/shop" className="about-cta-button">
          Shop Now
          <ArrowRight size={17} />
        </Link>

      </section>

      {/* FOOTER */}

      <footer className="about-footer">

        <div className="about-footer-main">

          <div className="about-footer-brand">

            <BrandLogo />

            <p>
              Premium men's fashion, footwear and accessories.
            </p>

          </div>

          <div className="about-footer-column">

            <h3>Quick Links</h3>

            <Link href="/">Home</Link>
            <Link href="/shop">Shop</Link>
            <Link href="/about">About Us</Link>
            <Link href="/wishlist">Wishlist</Link>

          </div>

          <div className="about-footer-column">

            <h3>Customer Care</h3>

            <Link href="/contact">Contact Us</Link>
            <Link href="/faq">FAQs</Link>
            <Link href="/shipping-returns">Shipping & Returns</Link>

          </div>

          <div className="about-footer-column about-footer-contact">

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

            <div className="about-social-links">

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

        <div className="about-footer-bottom">
          <p>© 2026 Royal Bazar. All rights reserved.</p>
          <p>Proudly Pakistani</p>
        </div>

      </footer>

    </main>
  );
}
