
"use client";

import {
  useEffect,
  useMemo,
  useId,
  useState,
  useCallback,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import "./shop.css";

import {
  ArrowLeft,
  ShoppingBag,
  Heart,
  Search,
  SlidersHorizontal,
  ArrowUpDown,
  Check,
  X,
  Truck,
  ShieldCheck,
  PackageCheck,
  Instagram,
  Facebook,
  Youtube,
} from "lucide-react";

import { createClient } from "../../lib/supabase/client";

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

/* =========================================
   STORAGE KEYS
========================================= */

const CART_KEY = "royalBazarCart";
const WISHLIST_KEY = "royalBazarWishlist";
const OLD_WISHLIST_KEY = "royal-bazar-wishlist";
const MAX_QUANTITY = 10;

/* =========================================
   CATEGORIES
========================================= */

const categories = [
  "All",
  "Men's Fashion",
  "Shoes",
  "Watches",
  "Accessories",
  "Wallets",
  "Bags",
];

const categorySlugs: Record<string, string> = {
  "mens-fashion": "Men's Fashion",
  shoes: "Shoes",
  watches: "Watches",
  accessories: "Accessories",
  wallets: "Wallets",
  bags: "Bags",
};

/* =========================================
   PRODUCT NORMALIZATION
========================================= */

function normalizeProduct(item: unknown): Product | null {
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
    name: String(product.name || "Untitled Product"),
    category: String(product.category || "Accessories"),
    price,
    image: String(product.image || ""),
    description: String(product.description || ""),
    badge: String(product.badge || ""),
  };
}

/* =========================================
   READ STORED WISHLIST
========================================= */

function readStoredWishlist(): unknown[] {
  try {
    const saved = localStorage.getItem(WISHLIST_KEY);

    if (!saved) {
      return [];
    }

    const parsed: unknown = JSON.parse(saved);

    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Wishlist read error:", error);
    return [];
  }
}

/* =========================================
   SAVE WISHLIST
========================================= */

function saveWishlist(products: Product[]) {
  const uniqueProducts = Array.from(
    new Map(
      products.map((product) => [product.id, product])
    ).values()
  );

  const ids = uniqueProducts.map((product) => product.id);

  localStorage.setItem(
    WISHLIST_KEY,
    JSON.stringify(uniqueProducts)
  );

  localStorage.setItem(
    OLD_WISHLIST_KEY,
    JSON.stringify(ids)
  );

  return uniqueProducts;
}

/* =========================================
   BRAND LOGO
========================================= */

function BrandLogo() {
  const uniqueId = useId().replace(/:/g, "");

  return (
    <Link
      href="/"
      className="rb-logo"
      aria-label="Royal Bazar Homepage"
    >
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
          <path
            id={uniqueId}
            d="M 25 80 Q 150 153 275 80"
          />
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
   SHOP PAGE
========================================= */

export default function ShopPage() {
  const router = useRouter();

  const supabase = useMemo(() => createClient(), []);

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [activeCategory, setActiveCategory] = useState("All");
  const [searchText, setSearchText] = useState("");
  const [sortOption, setSortOption] = useState("featured");

  const [wishlist, setWishlist] = useState<number[]>([]);
  const [notice, setNotice] = useState("");

  /* =========================================
     LOAD PRODUCTS FROM SUPABASE
  ========================================= */

  const loadProducts = useCallback(async (showLoading = true) => {
    if (showLoading) {
      setLoading(true);
    }

    setLoadError("");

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

      const formattedProducts: Product[] = (data || [])
        .map((item) => normalizeProduct(item))
        .filter(
          (item): item is Product => item !== null
        );

      setProducts(formattedProducts);
    } catch (error) {
      console.error("Shop products error:", error);

      setLoadError(
        error instanceof Error
          ? error.message
          : "Products load nahi ho sake. Please try again."
      );
    } finally {
      if (showLoading) {
        setLoading(false);
      }
    }
  }, [supabase]);

  /* =========================================
     INITIAL PRODUCT LOAD
  ========================================= */

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  /* =========================================
     REALTIME PRODUCT UPDATES
  ========================================= */

  useEffect(() => {
    const channel = supabase
      .channel("shop-products-realtime")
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
     REFRESH WHEN USER RETURNS TO SHOP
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
     LOAD AND SYNCHRONIZE WISHLIST
  ========================================= */

  const loadWishlist = useCallback(async () => {
    try {
      const canonicalStored = localStorage.getItem(WISHLIST_KEY);

      let storedItems: unknown[] = [];

      if (canonicalStored !== null) {
        storedItems = readStoredWishlist();
      } else {
        const oldStored = localStorage.getItem(
          OLD_WISHLIST_KEY
        );

        if (oldStored) {
          const parsed: unknown = JSON.parse(oldStored);

          if (Array.isArray(parsed)) {
            storedItems = parsed;
          }
        }
      }

      const normalizedProducts: Product[] = [];
      const idsToFetch: number[] = [];

      storedItems.forEach((item) => {
        if (
          typeof item === "number" ||
          typeof item === "string"
        ) {
          const id = Number(item);

          if (Number.isFinite(id) && id > 0) {
            idsToFetch.push(id);
          }

          return;
        }

        const product = normalizeProduct(item);

        if (product) {
          normalizedProducts.push(product);
        }
      });

      const existingIds = new Set(
        normalizedProducts.map((product) => product.id)
      );

      const uniqueIdsToFetch = [
        ...new Set(idsToFetch),
      ].filter((id) => !existingIds.has(id));

      if (uniqueIdsToFetch.length > 0) {
        const { data, error } = await supabase
          .from("products")
          .select(
            "id, name, category, price, image, description, badge"
          )
          .in("id", uniqueIdsToFetch);

        if (error) {
          throw error;
        }

        const fetchedProducts = (data || [])
          .map((item) => normalizeProduct(item))
          .filter(
            (item): item is Product => item !== null
          );

        normalizedProducts.push(...fetchedProducts);
      }

      const uniqueProducts = Array.from(
        new Map(
          normalizedProducts.map((product) => [
            product.id,
            product,
          ])
        ).values()
      );

      const savedProducts = saveWishlist(uniqueProducts);

      setWishlist(
        savedProducts.map((product) => product.id)
      );
    } catch (error) {
      console.error("Wishlist loading error:", error);

      const fallback = readStoredWishlist()
        .map((item) => normalizeProduct(item))
        .filter(
          (item): item is Product => item !== null
        );

      setWishlist(
        fallback.map((product) => product.id)
      );
    }
  }, [supabase]);

  useEffect(() => {
    function handleWishlistUpdate() {
      loadWishlist();
    }

    loadWishlist();

    window.addEventListener(
      "storage",
      handleWishlistUpdate
    );

    window.addEventListener(
      "royalWishlistUpdated",
      handleWishlistUpdate
    );

    return () => {
      window.removeEventListener(
        "storage",
        handleWishlistUpdate
      );

      window.removeEventListener(
        "royalWishlistUpdated",
        handleWishlistUpdate
      );
    };
  }, [loadWishlist]);

  /* =========================================
     URL FILTERS
  ========================================= */

  useEffect(() => {
    const params = new URLSearchParams(
      window.location.search
    );

    const category = params.get("category");
    const query = params.get("q");

    if (category) {
      const normalizedCategory = category
        .toLowerCase()
        .replace(/[^a-z]/g, "");

      const matchedCategory =
        categorySlugs[normalizedCategory];

      if (matchedCategory) {
        setActiveCategory(matchedCategory);
      }
    }

    if (query) {
      setSearchText(query);
    }
  }, []);

  /* =========================================
     AUTO HIDE NOTIFICATION
  ========================================= */

  useEffect(() => {
    if (!notice) return;

    const timer = setTimeout(() => {
      setNotice("");
    }, 2500);

    return () => clearTimeout(timer);
  }, [notice]);

  /* =========================================
     PRICE FORMAT
  ========================================= */

  const formatPrice = (price: number) => {
    return `PKR ${price.toLocaleString("en-PK")}`;
  };

  /* =========================================
     SEARCH AND FILTER PRODUCTS
  ========================================= */

  const filteredProducts = useMemo(() => {
    const query = searchText.toLowerCase().trim();

    const filtered = products.filter((product) => {
      const matchesCategory =
        activeCategory === "All" ||
        product.category === activeCategory;

      const matchesSearch =
        product.name.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query) ||
        product.badge.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });

    switch (sortOption) {
      case "low-to-high":
        return [...filtered].sort(
          (a, b) => a.price - b.price
        );

      case "high-to-low":
        return [...filtered].sort(
          (a, b) => b.price - a.price
        );

      case "name":
        return [...filtered].sort(
          (a, b) => a.name.localeCompare(b.name)
        );

      default:
        return filtered;
    }
  }, [
    products,
    activeCategory,
    searchText,
    sortOption,
  ]);

  /* =========================================
     SEARCH SUBMIT
  ========================================= */

  function handleSearch(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setActiveCategory("All");

    const query = searchText.trim();
    const params = new URLSearchParams();

    if (query) {
      params.set("q", query);
    }

    router.replace(
      params.toString()
        ? `/shop?${params.toString()}`
        : "/shop",
      { scroll: false }
    );
  }

  /* =========================================
     TOGGLE WISHLIST
  ========================================= */

  function toggleWishlist(product: Product) {
    try {
      const storedItems = readStoredWishlist();

      const currentWishlist: Product[] = storedItems
        .map((item) => {
          if (
            typeof item === "number" ||
            typeof item === "string"
          ) {
            const id = Number(item);

            return (
              products.find(
                (savedProduct) => savedProduct.id === id
              ) || null
            );
          }

          return normalizeProduct(item);
        })
        .filter(
          (item): item is Product => item !== null
        );

      const alreadySaved = currentWishlist.some(
        (item) => item.id === product.id
      );

      const updatedWishlist = alreadySaved
        ? currentWishlist.filter(
            (item) => item.id !== product.id
          )
        : [...currentWishlist, product];

      const savedProducts = saveWishlist(updatedWishlist);

      setWishlist(
        savedProducts.map((item) => item.id)
      );

      setNotice(
        alreadySaved
          ? `${product.name} removed from wishlist.`
          : `${product.name} added to wishlist.`
      );

      window.dispatchEvent(
        new Event("royalWishlistUpdated")
      );
    } catch (error) {
      console.error("Wishlist update error:", error);

      setNotice(
        "Unable to update wishlist. Please try again."
      );
    }
  }

  /* =========================================
     ADD TO CART
  ========================================= */

  function addToCart(product: Product) {
    try {
      const saved = localStorage.getItem(CART_KEY);

      let currentCart: CartItem[] = [];

      if (saved) {
        const parsed: unknown = JSON.parse(saved);

        if (Array.isArray(parsed)) {
          currentCart = parsed
            .map((item) => {
              if (!item || typeof item !== "object") {
                return null;
              }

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
                return null;
              }

              return {
                id,
                name: String(value.name || "Untitled Product"),
                category: String(value.category || "Accessories"),
                price,
                image: String(value.image || ""),
                quantity: Math.min(
                  Math.floor(quantity),
                  MAX_QUANTITY
                ),
              };
            })
            .filter(
              (item): item is CartItem => item !== null
            );
        }
      }

      const existing = currentCart.find(
        (item) => item.id === product.id
      );

      let updatedCart: CartItem[];

      if (existing) {
        updatedCart = currentCart.map((item) =>
          item.id === product.id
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

      window.dispatchEvent(
        new Event("royalBazarCartUpdated")
      );

      router.push("/cart");
    } catch (error) {
      console.error("Cart error:", error);

      setNotice(
        "Unable to add this product. Please try again."
      );
    }
  }

  /* =========================================
     CLEAR FILTERS
  ========================================= */

  function clearFilters() {
    setActiveCategory("All");
    setSearchText("");
    setSortOption("featured");

    router.replace("/shop", { scroll: false });
  }

  /* =========================================
     CATEGORY SELECTION
  ========================================= */

  function selectCategory(category: string) {
    setActiveCategory(category);

    const params = new URLSearchParams();

    if (category !== "All") {
      params.set("category", category);
    }

    const query = searchText.trim();

    if (query) {
      params.set("q", query);
    }

    router.replace(
      params.toString()
        ? `/shop?${params.toString()}`
        : "/shop",
      { scroll: false }
    );
  }

  /* =========================================
     HERO PRODUCTS
  ========================================= */

  const heroProducts = products
    .filter((product) => product.image)
    .slice(0, 3);

  /* =========================================
     RENDER
  ========================================= */

  return (
    <div className="shop-page">

      <div className="top-bar" aria-hidden="true" />

      {/* HEADER */}

      <header className="shop-header">
        <div className="shop-header-inner">
          <BrandLogo />

          <Link href="/" className="shop-back-home">
            <ArrowLeft size={16} />
            Back to Home
          </Link>
        </div>
      </header>

      {/* NOTIFICATION */}

      {notice && (
        <div className="shop-notice" role="status">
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

        {/* HERO */}

        <section className="shop-hero">
          <div className="shop-hero-content">
            <span>THE ROYAL COLLECTION</span>

            <h1>
              Explore Our
              <br />
              <strong>Collection.</strong>
            </h1>

            <div className="shop-hero-line">
              <span />
            </div>
          </div>

          <div className="shop-hero-image">
            {heroProducts.map((product) => (
              <img
                key={product.id}
                src={product.image}
                alt={product.name}
              />
            ))}
          </div>
        </section>

        {/* SHOP MAIN */}

        <section className="shop-main">

          <div className="shop-title-row">
            <div>
              <h2>Shop All Products</h2>
            </div>

            <div className="shop-total-count">
              <ShoppingBag size={17} />

              <span>
                {loading
                  ? "Loading..."
                  : `${filteredProducts.length} Products`}
              </span>
            </div>
          </div>

          {/* SEARCH AND SORT */}

          <div className="shop-tools">

            <form
              className="shop-search"
              onSubmit={handleSearch}
            >
              <Search size={18} />

              <input
                type="search"
                placeholder="Search shirts, shoes, watches..."
                value={searchText}
                onChange={(event) =>
                  setSearchText(event.target.value)
                }
                aria-label="Search shop products"
              />

              {searchText && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchText("");
                    router.replace("/shop", {
                      scroll: false,
                    });
                  }}
                  aria-label="Clear search"
                >
                  <X size={16} />
                </button>
              )}
            </form>

            <label className="shop-sort">
              <ArrowUpDown size={16} />
              <span>Sort:</span>

              <select
                value={sortOption}
                onChange={(event) =>
                  setSortOption(event.target.value)
                }
              >
                <option value="featured">Featured</option>
                <option value="low-to-high">
                  Price: Low to High
                </option>
                <option value="high-to-low">
                  Price: High to Low
                </option>
                <option value="name">
                  Name: A to Z
                </option>
              </select>
            </label>

          </div>

          {/* CATEGORY FILTERS */}

          <div className="shop-filter-heading">
            <div>
              <SlidersHorizontal size={17} />
              <strong>Browse Categories</strong>
            </div>

            <button
              type="button"
              onClick={clearFilters}
            >
              Clear Filters
            </button>
          </div>

          <div className="shop-filter-list">
            {categories.map((category) => (
              <button
                type="button"
                key={category}
                className={
                  activeCategory === category
                    ? "shop-filter-active"
                    : ""
                }
                onClick={() => selectCategory(category)}
              >
                {category === "All"
                  ? "All Products"
                  : category}
              </button>
            ))}
          </div>

          {/* RESULTS HEADING */}

          <div className="shop-results-header">
            <div>
              <h3>
                {activeCategory === "All"
                  ? "All Collections"
                  : activeCategory}
              </h3>

              <p>
                {loading
                  ? "Loading products..."
                  : `Showing ${filteredProducts.length} products`}
              </p>
            </div>

            <span className="shop-result-delivery">
              PKR 250 delivery per complete order
            </span>
          </div>

          {/* LOADING / ERROR / PRODUCTS */}

          {loading ? (
            <div className="shop-empty">
              <ShoppingBag size={35} />
              <h3>Loading Collection</h3>
              <p>
                Please wait while we load our products.
              </p>
            </div>
          ) : loadError ? (
            <div className="shop-empty">
              <PackageCheck size={35} />

              <h3>Unable to Load Products</h3>

              <p>{loadError}</p>

              <button
                type="button"
                onClick={() => loadProducts()}
              >
                Try Again
              </button>
            </div>
          ) : filteredProducts.length > 0 ? (
            <div className="shop-product-grid">
              {filteredProducts.map((product) => {
                const saved = wishlist.includes(product.id);

                return (
                  <article
                    className="shop-product-card"
                    key={product.id}
                  >
                    <div className="shop-product-image">

                      {product.badge && (
                        <span className="shop-product-badge">
                          {product.badge}
                        </span>
                      )}

                      <button
                        type="button"
                        className={`shop-wishlist ${
                          saved
                            ? "shop-wishlist-active"
                            : ""
                        }`}
                        aria-label={
                          saved
                            ? "Remove from wishlist"
                            : "Add to wishlist"
                        }
                        aria-pressed={saved}
                        onClick={() =>
                          toggleWishlist(product)
                        }
                      >
                        <Heart
                          size={19}
                          fill={
                            saved
                              ? "currentColor"
                              : "none"
                          }
                        />
                      </button>

                      <Link href={`/products/${product.id}`}>
                        {product.image ? (
                          <img
                            src={product.image}
                            alt={product.name}
                            loading="lazy"
                          />
                        ) : (
                          <div className="shop-empty-image">
                            <PackageCheck size={35} />
                          </div>
                        )}
                      </Link>

                    </div>

                    <div className="shop-product-info">

                      <span>{product.category}</span>

                      <h3>{product.name}</h3>

                      <p>{product.description}</p>

                      <div className="shop-product-bottom">

                        <strong>
                          {formatPrice(product.price)}
                        </strong>

                        <button
                          type="button"
                          onClick={() =>
                            addToCart(product)
                          }
                        >
                          <ShoppingBag size={16} />
                          Add
                        </button>

                      </div>

                    </div>

                  </article>
                );
              })}
            </div>
          ) : (
            <div className="shop-empty">
              <Search size={35} />

              <h3>No matching products</h3>

              <p>
                {products.length === 0
                  ? "No active products are available right now."
                  : "We couldn't find products matching your search."}
              </p>

              <button
                type="button"
                onClick={clearFilters}
              >
                Show All Products
              </button>
            </div>
          )}

          {/* BOTTOM MESSAGE */}

          <div className="shop-bottom-message">
            <span />
            <p>
              You're viewing our complete collection.
            </p>
            <span />
          </div>

        </section>

        {/* DELIVERY STRIP */}

        <section className="shop-delivery-strip">

          <div>
            <Truck size={27} />

            <div>
              <strong>Pakistan-wide Delivery</strong>
              <span>Available across Pakistan</span>
            </div>
          </div>

          <div>
            <PackageCheck size={27} />

            <div>
              <strong>PKR 250 Per Order</strong>
              <span>
                One delivery fee for all items together
              </span>
            </div>
          </div>

          <div>
            <ShieldCheck size={27} />

            <div>
              <strong>Cash on Delivery</strong>
              <span>Available for customers</span>
            </div>
          </div>

        </section>

      </main>

      {/* FOOTER */}

      <footer className="rb-footer">

        <div className="rb-footer-main">

          <div className="rb-footer-brand">
            <BrandLogo />

            <p>
              Premium men's fashion, footwear and accessories.
            </p>
          </div>

          <div className="rb-footer-column">
            <h3>Quick Links</h3>

            <Link href="/">Home</Link>
            <Link href="/shop">Shop</Link>
            <Link href="/#categories">Categories</Link>
            <Link href="/about">About Us</Link>
            <Link href="/wishlist">Wishlist</Link>
            <Link href="/cart">Cart</Link>
          </div>

          <div className="rb-footer-column">
            <h3>Customer Care</h3>

            <Link href="/contact">Contact</Link>
            <Link href="/shipping-returns">
              Delivery Information
            </Link>
            <Link href="/faq">FAQs</Link>
            <Link href="/privacy-policy">
              Privacy Policy
            </Link>
            <Link href="/terms">
              Terms & Conditions
            </Link>
          </div>

          <div className="rb-footer-column rb-footer-contact">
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

            <div className="rb-social-links">

              <Link
                href="/contact"
                aria-label="Facebook"
              >
                <Facebook size={17} />
              </Link>

              <Link
                href="/contact"
                aria-label="Instagram"
              >
                <Instagram size={17} />
              </Link>

              <Link
                href="/contact"
                aria-label="YouTube"
              >
                <Youtube size={17} />
              </Link>

            </div>
          </div>

        </div>

        <div className="rb-footer-bottom">
          <p>
            © 2026 Royal Bazar. All rights reserved.
          </p>

          <p>Proudly Pakistani</p>
        </div>

      </footer>

    </div>
  );
}
