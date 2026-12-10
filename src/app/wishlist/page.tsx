
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Heart,
  ShoppingBag,
  Trash2,
} from "lucide-react";

import { createClient } from "../../lib/supabase/client";
import "./wishlist.css";

type WishlistProduct = {
  id: number;
  name: string;
  category: string;
  price: number;
  image: string;
  description: string;
};

const WISHLIST_KEY = "royalBazarWishlist";
const OLD_WISHLIST_KEY = "royal-bazar-wishlist";

/* =========================================
   BRAND LOGO
========================================= */

function BrandLogo() {
  return (
    <Link href="/" className="wishlist-logo">
      <svg
        viewBox="0 0 180 92"
        className="wishlist-logo-svg"
        aria-label="Royal Bazar"
      >
        <text
          x="90"
          y="54"
          textAnchor="middle"
          className="wishlist-logo-initials"
        >
          RB
        </text>

        <path
          id="wishlistLogoCurve"
          d="M 22 65 Q 90 108 158 65"
          fill="none"
        />

        <text className="wishlist-logo-name">
          <textPath
            href="#wishlistLogoCurve"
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

/* =========================================
   NORMALIZE PRODUCT
========================================= */

function normalizeProduct(
  item: unknown
): WishlistProduct | null {
  if (!item || typeof item !== "object") {
    return null;
  }

  const product = item as Record<string, unknown>;

  const id = Number(product.id);
  const price = Number(product.price);

  if (
    !Number.isFinite(id) ||
    id <= 0 ||
    !Number.isFinite(price) ||
    price < 0
  ) {
    return null;
  }

  return {
    id,
    name: String(product.name || "Product"),
    category: String(product.category || "General"),
    price,
    image: String(product.image || ""),
    description: String(product.description || ""),
  };
}

/* =========================================
   READ WISHLIST FROM STORAGE
========================================= */

function readStoredWishlist(): WishlistProduct[] {
  try {
    const saved = localStorage.getItem(WISHLIST_KEY);

    if (!saved) return [];

    const parsed: unknown = JSON.parse(saved);

    if (!Array.isArray(parsed)) return [];

    const normalized = parsed
      .map(normalizeProduct)
      .filter(
        (item): item is WishlistProduct => item !== null
      );

    return Array.from(
      new Map(
        normalized.map((item) => [item.id, item])
      ).values()
    );
  } catch (error) {
    console.error("Wishlist storage error:", error);
    return [];
  }
}

/* =========================================
   READ OLD WISHLIST IDS
========================================= */

function readOldWishlistIds(): number[] {
  try {
    const saved = localStorage.getItem(OLD_WISHLIST_KEY);

    if (!saved) return [];

    const parsed: unknown = JSON.parse(saved);

    if (!Array.isArray(parsed)) return [];

    return [
      ...new Set(
        parsed
          .map((item) => {
            if (typeof item === "object" && item !== null) {
              return Number(
                (item as Record<string, unknown>).id
              );
            }

            return Number(item);
          })
          .filter(
            (id) => Number.isFinite(id) && id > 0
          )
      ),
    ];
  } catch {
    return [];
  }
}

/* =========================================
   SAVE WISHLIST
========================================= */

function saveWishlist(products: WishlistProduct[]) {
  const uniqueProducts = Array.from(
    new Map(
      products.map((item) => [item.id, item])
    ).values()
  );

  const ids = uniqueProducts.map((item) => item.id);

  localStorage.setItem(
    WISHLIST_KEY,
    JSON.stringify(uniqueProducts)
  );

  // Keep the old key synchronized for older pages.
  localStorage.setItem(
    OLD_WISHLIST_KEY,
    JSON.stringify(ids)
  );

  return uniqueProducts;
}

/* =========================================
   WISHLIST PAGE
========================================= */

export default function WishlistPage() {
  const [wishlist, setWishlist] = useState<WishlistProduct[]>([]);
  const [loaded, setLoaded] = useState(false);

  /* LOAD AND MIGRATE WISHLIST */

  const loadWishlist = useCallback(async () => {
    try {
      const canonicalStored = localStorage.getItem(WISHLIST_KEY);

      /*
       * If the new key exists, it is the only source of truth.
       * Do not merge old IDs into it.
       */

      if (canonicalStored !== null) {
        const products = readStoredWishlist();

        setWishlist(products);
        setLoaded(true);

        return;
      }

      /*
       * If the new key does not exist, migrate old saved IDs.
       */

      const oldIds = readOldWishlistIds();

      if (oldIds.length === 0) {
        saveWishlist([]);
        setWishlist([]);
        setLoaded(true);

        return;
      }

      const supabase = createClient();

      const { data, error } = await supabase
        .from("products")
        .select(
          "id, name, category, price, image, description"
        )
        .in("id", oldIds)
        .eq("is_active", true);

      if (error) {
        throw error;
      }

      const fetchedProducts = (data || [])
        .map(normalizeProduct)
        .filter(
          (item): item is WishlistProduct => item !== null
        );

      const migratedProducts = saveWishlist(fetchedProducts);

      setWishlist(migratedProducts);
      setLoaded(true);
    } catch (error) {
      console.error("Wishlist loading error:", error);

      /*
       * If database migration fails, keep any valid
       * product objects already stored in the new key.
       */

      const fallback = readStoredWishlist();

      setWishlist(fallback);
      setLoaded(true);
    }
  }, []);

  /* INITIAL LOAD + SYNC */

  useEffect(() => {
    let active = true;

    async function syncWishlist() {
      if (!active) return;

      await loadWishlist();
    }

    syncWishlist();

    window.addEventListener("storage", syncWishlist);
    window.addEventListener(
      "royalWishlistUpdated",
      syncWishlist
    );

    return () => {
      active = false;

      window.removeEventListener(
        "storage",
        syncWishlist
      );

      window.removeEventListener(
        "royalWishlistUpdated",
        syncWishlist
      );
    };
  }, [loadWishlist]);

  /* REMOVE PRODUCT */

  function removeItem(id: number) {
    const updatedWishlist = wishlist.filter(
      (item) => item.id !== id
    );

    // Save first, then update UI and notify other pages.
    const savedProducts = saveWishlist(updatedWishlist);

    setWishlist(savedProducts);

    window.dispatchEvent(
      new Event("royalWishlistUpdated")
    );
  }

  /* PRICE FORMAT */

  function formatPrice(price: number) {
    return `PKR ${price.toLocaleString("en-PK")}`;
  }

  return (
    <main className="wishlist-page">

      {/* TOP STRIP */}

      <div className="wishlist-top-strip" />

      {/* HEADER */}

      <header className="wishlist-header">
        <div className="wishlist-header-inner">
          <BrandLogo />
        </div>
      </header>

      {/* MAIN CONTENT */}

      <section className="wishlist-container">

        {/* BACK AND COUNT */}

        <div className="wishlist-back-row">

          <Link href="/" className="wishlist-back-link">
            <ArrowLeft size={16} />
            Back to Home
          </Link>

          <span className="wishlist-count">
            {loaded ? wishlist.length : 0} SAVED ITEMS
          </span>

        </div>

        {/* PAGE HEADING */}

        <div className="wishlist-heading">

          <div className="wishlist-heading-icon">
            <Heart size={22} />
          </div>

          <span className="wishlist-eyebrow">
            YOUR PERSONAL COLLECTION
          </span>

          <h1>My Wishlist</h1>

          <p>
            Keep the pieces you love close. Your favourite
            finds, all in one place.
          </p>

        </div>

        {/* LOADING */}

        {!loaded ? (
          <div className="wishlist-empty">
            <h2>Loading Wishlist...</h2>
          </div>
        ) : wishlist.length > 0 ? (

          /* SAVED PRODUCTS */

          <>
            <div className="wishlist-section-heading">
              <h2>Saved Products</h2>

              <span>
                {wishlist.length} Products
              </span>
            </div>

            <div className="wishlist-grid">

              {wishlist.map((product) => (
                <article
                  className="wishlist-product-card"
                  key={product.id}
                >

                  {/* PRODUCT IMAGE */}

                  <div className="wishlist-product-image">

                    <Link href={`/products/${product.id}`}>

                      {product.image ? (
                        <img
                          src={product.image}
                          alt={product.name}
                        />
                      ) : (
                        <div className="wishlist-image-placeholder">
                          <ShoppingBag size={30} />
                        </div>
                      )}

                    </Link>

                    {/* REMOVE BUTTON */}

                    <button
                      type="button"
                      className="wishlist-remove-button"
                      onClick={() => removeItem(product.id)}
                      aria-label={`Remove ${product.name} from wishlist`}
                      title="Remove from wishlist"
                    >
                      <Trash2 size={16} />
                    </button>

                  </div>

                  {/* PRODUCT INFORMATION */}

                  <div className="wishlist-product-info">

                    <span className="wishlist-product-category">
                      {product.category}
                    </span>

                    <Link
                      href={`/products/${product.id}`}
                      className="wishlist-product-name"
                    >
                      {product.name}
                    </Link>

                    <p className="wishlist-product-description">
                      {product.description}
                    </p>

                    <div className="wishlist-product-bottom">

                      <strong>
                        {formatPrice(product.price)}
                      </strong>

                      <Link
                        href={`/products/${product.id}`}
                        className="wishlist-view-button"
                      >
                        <ShoppingBag size={15} />
                        View Product
                      </Link>

                    </div>

                  </div>

                </article>
              ))}

            </div>
          </>

        ) : (

          /* EMPTY WISHLIST */

          <div className="wishlist-empty">

            <div className="wishlist-empty-icon">
              <Heart size={36} />
            </div>

            <h2>Your Wishlist is Empty</h2>

            <p>
              You haven't saved any products yet. Explore our
              collection and save your favourite items here.
            </p>

            <Link
              href="/shop"
              className="wishlist-shop-button"
            >
              Explore Collection
              <ArrowRight size={16} />
            </Link>

          </div>
        )}

        {/* BOTTOM BANNER */}

        <div className="wishlist-bottom-banner">

          <div>
            <span>ROYAL BAZAR COLLECTION</span>

            <h2>Find Something You Love</h2>

            <p>
              Explore our carefully selected fashion and accessories.
            </p>
          </div>

          <Link
            href="/shop"
            className="wishlist-banner-button"
          >
            Shop Collection
            <ArrowRight size={16} />
          </Link>

        </div>

      </section>

      {/* FOOTER */}

      <footer className="wishlist-footer">

        <p>
          © 2026 ROYAL BAZAR. All rights reserved.
        </p>

        <div>
          <Link href="/privacy-policy">
            Privacy Policy
          </Link>

          <Link href="/terms">
            Terms & Conditions
          </Link>

          <Link href="/contact">
            Support
          </Link>
        </div>

      </footer>

    </main>
  );
}
