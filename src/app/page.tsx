
"use client";

import {
  useEffect,
  useMemo,
  useState,
  useId,
  useCallback,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  ArrowRight,
  ArrowUpRight,
  ShoppingBag,
  Heart,
  Search,
  UserRound,
  Menu,
  X,
  Truck,
  ShieldCheck,
  PackageCheck,
  Headphones,
  Instagram,
  Facebook,
  Youtube,
  Check,
  Plus,
} from "lucide-react";

import { createClient } from "../lib/supabase/client";

/* =========================================
   TYPES
========================================= */

type Product = {
  id: number;
  name: string;
  category: string;
  price: number;
  image: string;
  description: string;
  badge: string;
};

type CartItem = {
  id: number;
  name: string;
  category: string;
  price: number;
  image: string;
  quantity: number;
};

type WishlistEntry = Product | number;

/* =========================================
   FALLBACK IMAGES
   Only used when a category has no product.
========================================= */

const fallbackProducts: Product[] = [
  {
    id: 1,
    name: "Classic Formal Shirt",
    category: "Men's Fashion",
    price: 3499,
    image: "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=900&q=85",
    description: "Elegant formal shirt for a refined everyday look.",
    badge: "Featured",
  },
  {
    id: 2,
    name: "Premium Casual Shirt",
    category: "Men's Fashion",
    price: 2799,
    image: "https://cdn11.bigcommerce.com/s-lqiq2tqil5/images/stencil/3000w/products/377/2148/5401_OXFORD_SHIRT_NAVY__46820.1590361154.jpg?c=1",
    description: "A comfortable and versatile wardrobe essential.",
    badge: "",
  },
  {
    id: 3,
    name: "Classic White Sneakers",
    category: "Shoes",
    price: 5499,
    image: "https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?auto=format&fit=crop&w=900&q=85",
    description: "Premium sneakers with everyday comfort.",
    badge: "Popular",
  },
  {
    id: 4,
    name: "Premium Casual Sneakers",
    category: "Shoes",
    price: 4999,
    image: "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=900&q=85",
    description: "Contemporary casual footwear for men.",
    badge: "",
  },
  {
    id: 5,
    name: "Luxury Wrist Watch",
    category: "Watches",
    price: 7999,
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=85",
    description: "A sophisticated timepiece with timeless appeal.",
    badge: "Featured",
  },
  {
    id: 6,
    name: "Classic Leather Belt",
    category: "Accessories",
    price: 1799,
    image: "https://images.unsplash.com/photo-1664286074176-5206ee5dc878?auto=format&fit=crop&w=900&q=85",
    description: "A refined leather belt with a classic buckle.",
    badge: "",
  },
  {
    id: 7,
    name: "Premium Leather Wallet",
    category: "Wallets",
    price: 1999,
    image: "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=85",
    description: "A compact wallet for daily essentials.",
    badge: "Popular",
  },
  {
    id: 8,
    name: "Urban Travel Backpack",
    category: "Bags",
    price: 5499,
    image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=85",
    description: "A practical backpack for travel and daily use.",
    badge: "",
  },
  {
    id: 9,
    name: "Classic Sunglasses",
    category: "Accessories",
    price: 2499,
    image: "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=900&q=85",
    description: "Modern sunglasses with a timeless silhouette.",
    badge: "",
  },
  {
    id: 10,
    name: "Black Leather Bracelet",
    category: "Accessories",
    price: 2199,
    image: "https://images.pexels.com/photos/29218181/pexels-photo-29218181/free-photo-of-elegant-black-leather-anchor-bracelet.jpeg?auto=compress&dpr=1&h=750&w=1260",
    description: "A minimalist black braided leather bracelet for men.",
    badge: "",
  },
];

/* =========================================
   STORAGE KEYS
========================================= */

const CART_KEY = "royalBazarCart";
const WISHLIST_KEY = "royalBazarWishlist";
const OLD_WISHLIST_KEY = "royal-bazar-wishlist";
const MAX_QUANTITY = 10;

/* =========================================
   PRODUCT NORMALIZATION
========================================= */

function normalizeProduct(item: unknown): Product | null {
  if (!item || typeof item !== "object") {
    return null;
  }

  const value = item as Record<string, unknown>;

  const id = Number(value.id);
  const price = Number(value.price);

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
    name: String(value.name || "Untitled Product"),
    category: String(value.category || "Accessories"),
    price,
    image: String(value.image || ""),
    description: String(value.description || ""),
    badge: String(value.badge || ""),
  };
}

/* =========================================
   CART STORAGE
========================================= */

function readCart(): CartItem[] {
  try {
    const stored = localStorage.getItem(CART_KEY);

    if (!stored) return [];

    const parsed: unknown = JSON.parse(stored);

    if (!Array.isArray(parsed)) return [];

    const cartMap = new Map<number, CartItem>();

    parsed.forEach((item) => {
      if (!item || typeof item !== "object") return;

      const value = item as Record<string, unknown>;

      const id = Number(value.id);
      const price = Number(value.price);
      const quantity = Number(value.quantity);

      if (
        !Number.isFinite(id) ||
        id <= 0 ||
        !Number.isFinite(price) ||
        price < 0 ||
        !Number.isFinite(quantity) ||
        quantity <= 0
      ) {
        return;
      }

      const safeQuantity = Math.min(
        MAX_QUANTITY,
        Math.max(1, Math.floor(quantity))
      );

      const existing = cartMap.get(id);

      if (existing) {
        existing.quantity = Math.min(
          MAX_QUANTITY,
          existing.quantity + safeQuantity
        );
      } else {
        cartMap.set(id, {
          id,
          name: String(value.name || "Untitled Product"),
          category: String(value.category || "Accessories"),
          price,
          image: String(value.image || ""),
          quantity: safeQuantity,
        });
      }
    });

    return Array.from(cartMap.values());
  } catch (error) {
    console.error("Cart loading error:", error);
    return [];
  }
}

/* =========================================
   WISHLIST STORAGE
========================================= */

function readWishlistEntries(): WishlistEntry[] {
  try {
    const stored = localStorage.getItem(WISHLIST_KEY);

    const oldStored =
      stored === null
        ? localStorage.getItem(OLD_WISHLIST_KEY)
        : null;

    const source = stored ?? oldStored;

    if (!source) return [];

    const parsed: unknown = JSON.parse(source);

    if (!Array.isArray(parsed)) return [];

    const entries: WishlistEntry[] = [];

    parsed.forEach((item) => {
      if (
        typeof item === "number" ||
        typeof item === "string"
      ) {
        const id = Number(item);

        if (Number.isFinite(id) && id > 0) {
          entries.push(id);
        }

        return;
      }

      const product = normalizeProduct(item);

      if (product) {
        entries.push(product);
      }
    });

    return entries;
  } catch (error) {
    console.error("Wishlist loading error:", error);
    return [];
  }
}

function getWishlistIds(entries: WishlistEntry[]): number[] {
  return Array.from(
    new Set(
      entries
        .map((entry) =>
          typeof entry === "number" ? entry : entry.id
        )
        .filter((id) => Number.isFinite(id) && id > 0)
    )
  );
}

function saveWishlistEntries(entries: WishlistEntry[]) {
  const uniqueEntries = new Map<number, WishlistEntry>();

  entries.forEach((entry) => {
    const id =
      typeof entry === "number" ? entry : entry.id;

    if (Number.isFinite(id) && id > 0) {
      uniqueEntries.set(id, entry);
    }
  });

  const saved = Array.from(uniqueEntries.values());

  localStorage.setItem(WISHLIST_KEY, JSON.stringify(saved));
  localStorage.setItem(
    OLD_WISHLIST_KEY,
    JSON.stringify(getWishlistIds(saved))
  );

  return saved;
}

/* =========================================
   CATEGORIES
========================================= */

const categories = [
  {
    name: "Men's Fashion",
    filter: "Men's Fashion",
    fallbackIndex: 0,
  },
  {
    name: "Shoes",
    filter: "Shoes",
    fallbackIndex: 2,
  },
  {
    name: "Watches",
    filter: "Watches",
    fallbackIndex: 4,
  },
  {
    name: "Accessories",
    filter: "Accessories",
    fallbackIndex: 5,
  },
  {
    name: "Wallets",
    filter: "Wallets",
    fallbackIndex: 6,
  },
  {
    name: "Bags",
    filter: "Bags",
    fallbackIndex: 7,
  },
  {
    name: "Sunglasses",
    filter: "Accessories",
    fallbackIndex: 8,
    searchName: "sunglasses",
  },
  {
    name: "Bracelets",
    filter: "Accessories",
    fallbackIndex: 9,
    searchName: "bracelet",
  },
];

/* =========================================
   NAVIGATION
========================================= */

const navigation = [
  { name: "Home", href: "/" },
  { name: "Shop", href: "/shop" },
  { name: "Men's Fashion", href: "/shop?category=Men%27s%20Fashion" },
  { name: "Shoes", href: "/shop?category=Shoes" },
  { name: "Accessories", href: "/shop?category=Accessories" },
  { name: "About", href: "/about" },
  { name: "Contact", href: "/contact" },
];

/* =========================================
   BRAND LOGO
========================================= */

function BrandLogo() {
  const uniqueId = useId().replace(/:/g, "");

  return (
    <Link href="/" className="rb-logo" aria-label="Royal Bazar Home">
      <svg
        className="rb-logo-svg"
        viewBox="0 0 300 175"
        role="img"
        aria-label="RB Royal Bazar"
      >
        <text
          x="150"
          y="76"
          textAnchor="middle"
          className="rb-logo-initials"
        >
          RB
        </text>

        <defs>
          <path id={uniqueId} d="M 25 80 Q 150 153 275 80" />
        </defs>

        <text className="rb-logo-curved">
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
   HOMEPAGE
========================================= */

export default function HomePage() {
  const router = useRouter();

  const supabase = useMemo(() => createClient(), []);

  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState("");

  const [activeCategory, setActiveCategory] = useState("All");
  const [searchText, setSearchText] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<number[]>([]);

  const [notice, setNotice] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  /* =========================================
     LOAD PRODUCTS FROM SUPABASE
  ========================================= */

  const loadProducts = useCallback(
    async (showLoading = true) => {
      if (showLoading) {
        setProductsLoading(true);
      }

      setProductsError("");

      try {
        const { data, error } = await supabase
          .from("products")
          .select(
            "id, name, category, price, image, description, badge"
          )
          .eq("is_active", true)
          .order("created_at", { ascending: false });

        if (error) {
          throw error;
        }

        const formattedProducts = (data || [])
          .map((item) => normalizeProduct(item))
          .filter(
            (item): item is Product => item !== null
          );

        setProducts(formattedProducts);
      } catch (error) {
        console.error("Homepage products error:", error);

        setProductsError(
          error instanceof Error
            ? error.message
            : "Products could not be loaded. Please try again."
        );
      } finally {
        if (showLoading) {
          setProductsLoading(false);
        }
      }
    },
    [supabase]
  );

  /* INITIAL LOAD */

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  /* =========================================
     REALTIME PRODUCT UPDATES
  ========================================= */

  useEffect(() => {
    const channel = supabase
      .channel("homepage-products-realtime")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "products",
        },
        () => {
          loadProducts(false);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, loadProducts]);

  /* =========================================
     REFRESH WHEN USER RETURNS TO HOMEPAGE
  ========================================= */

  useEffect(() => {
    function handleFocus() {
      loadProducts(false);
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        loadProducts(false);
      }
    }

    window.addEventListener("focus", handleFocus);

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      window.removeEventListener("focus", handleFocus);

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, [loadProducts]);

  /* =========================================
     LOAD CART AND WISHLIST
  ========================================= */

  useEffect(() => {
    setCart(readCart());
    setWishlist(getWishlistIds(readWishlistEntries()));
  }, []);

  /* =========================================
     LISTEN FOR WISHLIST CHANGES
  ========================================= */

  useEffect(() => {
    function syncWishlist() {
      setWishlist(getWishlistIds(readWishlistEntries()));
    }

    window.addEventListener("storage", syncWishlist);
    window.addEventListener("royalWishlistUpdated", syncWishlist);

    return () => {
      window.removeEventListener("storage", syncWishlist);
      window.removeEventListener(
        "royalWishlistUpdated",
        syncWishlist
      );
    };
  }, []);

  /* =========================================
     LISTEN FOR CART CHANGES
  ========================================= */

  useEffect(() => {
    function syncCart() {
      setCart(readCart());
    }

    window.addEventListener("storage", syncCart);
    window.addEventListener("royalBazarCartUpdated", syncCart);
    window.addEventListener("focus", syncCart);
    window.addEventListener("pageshow", syncCart);

    return () => {
      window.removeEventListener("storage", syncCart);
      window.removeEventListener(
        "royalBazarCartUpdated",
        syncCart
      );
      window.removeEventListener("focus", syncCart);
      window.removeEventListener("pageshow", syncCart);
    };
  }, []);

  /* =========================================
     CUSTOMER AUTHENTICATION
  ========================================= */

  useEffect(() => {
    let mounted = true;

    async function checkCustomer() {
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (mounted && !error) {
        setIsLoggedIn(!!user);
      }
    }

    checkCustomer();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (mounted) {
          setIsLoggedIn(!!session?.user);
        }
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  /* =========================================
     AUTO HIDE NOTICE
  ========================================= */

  useEffect(() => {
    if (!notice) return;

    const timer = setTimeout(() => {
      setNotice("");
    }, 2500);

    return () => clearTimeout(timer);
  }, [notice]);

  /* =========================================
     CART COUNT
  ========================================= */

  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  /* =========================================
     FILTER PRODUCTS
  ========================================= */

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory =
        activeCategory === "All" ||
        product.category === activeCategory;

      const query = searchText.toLowerCase().trim();

      const matchesSearch =
        product.name.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query) ||
        product.badge.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [products, activeCategory, searchText]);

  /* =========================================
     DYNAMIC CATEGORY AND HERO IMAGES
  ========================================= */

  const getProductImage = useCallback(
    (category: string, fallbackIndex: number, searchName?: string) => {
      if (searchName) {
        const namedProduct = products.find(
          (item) =>
            item.name.toLowerCase().includes(searchName) &&
            item.image
        );

        if (namedProduct) {
          return namedProduct.image;
        }
      }

      const product = products.find(
        (item) =>
          item.category.toLowerCase() === category.toLowerCase() &&
          item.image
      );

      return product?.image || fallbackProducts[fallbackIndex].image;
    },
    [products]
  );

  const heroImages = {
    shirt: getProductImage("Men's Fashion", 0),
    watch: getProductImage("Watches", 4),
    shoes: getProductImage("Shoes", 2),
    wallet: getProductImage("Wallets", 6),
  };

  /* =========================================
     PRICE FORMAT
  ========================================= */

  const formatPrice = (price: number) =>
    `PKR ${price.toLocaleString("en-PK")}`;

  /* =========================================
     OPEN SHOP SECTION
  ========================================= */

  const openShopSection = () => {
    setActiveCategory("All");
    setSearchText("");

    document.getElementById("products")?.scrollIntoView({
      behavior: "smooth",
    });
  };

  /* =========================================
     ADD TO CART
  ========================================= */

  const addToCart = (productId: number) => {
    const product = products.find(
      (item) => item.id === productId
    );

    if (!product) return;

    const currentCart = readCart();

    const existing = currentCart.find(
      (item) => item.id === productId
    );

    let updatedCart: CartItem[];

    if (existing) {
      updatedCart = currentCart.map((item) =>
        item.id === productId
          ? {
              ...item,
              name: product.name,
              category: product.category,
              price: product.price,
              image: product.image,
              quantity: Math.min(
                item.quantity + 1,
                MAX_QUANTITY
              ),
            }
          : item
      );
    } else {
      updatedCart = [
        ...currentCart,
        {
          id: product.id,
          name: product.name,
          category: product.category,
          price: product.price,
          image: product.image,
          quantity: 1,
        },
      ];
    }

    localStorage.setItem(
      CART_KEY,
      JSON.stringify(updatedCart)
    );

    setCart(updatedCart);

    window.dispatchEvent(
      new Event("royalBazarCartUpdated")
    );

    setNotice(`${product.name} added to your cart.`);

    setTimeout(() => {
      router.push("/cart");
    }, 700);
  };

  /* =========================================
     ADD / REMOVE WISHLIST
  ========================================= */

  const toggleWishlist = (id: number, name: string) => {
    try {
      const currentEntries = readWishlistEntries();

      const alreadySaved = currentEntries.some(
        (entry) =>
          (typeof entry === "number" ? entry : entry.id) === id
      );

      let updatedEntries: WishlistEntry[];

      if (alreadySaved) {
        updatedEntries = currentEntries.filter(
          (entry) =>
            (typeof entry === "number" ? entry : entry.id) !== id
        );
      } else {
        const clickedProduct = products.find(
          (product) => product.id === id
        );

        if (!clickedProduct) return;

        updatedEntries = [...currentEntries, clickedProduct];
      }

      const savedEntries = saveWishlistEntries(updatedEntries);

      setWishlist(getWishlistIds(savedEntries));

      window.dispatchEvent(
        new Event("royalWishlistUpdated")
      );

      setNotice(
        alreadySaved
          ? `${name} removed from wishlist.`
          : `${name} added to wishlist.`
      );
    } catch (error) {
      console.error("Wishlist update error:", error);

      setNotice(
        "Unable to update wishlist. Please try again."
      );
    }
  };

  /* =========================================
     CATEGORY FILTER
  ========================================= */

  const selectCategory = (category: string) => {
    setActiveCategory(category);
    setSearchText("");

    document.getElementById("products")?.scrollIntoView({
      behavior: "smooth",
    });
  };

  /* =========================================
     RENDER
  ========================================= */

  return (
    <div className="royal-bazar">

      <div className="top-bar" aria-hidden="true" />

      {/* HEADER */}

      <header className="rb-header">
        <div className="rb-header-inner">

          <BrandLogo />

          <nav
            className={`rb-navigation ${
              mobileMenuOpen ? "rb-navigation-open" : ""
            }`}
            aria-label="Main navigation"
          >
            {navigation.map((item) => (
              <Link
                href={item.href}
                key={item.name}
                onClick={() => setMobileMenuOpen(false)}
                className="rb-nav-link"
              >
                {item.name}
              </Link>
            ))}
          </nav>

          <form
            className="rb-search"
            onSubmit={(event) => {
              event.preventDefault();

              document.getElementById("products")?.scrollIntoView({
                behavior: "smooth",
              });
            }}
          >
            <input
              type="search"
              placeholder="Search products..."
              value={searchText}
              onChange={(event) => {
                setSearchText(event.target.value);
                setActiveCategory("All");
              }}
              aria-label="Search products"
            />

            <button type="submit" aria-label="Search">
              <Search size={19} />
            </button>
          </form>

          <div className="rb-header-actions">

            <button
              type="button"
              aria-label={isLoggedIn ? "My Account" : "Login"}
              title={isLoggedIn ? "My Account" : "Login"}
              onClick={() =>
                router.push(isLoggedIn ? "/account" : "/login")
              }
            >
              <UserRound size={21} />
            </button>

            <Link
              href="/wishlist"
              aria-label="Wishlist"
              className="rb-header-link"
              style={{ position: "relative" }}
            >
              <Heart size={21} />

              {wishlist.length > 0 && (
                <span
                  className="header-count"
                  style={{
                    position: "absolute",
                    top: "-9px",
                    right: "-9px",
                    minWidth: "17px",
                    height: "17px",
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "10px",
                    lineHeight: 1,
                    padding: "0 3px",
                    zIndex: 2,
                  }}
                >
                  {wishlist.length}
                </span>
              )}
            </Link>

            <Link
              href="/cart"
              aria-label={`Shopping cart with ${cartCount} items`}
              className="rb-header-link"
              style={{
                position: "relative",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <ShoppingBag size={21} />

              {cartCount > 0 && (
                <span
                  className="header-count"
                  style={{
                    position: "absolute",
                    top: "-9px",
                    right: "-9px",
                    minWidth: "17px",
                    height: "17px",
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "10px",
                    lineHeight: 1,
                    padding: "0 3px",
                    zIndex: 2,
                  }}
                >
                  {cartCount}
                </span>
              )}
            </Link>

          </div>

          <button
            type="button"
            className="rb-mobile-menu-button"
            aria-label="Toggle navigation"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            {mobileMenuOpen ? <X /> : <Menu />}
          </button>

        </div>
      </header>

      {/* NOTIFICATION */}

      {notice && (
        <div className="rb-notice" role="status">
          <span>
            <Check size={16} />
            {notice}
          </span>

          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Dismiss notification"
          >
            <X size={17} />
          </button>
        </div>
      )}

      <main>

        {/* HERO */}

        <section className="rb-hero" id="home">
          <div className="rb-hero-inner">

            <div className="rb-hero-content">
              <span className="rb-eyebrow">
                WELCOME TO ROYAL BAZAR
              </span>

              <h1>
                Style That
                <br />
                Feels Like
                <br />
                <span>Royal.</span>
              </h1>

              <div className="rb-hero-features">
                <span>Premium Style</span>
                <span>Quality Essentials</span>
                <span>Pakistan-wide Delivery</span>
              </div>

              <button
                type="button"
                className="rb-primary-button"
                onClick={openShopSection}
              >
                Explore Collection
                <ArrowRight size={17} />
              </button>
            </div>

            <div className="rb-hero-visual">

              <div className="rb-hero-decoration" />

              <div className="rb-hero-image rb-hero-shirt">
                <img
                  src={heroImages.shirt}
                  alt="Men's formal shirt"
                  fetchPriority="high"
                />
              </div>

              <div className="rb-hero-image rb-hero-watch">
                <img
                  src={heroImages.watch}
                  alt="Luxury men's wrist watch"
                />
              </div>

              <div className="rb-hero-image rb-hero-shoes">
                <img
                  src={heroImages.shoes}
                  alt="Men's premium sneakers"
                />
              </div>

              <div className="rb-hero-image rb-hero-wallet">
                <img
                  src={heroImages.wallet}
                  alt="Men's leather wallet"
                />
              </div>

              <div className="rb-hero-caption">
                <span>THE ROYAL COLLECTION</span>
                <strong>Timeless. Refined. Yours.</strong>
              </div>

            </div>
          </div>
        </section>

        {/* CATEGORIES */}

        <section className="rb-section rb-categories" id="categories">

          <div className="rb-section-heading">
            <div>
              <span className="rb-section-eyebrow">FIND YOUR STYLE</span>
              <h2>Shop By Category</h2>
            </div>

            <Link href="/shop" className="rb-text-link">
              Explore All
              <ArrowUpRight size={18} />
            </Link>
          </div>

          <div className="rb-category-grid">
            {categories.map((category) => (
              <button
                type="button"
                key={category.name}
                className={`rb-category-card ${
                  activeCategory === category.filter
                    ? "rb-category-active"
                    : ""
                }`}
                onClick={() => selectCategory(category.filter)}
              >
                <span className="rb-category-image">
                  <img
                    src={getProductImage(
                      category.filter,
                      category.fallbackIndex,
                      category.searchName
                    )}
                    alt={category.name}
                    loading="lazy"
                  />

                  <span className="rb-category-arrow">
                    <ArrowUpRight size={16} />
                  </span>
                </span>

                <span className="rb-category-name">
                  {category.name}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* FEATURED PRODUCTS */}

        <section className="rb-products-section" id="products">
          <div className="rb-section">

            <div className="rb-products-heading">
              <span className="rb-section-eyebrow">
                HANDPICKED FOR YOU
              </span>

              <h2>Featured Products</h2>

              <div className="rb-heading-decoration">
                <span />
                <i>◆</i>
                <span />
              </div>

              <p>
                Explore our collection of men's fashion
                and everyday essentials.
              </p>
            </div>

            {/* FILTERS */}

            <div className="rb-filter-row">
              {[
                "All",
                "Men's Fashion",
                "Shoes",
                "Watches",
                "Accessories",
                "Wallets",
                "Bags",
              ].map((filter) => (
                <button
                  type="button"
                  key={filter}
                  onClick={() => setActiveCategory(filter)}
                  className={
                    activeCategory === filter
                      ? "rb-filter-active"
                      : ""
                  }
                >
                  {filter === "All" ? "All Products" : filter}
                </button>
              ))}
            </div>

            {/* LOADING */}

            {productsLoading && (
              <div className="rb-no-products">
                <p>Loading Royal Bazar products...</p>
              </div>
            )}

            {/* ERROR */}

            {!productsLoading && productsError && (
              <div className="rb-no-products">
                <h3>Unable to load products</h3>
                <p>{productsError}</p>

                <button
                  type="button"
                  onClick={() => loadProducts()}
                >
                  Try Again
                </button>
              </div>
            )}

            {/* PRODUCT GRID */}

            {!productsLoading && !productsError && (
              <>
                <div className="rb-products-grid">
                  {filteredProducts.map((product) => {
                    const saved = wishlist.includes(product.id);

                    return (
                      <article
                        className="rb-product-card"
                        key={product.id}
                      >
                        <div className="rb-product-image">

                          {product.badge && (
                            <span className="rb-product-badge">
                              {product.badge}
                            </span>
                          )}

                          <button
                            type="button"
                            className={`rb-wishlist-button ${
                              saved ? "rb-wishlist-active" : ""
                            }`}
                            onClick={(event) => {
                              event.preventDefault();
                              event.stopPropagation();

                              toggleWishlist(
                                product.id,
                                product.name
                              );
                            }}
                            aria-label={
                              saved
                                ? `Remove ${product.name} from wishlist`
                                : `Add ${product.name} to wishlist`
                            }
                            aria-pressed={saved}
                          >
                            <Heart
                              size={19}
                              strokeWidth={2}
                              fill={saved ? "currentColor" : "none"}
                            />
                          </button>

                          <Link
                            href={`/products/${product.id}`}
                            aria-label={`View ${product.name}`}
                          >
                            <img
                              src={
                                product.image ||
                                fallbackProducts[0].image
                              }
                              alt={product.name}
                              loading="lazy"
                            />
                          </Link>
                        </div>

                        <div className="rb-product-info">

                          <span className="rb-product-category">
                            {product.category}
                          </span>

                          <Link
                            href={`/products/${product.id}`}
                            className="rb-product-title-link"
                          >
                            <h3>{product.name}</h3>
                          </Link>

                          <p className="rb-product-description">
                            {product.description}
                          </p>

                          <div className="rb-product-bottom">
                            <strong>
                              {formatPrice(product.price)}
                            </strong>

                            <button
                              type="button"
                              onClick={() => addToCart(product.id)}
                              aria-label={`Add ${product.name} to cart`}
                            >
                              <ShoppingBag size={17} />
                              <Plus size={12} />
                            </button>
                          </div>

                        </div>
                      </article>
                    );
                  })}
                </div>

                {filteredProducts.length === 0 && (
                  <div className="rb-no-products">
                    <Search size={30} />

                    <h3>
                      {products.length === 0
                        ? "No products available yet"
                        : "No products found"}
                    </h3>

                    <p>
                      {products.length === 0
                        ? "Products added through the Admin Panel will appear here."
                        : "Try another product name or category."}
                    </p>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveCategory("All");
                        setSearchText("");
                      }}
                    >
                      Show All Products
                    </button>
                  </div>
                )}
              </>
            )}

            <div className="rb-view-all">
              <Link href="/shop">
                View All Products
                <ArrowRight size={17} />
              </Link>
            </div>

          </div>
        </section>

        {/* COLLECTION BANNERS */}

        <section className="rb-section rb-collections">

          <div className="rb-collection-heading">
            <span className="rb-section-eyebrow">THE ROYAL EDIT</span>
            <h2>Essentials That Define Your Style</h2>
            <p>
              Thoughtfully selected pieces for every occasion.
            </p>
          </div>

          <div className="rb-collection-grid">

            <div className="rb-collection-card rb-collection-dark">
              <div>
                <span>THE GENTLEMAN'S EDIT</span>

                <h3>
                  Everyday Style.
                  <br />
                  Elevated.
                </h3>

                <p>
                  Discover timeless clothing and refined essentials.
                </p>

                <Link
                  href="/shop?category=Men%27s%20Fashion"
                  className="rb-collection-button"
                >
                  Explore Men's Fashion
                  <ArrowRight size={16} />
                </Link>
              </div>

              <img
                src={heroImages.shirt}
                alt="Men's premium shirt"
                loading="lazy"
              />
            </div>

            <div className="rb-collection-card rb-collection-light">
              <div>
                <span>DETAILS MATTER</span>

                <h3>
                  Complete Your
                  <br />
                  Look.
                </h3>

                <p>
                  Watches, wallets, belts and accessories.
                </p>

                <Link
                  href="/shop?category=Accessories"
                  className="rb-collection-button"
                >
                  Explore Accessories
                  <ArrowRight size={16} />
                </Link>
              </div>

              <img
                src={heroImages.watch}
                alt="Premium men's wrist watch"
                loading="lazy"
              />
            </div>

          </div>
        </section>

        {/* DELIVERY POLICY */}

        <section
          className="rb-section rb-delivery-section"
          id="delivery"
        >
          <div className="rb-delivery-card">

            <div className="rb-delivery-icon">
              <Truck size={30} />
            </div>

            <div className="rb-delivery-copy">
              <span className="rb-section-eyebrow">
                ROYAL BAZAR DELIVERY POLICY
              </span>

              <h2>One Order. One Delivery Charge.</h2>

              <p>
                Order one product or multiple products together.
                You pay only PKR 250 delivery charge for the
                complete order.
              </p>
            </div>

            <div className="rb-delivery-price">
              <span>Delivery Charge</span>
              <strong>PKR 250</strong>
              <small>Per complete order</small>
            </div>

          </div>
        </section>

        {/* SERVICES */}

        <section className="rb-section rb-services">

          <div className="rb-service-item">
            <Truck size={26} />
            <div>
              <h3>Pakistan-wide Delivery</h3>
              <p>Delivery across Pakistan.</p>
            </div>
          </div>

          <div className="rb-service-item">
            <PackageCheck size={26} />
            <div>
              <h3>One Delivery Fee</h3>
              <p>PKR 250 per complete order.</p>
            </div>
          </div>

          <div className="rb-service-item">
            <ShieldCheck size={26} />
            <div>
              <h3>Cash on Delivery</h3>
              <p>Pay when your order arrives.</p>
            </div>
          </div>

          <div className="rb-service-item">
            <Headphones size={26} />
            <div>
              <h3>Customer Assistance</h3>
              <p>We're here to help.</p>
            </div>
          </div>

        </section>

        {/* ABOUT */}

        <section className="rb-about-section" id="about">
          <div className="rb-about-content">
            <span>ABOUT ROYAL BAZAR</span>

            <h2>The Royal Bazar Experience.</h2>

            <p>
              Royal Bazar brings together men's fashion,
              footwear and carefully selected accessories
              in one premium shopping destination.
              Quality, style and convenience are at the
              heart of our brand.
            </p>

            <Link href="/about" className="rb-about-button">
              Explore Our Collection
              <ArrowRight size={17} />
            </Link>
          </div>
        </section>

      </main>

      {/* FOOTER */}

      <footer className="rb-footer" id="contact">

        <div className="rb-footer-main">

          <div className="rb-footer-brand">
            <BrandLogo />

            <p>
              Premium men's fashion, footwear and accessories.
              Discover a style that feels truly royal.
            </p>
          </div>

          <div className="rb-footer-column">
            <h3>Quick Links</h3>
            <Link href="/">Home</Link>
            <Link href="/shop">Shop</Link>
            <Link href="/#categories">Categories</Link>
            <Link href="/about">About Us</Link>
          </div>

          <div className="rb-footer-column">
            <h3>Customer Care</h3>
            <Link href="/contact">Contact</Link>
            <Link href="/shipping-returns">
              Delivery Information
            </Link>
            <Link href="/faq">FAQs</Link>
            <Link href="/terms">Terms & Conditions</Link>
            <Link href="/privacy-policy">Privacy Policy</Link>
          </div>

          <div className="rb-footer-column rb-footer-contact">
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

            <div className="rb-social-links">
              <a href="#contact" aria-label="Facebook">
                <Facebook size={17} />
              </a>

              <a href="#contact" aria-label="Instagram">
                <Instagram size={17} />
              </a>

              <a href="#contact" aria-label="YouTube">
                <Youtube size={17} />
              </a>
            </div>
          </div>

        </div>

        <div className="rb-footer-bottom">
          <p>© 2026 Royal Bazar. All rights reserved.</p>
          <p>Proudly Pakistani</p>
        </div>

      </footer>
    </div>
  );
}
