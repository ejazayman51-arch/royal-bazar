
"use client";

import {
  useEffect,
  useId,
  useMemo,
  useState,
} from "react";
import type { ChangeEvent, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  ArrowLeft,
  LockKeyhole,
  MapPin,
  PackageCheck,
  ShieldCheck,
  ShoppingBag,
  Truck,
  LoaderCircle,
  CreditCard,
} from "lucide-react";

import { createClient } from "../../lib/supabase/client";
import "./checkout.css";

const DELIVERY_CHARGE = 250;
const CART_STORAGE_KEY = "royalBazarCart";
const ORDER_STORAGE_KEY = "royalBazarLastOrder";
const MAX_QUANTITY = 10;

type PaymentMethod = "cod" | "safepay";

type CartItem = {
  id: number;
  name: string;
  category: string;
  price: number;
  quantity: number;
  image: string;
  size?: string;
  stock?: number;
};

type VerifiedProduct = {
  id: number;
  name: string;
  category: string;
  price: number;
  image: string;
  stock: number;
};

type PlacedOrder = {
  id: number;
  order_number: string;
  subtotal: number;
  delivery_charge: number;
  total: number;
};

function BrandLogo() {
  return (
    <Link
      href="/"
      className="checkout-logo"
      aria-label="Royal Bazar Homepage"
    >
      <svg
        viewBox="0 0 180 92"
        className="checkout-logo-svg"
        aria-label="Royal Bazar"
      >
        <text
          x="90"
          y="54"
          textAnchor="middle"
          className="checkout-logo-initials"
        >
          RB
        </text>

        <path
          id="checkoutLogoCurve"
          d="M 22 65 Q 90 108 158 65"
          fill="none"
        />

        <text className="checkout-logo-name">
          <textPath
            href="#checkoutLogoCurve"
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

function formatPrice(price: number) {
  return `PKR ${price.toLocaleString("en-PK")}`;
}

function normalizeCartItem(item: unknown): CartItem | null {
  if (typeof item !== "object" || item === null) {
    return null;
  }

  const value = item as Record<string, unknown>;

  const id = Number(value.id);
  const price = Number(value.price);
  const quantity = Number(value.quantity);

  if (
    !Number.isInteger(id) ||
    id <= 0 ||
    !Number.isFinite(price) ||
    price < 0 ||
    !Number.isInteger(quantity) ||
    quantity <= 0
  ) {
    return null;
  }

  return {
    id,
    name: typeof value.name === "string" ? value.name : "",
    category:
      typeof value.category === "string" ? value.category : "",
    price,
    quantity,
    image: typeof value.image === "string" ? value.image : "",
    size:
      typeof value.size === "string" && value.size.trim()
        ? value.size.trim()
        : undefined,
    stock: Number(value.stock || 0),
  };
}

export default function CheckoutPage() {
  const router = useRouter();
  const formId = useId();

  const supabase = useMemo(() => createClient(), []);

  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartLoaded, setCartLoaded] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [verifiedEmail, setVerifiedEmail] = useState("");

  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("cod");

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    postalCode: "",
    notes: "",
  });

  /* VERIFY LOGIN AND EMAIL OWNERSHIP */

  useEffect(() => {
    let active = true;

    async function checkVerifiedAccount() {
      try {
        const {
          data: { user },
          error,
        } = await supabase.auth.getUser();

        if (!active) return;

        if (error || !user) {
          alert("Please login before proceeding to checkout.");
          router.replace("/login");
          return;
        }

        if (!user.email || !user.email_confirmed_at) {
          alert(
            "Please verify your email address before placing an order. Check your inbox for the verification link."
          );

          router.replace("/login");
          return;
        }

        const accountEmail = user.email.trim().toLowerCase();

        setVerifiedEmail(accountEmail);

        setFormData((previous) => ({
          ...previous,
          email: accountEmail,
          fullName:
            previous.fullName ||
            user.user_metadata?.full_name ||
            user.user_metadata?.name ||
            "",
        }));
      } catch (error) {
        console.error("Account verification error:", error);

        if (active) {
          alert("Unable to verify your account. Please login again.");
          router.replace("/login");
        }
      } finally {
        if (active) {
          setAuthChecking(false);
        }
      }
    }

    checkVerifiedAccount();

    return () => {
      active = false;
    };
  }, [router, supabase]);

  /* LOAD CART ITEMS */

  useEffect(() => {
    function loadCart() {
      try {
        const savedCart = localStorage.getItem(CART_STORAGE_KEY);

        if (!savedCart) {
          setCartItems([]);
          return;
        }

        const parsedCart: unknown = JSON.parse(savedCart);

        if (Array.isArray(parsedCart)) {
          setCartItems(
            parsedCart
              .map(normalizeCartItem)
              .filter((item): item is CartItem => item !== null)
          );
        } else {
          setCartItems([]);
        }
      } catch (error) {
        console.error("Unable to load cart:", error);
        setCartItems([]);
      } finally {
        setCartLoaded(true);
      }
    }

    loadCart();

    window.addEventListener("storage", loadCart);
    window.addEventListener("royalBazarCartUpdated", loadCart);

    return () => {
      window.removeEventListener("storage", loadCart);
      window.removeEventListener("royalBazarCartUpdated", loadCart);
    };
  }, []);

  /* ORDER TOTALS */

  const subtotal = cartItems.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const delivery = cartItems.length > 0 ? DELIVERY_CHARGE : 0;
  const total = subtotal + delivery;

  const totalItems = cartItems.reduce(
    (total, item) => total + item.quantity,
    0
  );

  /* FORM INPUT HANDLER */

  function handleChange(
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    const { name, value } = event.target;

    // Email is controlled by the verified Supabase account.
    if (name === "email") return;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  /* VERIFY LATEST PRODUCTS BEFORE ORDER */

  async function verifyCartBeforeOrder(): Promise<CartItem[]> {
    const productIds = [...new Set(cartItems.map((item) => item.id))];

    if (productIds.length === 0) {
      throw new Error("Your cart is empty.");
    }

    const { data, error } = await supabase
      .from("products")
      .select("id, name, category, price, image, stock, is_active")
      .in("id", productIds)
      .eq("is_active", true);

    if (error) {
      console.error("Product verification error:", error);

      throw new Error(
        "Unable to verify product availability. Please try again."
      );
    }

    const products: VerifiedProduct[] = (data || []).map((item) => ({
      id: Number(item.id),
      name: item.name || "",
      category: item.category || "",
      price: Number(item.price || 0),
      image: item.image || "",
      stock: Math.max(0, Number(item.stock || 0)),
    }));

    const productMap = new Map(
      products.map((item) => [item.id, item])
    );

    const totalQuantityByProduct = new Map<number, number>();

    cartItems.forEach((item) => {
      totalQuantityByProduct.set(
        item.id,
        (totalQuantityByProduct.get(item.id) || 0) + item.quantity
      );
    });

    const verifiedItems: CartItem[] = [];
    const changedProducts: string[] = [];

    for (const item of cartItems) {
      const currentProduct = productMap.get(item.id);

      if (!currentProduct) {
        throw new Error(
          `${item.name} is no longer available. Please remove it from your cart.`
        );
      }

      const totalProductQuantity =
        totalQuantityByProduct.get(item.id) || 0;

      if (currentProduct.stock <= 0) {
        throw new Error(
          `${currentProduct.name} is currently out of stock.`
        );
      }

      if (totalProductQuantity > currentProduct.stock) {
        throw new Error(
          `Only ${currentProduct.stock} unit(s) of ${currentProduct.name} are available. Please update your cart.`
        );
      }

      if (totalProductQuantity > MAX_QUANTITY) {
        throw new Error(
          `Maximum ${MAX_QUANTITY} units are allowed for ${currentProduct.name}.`
        );
      }

      if (item.price !== currentProduct.price) {
        changedProducts.push(currentProduct.name);
      }

      verifiedItems.push({
        ...item,
        name: currentProduct.name,
        category: currentProduct.category,
        price: currentProduct.price,
        image: currentProduct.image,
        stock: currentProduct.stock,
      });
    }

    if (changedProducts.length > 0) {
      localStorage.setItem(
        CART_STORAGE_KEY,
        JSON.stringify(verifiedItems)
      );

      setCartItems(verifiedItems);

      window.dispatchEvent(
        new Event("royalBazarCartUpdated")
      );

      throw new Error(
        "Some product prices have changed. Your cart has been updated with the latest prices. Please review your order and place it again."
      );
    }

    return verifiedItems;
  }

  /* SAVE ORDER DETAILS */

  function saveOrderDetails(
    savedOrder: PlacedOrder,
    verifiedItems: CartItem[],
    method: string,
    accountEmail: string
  ) {
    const orderDetails = {
      orderNumber: savedOrder.order_number,
      customer: {
        fullName: formData.fullName,
        email: accountEmail,
        phone: formData.phone,
        address: formData.address,
        city: formData.city,
        postalCode: formData.postalCode,
        notes: formData.notes,
      },
      items: verifiedItems,
      subtotal: Number(savedOrder.subtotal),
      delivery: Number(savedOrder.delivery_charge),
      total: Number(savedOrder.total),
      paymentMethod: method,
      status: "Pending",
      createdAt: new Date().toISOString(),
    };

    localStorage.setItem(
      ORDER_STORAGE_KEY,
      JSON.stringify(orderDetails)
    );
  }

  /* CLEAR CART AFTER COD ORDER */

  function clearCart() {
    localStorage.removeItem(CART_STORAGE_KEY);

    window.dispatchEvent(
      new Event("royalBazarCartUpdated")
    );

    setCartItems([]);
  }

  /* PLACE ORDER */

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (cartItems.length === 0 || isSubmitting) {
      return;
    }

    setIsSubmitting(true);

    try {
      if (
        !formData.fullName.trim() ||
        !formData.phone.trim() ||
        !formData.address.trim() ||
        !formData.city.trim()
      ) {
        throw new Error("Please complete all required fields.");
      }

      if (!/^03[0-9]{9}$/.test(formData.phone.trim())) {
        throw new Error("Please enter a valid Pakistani mobile number.");
      }

      /* CHECK VERIFIED EMAIL AGAIN ON SUBMISSION */

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Please login before placing your order.");
      }

      if (!user.email || !user.email_confirmed_at) {
        throw new Error(
          "Your email is not verified. Please verify your email before ordering."
        );
      }

      const accountEmail = user.email.trim().toLowerCase();

      if (
        !verifiedEmail ||
        accountEmail !== verifiedEmail ||
        formData.email.trim().toLowerCase() !== accountEmail
      ) {
        throw new Error(
          "Your checkout email does not match your verified account email. Please login again."
        );
      }

      const verifiedItems = await verifyCartBeforeOrder();

      /* SAFEPAY ONLINE PAYMENT */

      if (paymentMethod === "safepay") {
        const response = await fetch("/api/payments/safepay", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            customer: {
              full_name: formData.fullName.trim(),
              email: accountEmail,
              phone: formData.phone.trim(),
              address: formData.address.trim(),
              city: formData.city.trim(),
              postal_code: formData.postalCode.trim(),
              notes: formData.notes.trim(),
            },
            items: verifiedItems.map((item) => ({
              id: String(item.id),
              quantity: item.quantity,
              price: item.price,
              size: item.size || null,
            })),
          }),
        });

        const result = await response.json();

        if (!response.ok || !result.success || !result.checkoutUrl) {
          throw new Error(
            result.error || "Unable to start Safepay payment."
          );
        }

        window.location.assign(result.checkoutUrl);
        return;
      }

      /* CASH ON DELIVERY */

      const { data, error: orderError } = await supabase.rpc(
        "place_order",
        {
          p_customer: {
            fullName: formData.fullName.trim(),
            email: accountEmail,
            phone: formData.phone.trim(),
            address: formData.address.trim(),
            city: formData.city.trim(),
            postalCode: formData.postalCode.trim(),
            notes: formData.notes.trim(),
          },
          p_items: verifiedItems.map((item) => ({
            id: item.id,
            quantity: item.quantity,
            price: item.price,
            size: item.size || null,
          })),
        }
      );

      if (orderError) {
        console.error("Secure order error:", orderError);

        throw new Error(
          orderError.message ||
            "Unable to place your order. Please try again."
        );
      }

      const savedOrder = data as PlacedOrder | null;

      if (
        !savedOrder ||
        !savedOrder.id ||
        !savedOrder.order_number
      ) {
        throw new Error(
          "The order response was incomplete. Please check My Orders before trying again."
        );
      }

      saveOrderDetails(
        savedOrder,
        verifiedItems,
        "Cash on Delivery",
        accountEmail
      );

      clearCart();

      router.push(
        `/order-success?order=${encodeURIComponent(
          savedOrder.order_number
        )}&payment=${encodeURIComponent("Cash on Delivery")}`
      );
    } catch (error) {
      console.error("Unable to place order:", error);

      const message =
        error instanceof Error
          ? error.message
          : "Something went wrong while placing your order.";

      alert(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  /* LOADING SCREEN */

  if (!cartLoaded || authChecking) {
    return (
      <main className="checkout-page">
        <div className="checkout-top-strip" />

        <header className="checkout-header">
          <div className="checkout-header-inner">
            <BrandLogo />

            <span className="checkout-secure-label">
              <LockKeyhole size={15} />
              Secure Checkout
            </span>
          </div>
        </header>

        <section className="checkout-success">
          <LoaderCircle size={28} className="animate-spin" />
          <p>Verifying your account and loading your cart...</p>
        </section>
      </main>
    );
  }

  return (
    <main className="checkout-page">
      <div className="checkout-top-strip" />

      <header className="checkout-header">
        <div className="checkout-header-inner">
          <BrandLogo />

          <div className="checkout-secure-label">
            <LockKeyhole size={15} />
            Secure Checkout
          </div>
        </div>
      </header>

      {cartItems.length === 0 ? (
        <section className="checkout-success">
          <div className="checkout-success-icon">
            <ShoppingBag size={44} />
          </div>

          <span className="checkout-eyebrow">
            ROYAL BAZAR
          </span>

          <h1>Your Cart is Empty</h1>

          <p>
            Your shopping cart does not contain any products.
            Please explore our collection before proceeding
            to checkout.
          </p>

          <Link
            href="/shop"
            className="checkout-primary-button"
          >
            Explore Collection
          </Link>
        </section>
      ) : (
        <div className="checkout-container">
          <div className="checkout-back-row">
            <Link
              href="/cart"
              className="checkout-back-link"
            >
              <ArrowLeft size={16} />
              Back to Cart
            </Link>

            <div className="checkout-progress">
              <span className="checkout-progress-active">
                01 Cart
              </span>

              <span className="checkout-progress-line" />

              <span className="checkout-progress-current">
                02 Checkout
              </span>

              <span className="checkout-progress-line" />

              <span>03 Complete</span>
            </div>
          </div>

          <div className="checkout-heading">
            <span className="checkout-eyebrow">
              ALMOST THERE
            </span>

            <h1>Checkout</h1>

            <p>
              Complete your details to place your order.
            </p>
          </div>

          <form
            id={formId}
            className="checkout-layout"
            onSubmit={handleSubmit}
          >
            <div className="checkout-form-column">

              {/* CONTACT INFORMATION */}

              <section className="checkout-card">
                <div className="checkout-section-heading">
                  <div className="checkout-section-icon">
                    <MapPin size={19} />
                  </div>

                  <div>
                    <h2>Contact Information</h2>
                    <p>Your verified account email is used for orders.</p>
                  </div>
                </div>

                <div className="checkout-fields">
                  <div className="checkout-field checkout-field-full">
                    <label htmlFor="fullName">
                      Full Name *
                    </label>

                    <input
                      id="fullName"
                      name="fullName"
                      type="text"
                      placeholder="Enter your full name"
                      value={formData.fullName}
                      onChange={handleChange}
                      autoComplete="name"
                      required
                    />
                  </div>

                  <div className="checkout-field">
                    <label htmlFor="email">
                      Verified Email Address
                    </label>

                    <input
                      id="email"
                      name="email"
                      type="email"
                      value={formData.email}
                      readOnly
                      aria-readonly="true"
                      autoComplete="email"
                      required
                    />

                    <small>
                      This email belongs to your verified account and cannot be changed here.
                    </small>
                  </div>

                  <div className="checkout-field">
                    <label htmlFor="phone">
                      Phone Number *
                    </label>

                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      placeholder="03XX XXXXXXX"
                      value={formData.phone}
                      onChange={handleChange}
                      pattern="03[0-9]{9}"
                      title="Enter a valid Pakistani mobile number, e.g. 03001234567"
                      autoComplete="tel"
                      required
                    />
                  </div>
                </div>
              </section>

              {/* DELIVERY ADDRESS */}

              <section className="checkout-card">
                <div className="checkout-section-heading">
                  <div className="checkout-section-icon">
                    <Truck size={19} />
                  </div>

                  <div>
                    <h2>Delivery Address</h2>
                    <p>
                      Where should we deliver your order?
                    </p>
                  </div>
                </div>

                <div className="checkout-fields">
                  <div className="checkout-field checkout-field-full">
                    <label htmlFor="address">
                      Street Address *
                    </label>

                    <input
                      id="address"
                      name="address"
                      type="text"
                      placeholder="House number, street, area"
                      value={formData.address}
                      onChange={handleChange}
                      autoComplete="street-address"
                      required
                    />
                  </div>

                  <div className="checkout-field">
                    <label htmlFor="city">City *</label>

                    <input
                      id="city"
                      name="city"
                      type="text"
                      placeholder="Your city"
                      value={formData.city}
                      onChange={handleChange}
                      autoComplete="address-level2"
                      required
                    />
                  </div>

                  <div className="checkout-field">
                    <label htmlFor="postalCode">
                      Postal Code
                    </label>

                    <input
                      id="postalCode"
                      name="postalCode"
                      type="text"
                      placeholder="Postal code"
                      value={formData.postalCode}
                      onChange={handleChange}
                      autoComplete="postal-code"
                    />
                  </div>

                  <div className="checkout-field checkout-field-full">
                    <label htmlFor="notes">
                      Order Notes (Optional)
                    </label>

                    <textarea
                      id="notes"
                      name="notes"
                      rows={3}
                      placeholder="Any special delivery instructions?"
                      value={formData.notes}
                      onChange={handleChange}
                    />
                  </div>
                </div>
              </section>

              {/* PAYMENT METHOD */}

              <section className="checkout-card">
                <div className="checkout-section-heading">
                  <div className="checkout-section-icon">
                    <PackageCheck size={19} />
                  </div>

                  <div>
                    <h2>Payment Method</h2>
                    <p>Choose how you want to pay.</p>
                  </div>
                </div>

                <label className="checkout-payment-option">
                  <input
                    type="radio"
                    name="payment"
                    value="cod"
                    checked={paymentMethod === "cod"}
                    onChange={() => setPaymentMethod("cod")}
                  />

                  <span className="checkout-payment-radio" />

                  <span className="checkout-payment-content">
                    <strong>Cash on Delivery</strong>
                    <small>
                      Pay in cash when your order arrives.
                    </small>
                  </span>

                  <ShoppingBag size={21} />
                </label>

                <label className="checkout-payment-option">
                  <input
                    type="radio"
                    name="payment"
                    value="safepay"
                    checked={paymentMethod === "safepay"}
                    onChange={() => setPaymentMethod("safepay")}
                  />

                  <span className="checkout-payment-radio" />

                  <span className="checkout-payment-content">
                    <strong>Pay Online with Safepay</strong>
                    <small>
                      Secure online payment through Safepay.
                    </small>
                  </span>

                  <CreditCard size={21} />
                </label>

                <div className="checkout-payment-note">
                  <ShieldCheck size={17} />

                  {paymentMethod === "cod"
                    ? "Your payment will be collected at the time of delivery."
                    : "You will be redirected to Safepay's secure payment page to complete your payment."}
                </div>
              </section>
            </div>

            {/* ORDER SUMMARY */}

            <aside className="checkout-summary-column">
              <div className="checkout-summary-card">
                <h2>Order Summary</h2>

                <p className="checkout-summary-subtitle">
                  Review your selected items.
                </p>

                <div className="checkout-summary-products">
                  {cartItems.map((item, index) => (
                    <div
                      className="checkout-summary-product"
                      key={`${item.id}-${item.size || "one-size"}-${index}`}
                    >
                      <div className="checkout-summary-image">
                        <img
                          src={item.image}
                          alt={item.name}
                        />

                        <span>{item.quantity}</span>
                      </div>

                      <div className="checkout-summary-product-info">
                        <h3>{item.name}</h3>
                        <p>{item.category}</p>

                        {item.size && (
                          <p>Size: {item.size}</p>
                        )}
                      </div>

                      <strong>
                        {formatPrice(
                          item.price * item.quantity
                        )}
                      </strong>
                    </div>
                  ))}
                </div>

                <div className="checkout-summary-divider" />

                <div className="checkout-total-row">
                  <span>
                    Subtotal ({totalItems} items)
                  </span>

                  <strong>{formatPrice(subtotal)}</strong>
                </div>

                <div className="checkout-total-row">
                  <span>Delivery</span>

                  <strong>{formatPrice(delivery)}</strong>
                </div>

                <div className="checkout-summary-divider" />

                <div className="checkout-grand-total">
                  <span>Total Amount</span>

                  <strong>{formatPrice(total)}</strong>
                </div>

                <button
                  type="submit"
                  form={formId}
                  className="checkout-primary-button checkout-place-order"
                  disabled={isSubmitting || authChecking || !verifiedEmail}
                >
                  {isSubmitting ? (
                    <>
                      <LoaderCircle size={18} className="animate-spin" />
                      {paymentMethod === "safepay"
                        ? "Connecting to Safepay..."
                        : "Placing Order..."}
                    </>
                  ) : (
                    <>
                      {paymentMethod === "safepay"
                        ? "Pay with Safepay"
                        : "Place Order"}

                      <ArrowLeft
                        size={17}
                        className="checkout-button-arrow"
                      />
                    </>
                  )}
                </button>

                <div className="checkout-secure-note">
                  <LockKeyhole size={14} />
                  Secure and safe checkout
                </div>
              </div>

              <div className="checkout-delivery-note">
                <Truck size={22} />

                <div>
                  <strong>Reliable Delivery</strong>

                  <p>
                    Flat PKR 250 delivery charge per order.
                  </p>
                </div>
              </div>
            </aside>
          </form>
        </div>
      )}

      {/* FOOTER */}

      <footer className="checkout-footer">
        <p>
          © 2026 ROYAL BAZAR. All rights reserved.
        </p>

        <div>
          <Link href="/privacy-policy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/contact">Support</Link>
        </div>
      </footer>
    </main>
  );
}
