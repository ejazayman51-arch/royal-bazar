
"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import Link from "next/link";
import "./cart.css";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  ShieldCheck,
  PackageCheck,
  Instagram,
  Facebook,
  Youtube,
  X,
} from "lucide-react";

import { createClient } from "../../lib/supabase/client";

/* =========================================
   TYPES
========================================= */

type CartItem = {
  id: number;
  name: string;
  category: string;
  price: number;
  image: string;
  quantity: number;
  size?: string;
  stock: number;
};

type SupabaseProduct = {
  id: number | string;
  name: string | null;
  category: string | null;
  price: number | string;
  image: string | null;
  stock: number | string | null;
};

/* =========================================
   CONSTANTS
========================================= */

const CART_STORAGE_KEY = "royalBazarCart";
const DELIVERY_CHARGE = 250;
const MAX_QUANTITY = 10;

/* =========================================
   BRAND LOGO
========================================= */

function BrandLogo() {
  const uniqueId = useId().replace(/:/g, "");

  return (
    <Link href="/" className="cart-logo" aria-label="Royal Bazar Homepage">
      <svg
        className="cart-logo-svg"
        viewBox="0 0 300 175"
        role="img"
        aria-label="RB Royal Bazar"
      >
        <text
          x="150"
          y="76"
          textAnchor="middle"
          className="cart-logo-initials"
        >
          RB
        </text>

        <defs>
          <path id={uniqueId} d="M 25 80 Q 150 153 275 80" />
        </defs>

        <text className="cart-logo-curved">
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

/* =========================================
   HELPERS
========================================= */

function formatPrice(price: number) {
  return `PKR ${price.toLocaleString("en-PK")}`;
}

function getCartItemKey(item: CartItem) {
  return `${item.id}-${item.size || "one-size"}`;
}

function validateCartItem(item: unknown): CartItem | null {
  if (!item || typeof item !== "object") {
    return null;
  }

  const product = item as Record<string, unknown>;

  const id = Number(product.id);
  const price = Number(product.price);
  const quantity = Number(product.quantity);

  if (
    !Number.isFinite(id) ||
    id <= 0 ||
    typeof product.name !== "string" ||
    typeof product.category !== "string" ||
    !Number.isFinite(price) ||
    price < 0 ||
    typeof product.image !== "string" ||
    !Number.isFinite(quantity) ||
    quantity <= 0
  ) {
    return null;
  }

  const stockValue = Number(product.stock);

  return {
    id,
    name: product.name,
    category: product.category,
    price,
    image: product.image,
    quantity: Math.min(Math.floor(quantity), MAX_QUANTITY),
    size:
      typeof product.size === "string" && product.size.trim()
        ? product.size.trim()
        : undefined,
    stock:
      Number.isFinite(stockValue) && stockValue >= 0
        ? stockValue
        : MAX_QUANTITY,
  };
}

/* =========================================
   READ CART
========================================= */

function readCart(): CartItem[] {
  try {
    const savedCart = localStorage.getItem(CART_STORAGE_KEY);

    if (!savedCart) return [];

    const parsedCart: unknown = JSON.parse(savedCart);

    if (!Array.isArray(parsedCart)) return [];

    const validItems = parsedCart
      .map(validateCartItem)
      .filter((item): item is CartItem => item !== null);

    const mergedItems = new Map<string, CartItem>();

    validItems.forEach((item) => {
      const key = getCartItemKey(item);
      const existing = mergedItems.get(key);

      if (existing) {
        existing.quantity = Math.min(
          existing.quantity + item.quantity,
          MAX_QUANTITY
        );
      } else {
        mergedItems.set(key, { ...item });
      }
    });

    return Array.from(mergedItems.values());
  } catch (error) {
    console.error("Unable to read cart:", error);
    return [];
  }
}

/* =========================================
   SAVE CART
========================================= */

function saveCart(items: CartItem[]): boolean {
  try {
    localStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify(items)
    );

    return true;
  } catch (error) {
    console.error("Unable to save cart:", error);
    return false;
  }
}

/* =========================================
   CART PAGE
========================================= */

export default function CartPage() {
  const supabase = useMemo(() => createClient(), []);

  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartLoaded, setCartLoaded] = useState(false);
  const [stockChecked, setStockChecked] = useState(false);
  const [notice, setNotice] = useState("");

  /* =========================================
     COMMIT CART CHANGES
  ========================================= */

  const commitCart = useCallback((updatedCart: CartItem[]) => {
    const saved = saveCart(updatedCart);

    if (!saved) {
      setNotice("Unable to save cart changes. Please try again.");
      return false;
    }

    setCartItems(updatedCart);

    window.dispatchEvent(
      new Event("royalBazarCartUpdated")
    );

    return true;
  }, []);

  /* =========================================
     LOAD CART
  ========================================= */

  useEffect(() => {
    const loadCart = () => {
      const savedItems = readCart();

      setCartItems(savedItems);
      setCartLoaded(true);

      saveCart(savedItems);
    };

    loadCart();

    window.addEventListener("storage", loadCart);
    window.addEventListener("royalBazarCartUpdated", loadCart);

    return () => {
      window.removeEventListener("storage", loadCart);
      window.removeEventListener(
        "royalBazarCartUpdated",
        loadCart
      );
    };
  }, []);

  /* =========================================
     VERIFY CART PRODUCTS WITH SUPABASE
  ========================================= */

  const verifyStock = useCallback(async () => {
    const currentCart = readCart();

    if (currentCart.length === 0) {
      setCartItems([]);
      setStockChecked(true);
      return;
    }

    setStockChecked(false);

    try {
      const productIds = [
        ...new Set(currentCart.map((item) => item.id)),
      ];

      const { data, error } = await supabase
        .from("products")
        .select("id, name, category, price, image, stock")
        .eq("is_active", true)
        .in("id", productIds);

      if (error) {
        throw error;
      }

      const products = (data || []) as SupabaseProduct[];

      const productMap = new Map<number, SupabaseProduct>();

      products.forEach((product) => {
        productMap.set(Number(product.id), product);
      });

      const verifiedCart = currentCart.map((item) => {
        const latestProduct = productMap.get(item.id);

        // Product unavailable or inactive.
        if (!latestProduct) {
          return {
            ...item,
            stock: 0,
          };
        }

        return {
          ...item,
          name: latestProduct.name || item.name,
          category: latestProduct.category || item.category,
          price: Number(latestProduct.price || 0),
          image: latestProduct.image || item.image,
          stock: Math.max(0, Number(latestProduct.stock || 0)),
        };
      });

      setCartItems(verifiedCart);
      saveCart(verifiedCart);

      window.dispatchEvent(
        new Event("royalBazarCartUpdated")
      );
    } catch (error) {
      console.error("Cart stock verification error:", error);
      setNotice(
        "Unable to verify latest stock. Please refresh and try again."
      );
    } finally {
      setStockChecked(true);
    }
  }, [supabase]);

  useEffect(() => {
    if (!cartLoaded) return;

    void verifyStock();
  }, [cartLoaded, verifyStock]);

  /* =========================================
     REFRESH STOCK ON PAGE FOCUS
  ========================================= */

  useEffect(() => {
    function handleFocus() {
      void verifyStock();
    }

    function handlePageShow() {
      void verifyStock();
    }

    window.addEventListener("focus", handleFocus);
    window.addEventListener("pageshow", handlePageShow);

    return () => {
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, [verifyStock]);

  /* =========================================
     AUTO HIDE NOTICE
  ========================================= */

  useEffect(() => {
    if (!notice) return;

    const timer = window.setTimeout(() => {
      setNotice("");
    }, 3000);

    return () => window.clearTimeout(timer);
  }, [notice]);

  /* =========================================
     CART TOTALS
  ========================================= */

  const subtotal = cartItems.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const delivery =
    cartItems.length > 0 ? DELIVERY_CHARGE : 0;

  const total = subtotal + delivery;

  const totalItems = cartItems.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const hasUnavailableItems = cartItems.some(
    (item) => item.stock <= 0
  );

  const hasInsufficientStock = cartItems.some(
    (item) => item.quantity > item.stock
  );

  const canCheckout =
    cartItems.length > 0 &&
    stockChecked &&
    !hasUnavailableItems &&
    !hasInsufficientStock;

  /* =========================================
     UPDATE QUANTITY
  ========================================= */

  const updateQuantity = (
    itemKey: string,
    change: number
  ) => {
    const item = cartItems.find(
      (product) => getCartItemKey(product) === itemKey
    );

    if (!item) return;

    const maximumAllowed = Math.min(
      MAX_QUANTITY,
      item.stock
    );

    if (maximumAllowed <= 0) {
      setNotice(`${item.name} is currently out of stock.`);
      return;
    }

    const nextQuantity = item.quantity + change;

    if (nextQuantity > maximumAllowed) {
      setNotice(
        `Only ${item.stock} item(s) are available for ${item.name}.`
      );
      return;
    }

    const updatedCart = cartItems.map((product) => {
      if (getCartItemKey(product) !== itemKey) {
        return product;
      }

      return {
        ...product,
        quantity: Math.max(1, nextQuantity),
      };
    });

    commitCart(updatedCart);
    setNotice("");
  };

  /* =========================================
     REMOVE ITEM
  ========================================= */

  const removeItem = (itemKey: string) => {
    const item = cartItems.find(
      (product) => getCartItemKey(product) === itemKey
    );

    const updatedCart = cartItems.filter(
      (product) => getCartItemKey(product) !== itemKey
    );

    const saved = commitCart(updatedCart);

    if (saved && item) {
      setNotice(`${item.name} removed from your cart.`);
    }
  };

  return (
    <div className="cart-page">
      <div className="top-bar" aria-hidden="true" />

      {/* HEADER */}

      <header className="cart-header">
        <div className="cart-header-inner">
          <BrandLogo />

          <Link href="/shop" className="cart-back-link">
            <ArrowLeft size={17} />
            Continue Shopping
          </Link>
        </div>
      </header>

      {/* NOTIFICATION */}

      {notice && (
        <div className="cart-notice" role="status">
          <span>
            <Check size={16} />
            {notice}
          </span>

          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Close notification"
          >
            <X size={17} />
          </button>
        </div>
      )}

      <main className="cart-main">
        {/* PAGE HEADING */}

        <section className="cart-heading">
          <div>
            <span className="cart-eyebrow">
              YOUR SHOPPING JOURNEY
            </span>

            <h1>Shopping Cart</h1>

            <p>
              Review your selected products before proceeding to checkout.
            </p>
          </div>

          <div className="cart-item-count">
            <ShoppingBag size={19} />
            <span>{totalItems} Items</span>
          </div>
        </section>

        {/* LOADING */}

        {!cartLoaded ? (
          <section className="cart-empty">
            <div className="cart-empty-icon">
              <ShoppingBag size={38} />
            </div>

            <span>ROYAL BAZAR</span>
            <h2>Loading Your Cart...</h2>
          </section>
        ) : cartItems.length > 0 ? (
          <section className="cart-layout">
            {/* CART PRODUCTS */}

            <div className="cart-products">
              <div className="cart-products-heading">
                <h2>Your Products</h2>
                <span>{cartItems.length} Products</span>
              </div>

              {cartItems.map((item) => {
                const itemKey = getCartItemKey(item);
                const unavailable = item.stock <= 0;
                const insufficient =
                  !unavailable && item.quantity > item.stock;

                return (
                  <article
                    className="cart-product"
                    key={itemKey}
                  >
                    {/* PRODUCT IMAGE */}

                    <Link
                      href={`/products/${item.id}`}
                      className="cart-product-image"
                    >
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                        />
                      ) : (
                        <div className="cart-image-placeholder">
                          <ShoppingBag size={30} />
                        </div>
                      )}
                    </Link>

                    {/* PRODUCT DETAILS */}

                    <div className="cart-product-details">
                      <span className="cart-product-category">
                        {item.category}
                      </span>

                      <Link
                        href={`/products/${item.id}`}
                        className="cart-product-name"
                      >
                        {item.name}
                      </Link>

                      <strong className="cart-product-price">
                        {formatPrice(item.price)}
                      </strong>

                      {item.size && (
                        <span className="cart-product-category">
                          Size: {item.size}
                        </span>
                      )}

                      {unavailable && (
                        <p className="cart-product-category">
                          Out of Stock
                        </p>
                      )}

                      {insufficient && (
                        <p className="cart-product-category">
                          Only {item.stock} item(s) available.
                        </p>
                      )}

                      {/* MOBILE ACTIONS */}

                      <div className="cart-product-mobile-actions">
                        <div className="cart-quantity">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(itemKey, -1)
                            }
                            aria-label={`Decrease ${item.name} quantity`}
                            disabled={
                              unavailable || item.quantity <= 1
                            }
                          >
                            <Minus size={14} />
                          </button>

                          <span>{item.quantity}</span>

                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(itemKey, 1)
                            }
                            aria-label={`Increase ${item.name} quantity`}
                            disabled={
                              unavailable ||
                              item.quantity >=
                                Math.min(MAX_QUANTITY, item.stock)
                            }
                          >
                            <Plus size={14} />
                          </button>
                        </div>

                        <button
                          type="button"
                          className="cart-remove"
                          onClick={() => removeItem(itemKey)}
                        >
                          <Trash2 size={15} />
                          Remove
                        </button>
                      </div>
                    </div>

                    {/* DESKTOP ACTIONS */}

                    <div className="cart-product-right">
                      <div className="cart-quantity">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(itemKey, -1)
                          }
                          aria-label={`Decrease ${item.name} quantity`}
                          disabled={
                            unavailable || item.quantity <= 1
                          }
                        >
                          <Minus size={14} />
                        </button>

                        <span>{item.quantity}</span>

                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(itemKey, 1)
                          }
                          aria-label={`Increase ${item.name} quantity`}
                          disabled={
                            unavailable ||
                            item.quantity >=
                              Math.min(MAX_QUANTITY, item.stock)
                          }
                        >
                          <Plus size={14} />
                        </button>
                      </div>

                      <strong className="cart-line-total">
                        {formatPrice(item.price * item.quantity)}
                      </strong>

                      <button
                        type="button"
                        className="cart-remove"
                        onClick={() => removeItem(itemKey)}
                      >
                        <Trash2 size={15} />
                        Remove
                      </button>
                    </div>
                  </article>
                );
              })}

              <Link
                href="/shop"
                className="cart-continue-link"
              >
                <ArrowLeft size={16} />
                Continue Shopping
              </Link>
            </div>

            {/* ORDER SUMMARY */}

            <aside className="cart-summary">
              <div className="cart-summary-heading">
                <span>ORDER OVERVIEW</span>
                <h2>Order Summary</h2>
              </div>

              <div className="cart-summary-row">
                <span>Subtotal ({totalItems} items)</span>
                <strong>{formatPrice(subtotal)}</strong>
              </div>

              <div className="cart-summary-row">
                <span>Delivery Charges</span>
                <strong>{formatPrice(delivery)}</strong>
              </div>

              <p className="cart-delivery-note">
                One flat delivery fee for your complete order.
              </p>

              <div className="cart-summary-divider" />

              <div className="cart-summary-total">
                <span>Grand Total</span>
                <strong>{formatPrice(total)}</strong>
              </div>

              {!stockChecked && (
                <p className="cart-delivery-note">
                  Checking latest product availability...
                </p>
              )}

              {hasUnavailableItems && (
                <p className="cart-delivery-note">
                  Remove out-of-stock products before checkout.
                </p>
              )}

              {hasInsufficientStock && (
                <p className="cart-delivery-note">
                  Please reduce quantities to match available stock.
                </p>
              )}

              {canCheckout ? (
                <Link
                  href="/checkout"
                  className="cart-checkout-button"
                >
                  Proceed to Checkout
                  <ArrowRight size={18} />
                </Link>
              ) : (
                <button
                  type="button"
                  className="cart-checkout-button"
                  disabled
                  aria-disabled="true"
                >
                  {!stockChecked
                    ? "Checking Availability..."
                    : "Checkout Unavailable"}
                </button>
              )}

              <div className="cart-payment-note">
                <ShieldCheck size={17} />
                Secure checkout experience
              </div>

              {/* SERVICE INFORMATION */}

              <div className="cart-summary-services">
                <div>
                  <Truck size={19} />
                  <span>Pakistan-wide Delivery</span>
                </div>

                <div>
                  <PackageCheck size={19} />
                  <span>PKR 250 per complete order</span>
                </div>

                <div>
                  <ShoppingBag size={19} />
                  <span>Cash on Delivery</span>
                </div>
              </div>
            </aside>
          </section>
        ) : (
          /* EMPTY CART */

          <section className="cart-empty">
            <div className="cart-empty-icon">
              <ShoppingBag size={38} />
            </div>

            <span>YOUR CART IS WAITING</span>

            <h2>Your Shopping Cart is Empty</h2>

            <p>
              You have not added any products to your cart yet.
              Explore our collection and find something you love.
            </p>

            <Link
              href="/shop"
              className="cart-empty-button"
            >
              Explore Collection
              <ArrowRight size={18} />
            </Link>
          </section>
        )}
      </main>

      {/* FOOTER */}

      <footer className="cart-footer">
        <div className="cart-footer-main">
          <div className="cart-footer-brand">
            <BrandLogo />

            <p>
              Premium men's fashion, footwear and accessories.
            </p>
          </div>

          <div className="cart-footer-column">
            <h3>Quick Links</h3>
            <Link href="/">Home</Link>
            <Link href="/shop">Shop</Link>
            <Link href="/#categories">Categories</Link>
            <Link href="/about">About Us</Link>
          </div>

          <div className="cart-footer-column">
            <h3>Customer Care</h3>
            <Link href="/contact">Contact</Link>
            <Link href="/shipping-returns">
              Delivery Information
            </Link>
            <Link href="/faq">FAQs</Link>
            <Link href="/privacy-policy">Privacy Policy</Link>
            <Link href="/terms">Terms & Conditions</Link>
          </div>

          <div className="cart-footer-column cart-footer-contact">
            <h3>Delivery & Support</h3>

            <p>
              <ShoppingBag size={17} />
              Pakistan-wide shopping
            </p>

            <p>
              <Truck size={17} />
              PKR 250 per complete order
            </p>

            <p>
              <ShieldCheck size={17} />
              Cash on Delivery
            </p>

            <div className="cart-social-links">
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

        <div className="cart-footer-bottom">
          <p>© 2026 Royal Bazar. All rights reserved.</p>
          <p>Proudly Pakistani</p>
        </div>
      </footer>
    </div>
  );
}
