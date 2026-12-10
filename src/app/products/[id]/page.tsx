
"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
  useId,
} from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

import "./product.css";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  ShieldCheck,
  Truck,
  PackageCheck,
  Instagram,
  Facebook,
  Youtube,
  X,
} from "lucide-react";

import { createClient } from "../../../lib/supabase/client";

type Product = {
  id: number;
  name: string;
  category: string;
  price: number;
  image: string;
  description: string;
  badge: string;
  stock: number;
};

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

const CART_KEY = "royalBazarCart";
const WISHLIST_KEY = "royalBazarWishlist";
const HOME_WISHLIST_KEY = "royal-bazar-wishlist";

const MAX_QUANTITY = 10;

/* BRAND LOGO */

function BrandLogo() {
  const uniqueId = useId().replace(/:/g, "");

  return (
    <Link href="/" className="pd-logo" aria-label="Royal Bazar Homepage">
      <svg
        className="pd-logo-svg"
        viewBox="0 0 300 175"
        role="img"
        aria-label="RB Royal Bazar"
      >
        <text
          x="150"
          y="76"
          textAnchor="middle"
          className="pd-logo-initials"
        >
          RB
        </text>

        <defs>
          <path id={uniqueId} d="M 25 80 Q 150 153 275 80" />
        </defs>

        <text className="pd-logo-curved">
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

/* HELPERS */

function formatPrice(price: number) {
  return `PKR ${price.toLocaleString("en-PK")}`;
}

function getProductSizes(category: string) {
  if (category === "Men's Fashion") {
    return ["S", "M", "L", "XL", "XXL"];
  }

  if (category === "Shoes") {
    return ["40", "41", "42", "43", "44", "45"];
  }

  return [];
}

function mapProduct(item: {
  id: number | string;
  name: string | null;
  category: string | null;
  price: number | string;
  image: string | null;
  description: string | null;
  badge: string | null;
  stock: number | string | null;
}): Product {
  return {
    id: Number(item.id),
    name: item.name || "",
    category: item.category || "",
    price: Number(item.price || 0),
    image: item.image || "",
    description: item.description || "",
    badge: item.badge || "",
    stock: Math.max(0, Number(item.stock || 0)),
  };
}

function getSavedWishlistEntries(): unknown[] {
  try {
    const canonical = localStorage.getItem(WISHLIST_KEY);

    if (canonical) {
      const parsed: unknown = JSON.parse(canonical);

      if (Array.isArray(parsed)) {
        return parsed;
      }
    }

    const legacy = localStorage.getItem(HOME_WISHLIST_KEY);

    if (legacy) {
      const parsed: unknown = JSON.parse(legacy);

      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (error) {
    console.error("Wishlist reading error:", error);
  }

  return [];
}

function getWishlistEntryId(entry: unknown): number {
  if (typeof entry === "number" || typeof entry === "string") {
    return Number(entry);
  }

  if (
    typeof entry === "object" &&
    entry !== null &&
    "id" in entry
  ) {
    return Number((entry as { id: unknown }).id);
  }

  return 0;
}

function getCartItemSize(item: CartItem) {
  return item.size || "";
}

/* PRODUCT DETAILS */

function ProductDetailsContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const productId = Number(params.id);

  const supabase = useMemo(() => createClient(), []);

  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState("");

  const [wishlist, setWishlist] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [notice, setNotice] = useState("");

  /* LOAD PRODUCT FROM SUPABASE */

  const loadProduct = useCallback(async () => {
    if (!Number.isInteger(productId) || productId <= 0) {
      setError("Invalid product address.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data, error: productError } = await supabase
        .from("products")
        .select(
          "id, name, category, price, image, description, badge, stock"
        )
        .eq("id", productId)
        .eq("is_active", true)
        .maybeSingle();

      if (productError) {
        throw productError;
      }

      if (!data) {
        setProduct(null);
        setRelatedProducts([]);
        setError("This product is currently unavailable.");
        return;
      }

      const loadedProduct = mapProduct(data);

      if (
        !Number.isFinite(loadedProduct.id) ||
        !loadedProduct.name ||
        !Number.isFinite(loadedProduct.price)
      ) {
        setProduct(null);
        setError("This product has incomplete information.");
        return;
      }

      setProduct(loadedProduct);

      const { data: relatedData, error: relatedError } =
        await supabase
          .from("products")
          .select(
            "id, name, category, price, image, description, badge, stock"
          )
          .eq("is_active", true)
          .eq("category", loadedProduct.category)
          .neq("id", loadedProduct.id)
          .order("created_at", { ascending: false })
          .limit(4);

      if (relatedError) {
        console.error("Related products error:", relatedError);
      }

      setRelatedProducts(
        (relatedData || [])
          .map(mapProduct)
          .filter((item) => item.stock > 0)
      );
    } catch (err) {
      console.error("Product loading error:", err);

      setError("Unable to load this product. Please try again.");
      setProduct(null);
    } finally {
      setLoading(false);
    }
  }, [productId, supabase]);

  useEffect(() => {
    void loadProduct();
  }, [loadProduct]);

  /* REFRESH PRODUCT WHEN PAGE BECOMES ACTIVE */

  useEffect(() => {
    function handleFocus() {
      void loadProduct();
    }

    function handlePageShow() {
      void loadProduct();
    }

    window.addEventListener("focus", handleFocus);
    window.addEventListener("pageshow", handlePageShow);

    return () => {
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, [loadProduct]);

  /* SUPABASE REALTIME PRODUCT UPDATES */

  useEffect(() => {
    const channel = supabase
      .channel(`product-details-${productId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "products",
        },
        () => {
          void loadProduct();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [supabase, productId, loadProduct]);

  /* CHECK WISHLIST */

  useEffect(() => {
    const currentProductId = product?.id;

    if (currentProductId === undefined) {
      setWishlist(false);
      return;
    }

    function checkWishlist() {
      const entries = getSavedWishlistEntries();

      const isSaved = entries.some(
        (entry) => getWishlistEntryId(entry) === currentProductId
      );

      setWishlist(isSaved);
    }

    checkWishlist();

    window.addEventListener("storage", checkWishlist);
    window.addEventListener("royalWishlistUpdated", checkWishlist);
    window.addEventListener("royalBazarWishlistUpdated", checkWishlist);

    return () => {
      window.removeEventListener("storage", checkWishlist);
      window.removeEventListener("royalWishlistUpdated", checkWishlist);
      window.removeEventListener(
        "royalBazarWishlistUpdated",
        checkWishlist
      );
    };
  }, [product?.id]);

  /* CART COUNT */

  useEffect(() => {
    function updateCartCount() {
      try {
        const saved = localStorage.getItem(CART_KEY);
        const parsed: unknown = saved ? JSON.parse(saved) : [];

        if (!Array.isArray(parsed)) {
          setCartCount(0);
          return;
        }

        const count = parsed.reduce(
          (total: number, entry: unknown) => {
            if (
              typeof entry === "object" &&
              entry !== null &&
              "quantity" in entry
            ) {
              const itemQuantity = Number(
                (entry as { quantity: unknown }).quantity
              );

              return (
                total +
                (Number.isFinite(itemQuantity)
                  ? Math.max(0, itemQuantity)
                  : 0)
              );
            }

            return total;
          },
          0
        );

        setCartCount(count);
      } catch {
        setCartCount(0);
      }
    }

    updateCartCount();

    window.addEventListener("storage", updateCartCount);
    window.addEventListener("royalBazarCartUpdated", updateCartCount);

    return () => {
      window.removeEventListener("storage", updateCartCount);
      window.removeEventListener(
        "royalBazarCartUpdated",
        updateCartCount
      );
    };
  }, []);

  /* NOTICE TIMER */

  useEffect(() => {
    if (!notice) return;

    const timer = setTimeout(() => setNotice(""), 2500);

    return () => clearTimeout(timer);
  }, [notice]);

  /* RESET OPTIONS */

  useEffect(() => {
    setQuantity(1);
    setSelectedSize("");
  }, [productId]);

  /* TOGGLE WISHLIST */

  function toggleWishlist() {
    const currentProduct = product;

    if (!currentProduct) return;

    const savedEntries = getSavedWishlistEntries();

    const uniqueEntries: unknown[] = [];
    const seenIds = new Set<number>();

    savedEntries.forEach((entry) => {
      const id = getWishlistEntryId(entry);

      if (id > 0 && !seenIds.has(id)) {
        seenIds.add(id);
        uniqueEntries.push(entry);
      }
    });

    const alreadySaved = uniqueEntries.some(
      (entry) => getWishlistEntryId(entry) === currentProduct.id
    );

    let updatedEntries: unknown[];

    if (alreadySaved) {
      updatedEntries = uniqueEntries.filter(
        (entry) => getWishlistEntryId(entry) !== currentProduct.id
      );

      setWishlist(false);
      setNotice("Product removed from wishlist.");
    } else {
      updatedEntries = [...uniqueEntries, currentProduct];

      setWishlist(true);
      setNotice("Product added to wishlist.");
    }

    try {
      localStorage.setItem(
        WISHLIST_KEY,
        JSON.stringify(updatedEntries)
      );

      localStorage.setItem(
        HOME_WISHLIST_KEY,
        JSON.stringify(
          updatedEntries.map((entry) => getWishlistEntryId(entry))
        )
      );

      window.dispatchEvent(new Event("royalWishlistUpdated"));
      window.dispatchEvent(new Event("royalBazarWishlistUpdated"));
    } catch (err) {
      console.error("Wishlist saving error:", err);
      setNotice("Unable to update wishlist. Please try again.");
    }
  }

  /* ADD TO CART */

  function addToCart() {
    const currentProduct = product;

    if (!currentProduct) return;

    const sizes = getProductSizes(currentProduct.category);

    if (sizes.length > 0 && !selectedSize) {
      setNotice("Please select a size first.");
      return;
    }

    if (currentProduct.stock <= 0) {
      setNotice("Sorry, this product is out of stock.");
      return;
    }

    const maximumAllowed = Math.min(
      MAX_QUANTITY,
      currentProduct.stock
    );

    if (quantity > maximumAllowed) {
      setNotice(
        `Only ${currentProduct.stock} item(s) are available.`
      );
      setQuantity(maximumAllowed);
      return;
    }

    let currentCart: CartItem[] = [];

    try {
      const saved = localStorage.getItem(CART_KEY);
      const parsed: unknown = saved ? JSON.parse(saved) : [];

      if (Array.isArray(parsed)) {
        currentCart = parsed
          .filter((entry: unknown): entry is CartItem => {
            if (
              typeof entry !== "object" ||
              entry === null ||
              !("id" in entry) ||
              !("quantity" in entry)
            ) {
              return false;
            }

            const item = entry as {
              id: unknown;
              quantity: unknown;
            };

            return (
              Number.isFinite(Number(item.id)) &&
              Number.isFinite(Number(item.quantity)) &&
              Number(item.quantity) > 0
            );
          })
          .map((item) => ({
            ...item,
            id: Number(item.id),
            quantity: Math.max(1, Number(item.quantity)),
            size:
              typeof item.size === "string" && item.size
                ? item.size
                : undefined,
            stock: Math.max(0, Number(item.stock || 0)),
          }));
      }
    } catch (err) {
      console.error("Cart reading error:", err);
      currentCart = [];
    }

    /* STOCK LIMIT APPLIES TO ALL SIZES OF THIS PRODUCT */

    const totalProductQuantity = currentCart
      .filter((item) => item.id === currentProduct.id)
      .reduce((total, item) => total + item.quantity, 0);

    if (totalProductQuantity + quantity > maximumAllowed) {
      setNotice(
        `Only ${currentProduct.stock} item(s) of this product are available in total.`
      );
      return;
    }

    /* MATCH PRODUCT ID AND SELECTED SIZE */

    const existing = currentCart.find(
      (item) =>
        item.id === currentProduct.id &&
        getCartItemSize(item) === selectedSize
    );

    let updatedCart: CartItem[];

    if (existing) {
      updatedCart = currentCart.map((item) =>
        item.id === currentProduct.id &&
        getCartItemSize(item) === selectedSize
          ? {
              ...item,
              name: currentProduct.name,
              category: currentProduct.category,
              price: currentProduct.price,
              image: currentProduct.image,
              size: selectedSize || undefined,
              stock: currentProduct.stock,
              quantity: item.quantity + quantity,
            }
          : item
      );
    } else {
      updatedCart = [
        ...currentCart,
        {
          id: currentProduct.id,
          name: currentProduct.name,
          category: currentProduct.category,
          price: currentProduct.price,
          image: currentProduct.image,
          quantity,
          size: selectedSize || undefined,
          stock: currentProduct.stock,
        },
      ];
    }

    try {
      localStorage.setItem(
        CART_KEY,
        JSON.stringify(updatedCart)
      );

      setCartCount(
        updatedCart.reduce(
          (total, item) => total + item.quantity,
          0
        )
      );

      window.dispatchEvent(new Event("royalBazarCartUpdated"));

      setNotice(`${currentProduct.name} added to your cart.`);

      setTimeout(() => {
        router.push("/cart");
      }, 500);
    } catch (err) {
      console.error("Cart saving error:", err);
      setNotice("Unable to add product to cart. Please try again.");
    }
  }

  /* LOADING */

  if (loading) {
    return (
      <div className="product-details-page">
        <div className="top-bar" aria-hidden="true" />
        <div className="pd-loading">
          Loading Product Details...
        </div>
      </div>
    );
  }

  /* ERROR */

  if (error || !product) {
    return (
      <div className="product-details-page">
        <div className="top-bar" aria-hidden="true" />

        <header className="pd-header">
          <div className="pd-header-inner">
            <BrandLogo />

            <Link href="/shop" className="pd-back-link">
              <ArrowLeft size={17} />
              Back to Shop
            </Link>
          </div>
        </header>

        <div className="pd-loading">
          <h2>Product Unavailable</h2>
          <p>{error || "This product could not be found."}</p>

          <Link href="/shop" className="pd-back-link">
            Explore Products
            <ArrowRight size={17} />
          </Link>
        </div>
      </div>
    );
  }

  const sizes = getProductSizes(product.category);

  const maximumAllowed = Math.min(
    MAX_QUANTITY,
    product.stock
  );

  const outOfStock = product.stock <= 0;

  return (
    <div className="product-details-page">
      <div className="top-bar" aria-hidden="true" />

      <header className="pd-header">
        <div className="pd-header-inner">
          <BrandLogo />

          <Link href="/shop" className="pd-back-link">
            <ArrowLeft size={17} />
            Back to Shop
          </Link>
        </div>
      </header>

      {notice && (
        <div className="pd-notice" role="status">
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

      <main>
        <section className="pd-main">
          <div className="pd-gallery">
            <div className="pd-main-image">
              {product.badge && (
                <span className="pd-image-badge">
                  {product.badge}
                </span>
              )}

              <img
                src={
                  product.image ||
                  "https://placehold.co/900x1100/f5f0e8/75644e?text=Royal+Bazar"
                }
                alt={product.name}
              />
            </div>

            <div className="pd-image-caption">
              <span>ROYAL BAZAR</span>
              <span>PRODUCT COLLECTION</span>
            </div>
          </div>

          <div className="pd-information">
            <span className="pd-category">
              {product.category}
            </span>

            <h1>{product.name}</h1>

            <div className="pd-title-line" />

            <p className="pd-description">
              {product.description}
            </p>

            <div className="pd-price">
              {formatPrice(product.price)}
            </div>

            <p className="pd-tax-note">
              Price displayed in Pakistani Rupees.
              {" "}
              {outOfStock
                ? "Currently out of stock."
                : `${product.stock} item(s) available.`}
            </p>

            <div className="pd-divider" />

            {sizes.length > 0 && (
              <div className="pd-size-section">
                <div className="pd-option-heading">
                  <strong>Select Size</strong>
                  <span>Required</span>
                </div>

                <div className="pd-size-options">
                  {sizes.map((size) => (
                    <button
                      type="button"
                      key={size}
                      className={
                        selectedSize === size
                          ? "pd-size-active"
                          : ""
                      }
                      onClick={() => {
                        setSelectedSize(size);
                        setNotice("");
                      }}
                      aria-pressed={selectedSize === size}
                      disabled={outOfStock}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {sizes.length === 0 && (
              <div className="pd-one-size">
                <span>Product Size</span>
                <strong>One Size</strong>
              </div>
            )}

            <div className="pd-quantity-section">
              <strong>Quantity</strong>

              <div className="pd-quantity-control">
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((current) =>
                      Math.max(1, current - 1)
                    )
                  }
                  aria-label="Decrease quantity"
                  disabled={outOfStock || quantity <= 1}
                >
                  <Minus size={16} />
                </button>

                <span>{quantity}</span>

                <button
                  type="button"
                  onClick={() =>
                    setQuantity((current) =>
                      Math.min(maximumAllowed, current + 1)
                    )
                  }
                  aria-label="Increase quantity"
                  disabled={
                    outOfStock || quantity >= maximumAllowed
                  }
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>

            <div className="pd-actions">
              <button
                type="button"
                className="pd-add-cart"
                onClick={addToCart}
                disabled={outOfStock}
              >
                <ShoppingBag size={19} />
                {outOfStock ? "Out of Stock" : "Add to Cart"}
              </button>

              <button
                type="button"
                className={`pd-wishlist ${
                  wishlist ? "pd-wishlist-active" : ""
                }`}
                onClick={toggleWishlist}
                aria-label={
                  wishlist
                    ? "Remove from wishlist"
                    : "Add to wishlist"
                }
                aria-pressed={wishlist}
              >
                <Heart
                  size={20}
                  fill={wishlist ? "currentColor" : "none"}
                />
              </button>
            </div>

            <div className="pd-delivery-box">
              <div className="pd-delivery-row">
                <Truck size={21} />
                <div>
                  <strong>Pakistan-wide Delivery</strong>
                  <span>
                    Delivery available across Pakistan.
                  </span>
                </div>
              </div>

              <div className="pd-delivery-row">
                <PackageCheck size={21} />
                <div>
                  <strong>PKR 250 Delivery Charges</strong>
                  <span>
                    One delivery fee per complete order.
                  </span>
                </div>
              </div>

              <div className="pd-delivery-row">
                <ShieldCheck size={21} />
                <div>
                  <strong>Cash on Delivery</strong>
                  <span>Pay when your order arrives.</span>
                </div>
              </div>
            </div>

            <div className="pd-cart-status">
              <ShoppingBag size={15} />
              Items in your cart: {cartCount}
            </div>
          </div>
        </section>

        <section className="pd-extra-information">
          <div>
            <span>01</span>
            <h3>Product Details</h3>
            <p>{product.description}</p>
          </div>

          <div>
            <span>02</span>
            <h3>Delivery Information</h3>
            <p>
              A flat PKR 250 delivery charge applies to the complete
              order, regardless of the number of items.
            </p>
          </div>

          <div>
            <span>03</span>
            <h3>Payment Method</h3>
            <p>
              Cash on Delivery is available for customers across
              Pakistan.
            </p>
          </div>
        </section>

        {relatedProducts.length > 0 && (
          <section className="pd-related-section">
            <div className="pd-related-heading">
              <div>
                <span>COMPLETE YOUR COLLECTION</span>
                <h2>You May Also Like</h2>
              </div>

              <Link href="/shop">
                View All Products
                <ArrowRight size={17} />
              </Link>
            </div>

            <div className="pd-related-grid">
              {relatedProducts.map((item) => (
                <Link
                  href={`/products/${item.id}`}
                  className="pd-related-card"
                  key={item.id}
                >
                  <div className="pd-related-image">
                    <img
                      src={
                        item.image ||
                        "https://placehold.co/600x700/f5f0e8/75644e?text=Royal+Bazar"
                      }
                      alt={item.name}
                      loading="lazy"
                    />
                  </div>

                  <div className="pd-related-info">
                    <span>{item.category}</span>
                    <h3>{item.name}</h3>
                    <strong>{formatPrice(item.price)}</strong>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="pd-footer">
        <div className="pd-footer-main">
          <div className="pd-footer-brand">
            <BrandLogo />
            <p>
              Premium men's fashion, footwear and accessories.
            </p>
          </div>

          <div className="pd-footer-column">
            <h3>Quick Links</h3>
            <Link href="/">Home</Link>
            <Link href="/shop">Shop</Link>
            <Link href="/#categories">Categories</Link>
            <Link href="/about">About Us</Link>
            <Link href="/wishlist">Wishlist</Link>
            <Link href="/cart">Cart</Link>
          </div>

          <div className="pd-footer-column">
            <h3>Customer Care</h3>
            <Link href="/contact">Contact</Link>
            <Link href="/shipping-returns">Shipping & Returns</Link>
            <Link href="/faq">FAQs</Link>
            <Link href="/privacy-policy">Privacy Policy</Link>
            <Link href="/terms">Terms & Conditions</Link>
          </div>

          <div className="pd-footer-column pd-footer-contact">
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

            <div className="pd-social-links">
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

        <div className="pd-footer-bottom">
          <p>© 2026 Royal Bazar. All rights reserved.</p>
          <p>Proudly Pakistani</p>
        </div>
      </footer>
    </div>
  );
}

export default function ProductDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="product-details-page">
          <div className="pd-loading">
            Loading Product Details...
          </div>
        </div>
      }
    >
      <ProductDetailsContent />
    </Suspense>
  );
}
