
"use client";

import {
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  ImagePlus,
  Package,
  Eye,
  EyeOff,
  LoaderCircle,
} from "lucide-react";

import { createClient } from "../../../lib/supabase/client";

import "../admin.css";
import "./products.css";

type Product = {
  id: number;
  name: string;
  category: string;
  price: number;
  stock: number;
  image: string;
  active: boolean;
};

const categories = [
  "Men's Fashion",
  "Shoes",
  "Watches",
  "Accessories",
  "Wallets",
  "Bags",
  "Jewelry",
];

const BUCKET_NAME = "product-images";

export default function AdminProductsPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [preview, setPreview] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [changingStatusId, setChangingStatusId] = useState<number | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);

  const [form, setForm] = useState({
    name: "",
    category: "Men's Fashion",
    price: "",
    stock: "",
    image: "",
  });

  /* =====================================
     LOAD ADMIN AND PRODUCTS
  ===================================== */

  useEffect(() => {
    let mounted = true;

    async function loadAdminAndProducts() {
      setLoading(true);
      setError("");

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (!mounted) return;

      if (authError || !user) {
        router.replace("/login");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      if (!mounted) return;

      if (profileError) {
        setError("Unable to verify your admin account. Please try again.");
        setLoading(false);
        return;
      }

      if (profile?.role !== "admin") {
        setIsAdmin(false);
        setLoading(false);
        return;
      }

      setIsAdmin(true);

      const { data, error: productsError } = await supabase
        .from("products")
        .select("id, name, category, price, stock, image, is_active")
        .order("created_at", { ascending: false });

      if (!mounted) return;

      if (productsError) {
        setError(
          "Products could not be loaded. Please check your Supabase policies."
        );
        setLoading(false);
        return;
      }

      const formattedProducts: Product[] = (data ?? []).map((item) => ({
        id: Number(item.id),
        name: item.name,
        category: item.category,
        price: Number(item.price),
        stock: Number(item.stock),
        image: item.image || "",
        active: item.is_active,
      }));

      setProducts(formattedProducts);
      setLoading(false);
    }

    loadAdminAndProducts();

    return () => {
      mounted = false;
    };
  }, [router, supabase]);

  /* =====================================
     FILTER PRODUCTS
  ===================================== */

  const filteredProducts = products.filter((product) => {
    const matchesSearch = product.name
      .toLowerCase()
      .includes(search.toLowerCase().trim());

    const matchesCategory =
      categoryFilter === "All" ||
      product.category === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  /* =====================================
     STORAGE HELPERS
  ===================================== */

  function getStoragePath(imageUrl: string) {
    const marker = `/storage/v1/object/public/${BUCKET_NAME}/`;
    const markerIndex = imageUrl.indexOf(marker);

    if (markerIndex === -1) return null;

    return imageUrl
      .slice(markerIndex + marker.length)
      .split("?")[0];
  }

  async function uploadProductImage(file: File) {
    const safeFileName = file.name
      .toLowerCase()
      .replace(/[^a-z0-9.-]/g, "-");

    const filePath = `products/${crypto.randomUUID()}-${safeFileName}`;

    const { error: uploadError } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type,
      });

    if (uploadError) {
      throw new Error(uploadError.message);
    }

    const { data } = supabase.storage
      .from(BUCKET_NAME)
      .getPublicUrl(filePath);

    return {
      url: data.publicUrl,
      path: filePath,
    };
  }

  /* =====================================
     FORM HELPERS
  ===================================== */

  function resetForm() {
    setForm({
      name: "",
      category: "Men's Fashion",
      price: "",
      stock: "",
      image: "",
    });

    setPreview("");
    setSelectedFile(null);
    setEditingId(null);
  }

  function openAddForm() {
    resetForm();
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function openEditForm(product: Product) {
    setEditingId(product.id);

    setForm({
      name: product.name,
      category: product.category,
      price: String(product.price),
      stock: String(product.stock),
      image: product.image,
    });

    setPreview(product.image);
    setSelectedFile(null);
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  /* =====================================
     SELECT PRODUCT IMAGE
  ===================================== */

  function handleImageUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Please select a JPG, PNG or WEBP image.");
      event.target.value = "";
      return;
    }

    if (file.size > 3 * 1024 * 1024) {
      setError("Image size should be less than 3 MB.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setPreview(String(reader.result || ""));
      setSelectedFile(file);
      setError("");
    };

    reader.onerror = () => {
      setError("Unable to read this image. Please try another one.");
    };

    reader.readAsDataURL(file);
  }

  /* =====================================
     ADD OR UPDATE PRODUCT
  ===================================== */

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!form.name.trim()) {
      setError("Please enter a product name.");
      return;
    }

    const price = Number(form.price);
    const stock = Number(form.stock);

    if (!Number.isFinite(price) || price <= 0) {
      setError("Please enter a valid product price.");
      return;
    }

    if (!Number.isInteger(stock) || stock < 0) {
      setError("Please enter a valid stock quantity.");
      return;
    }

    setSaving(true);

    let uploadedImagePath: string | null = null;

    try {
      // Existing image stays unchanged unless a new file is selected.
      let imageUrl = form.image.trim();

      // Upload selected image to Supabase Storage.
      if (selectedFile) {
        const uploaded = await uploadProductImage(selectedFile);
        imageUrl = uploaded.url;
        uploadedImagePath = uploaded.path;
      }

      const productData = {
        name: form.name.trim(),
        category: form.category,
        price,
        stock,
        image: imageUrl || null,
      };

      if (editingId !== null) {
        const oldProduct = products.find(
          (product) => product.id === editingId
        );

        const { data, error: updateError } = await supabase
          .from("products")
          .update(productData)
          .eq("id", editingId)
          .select("id, name, category, price, stock, image, is_active")
          .single();

        if (updateError) {
          // Remove the newly uploaded image if database update failed.
          if (uploadedImagePath) {
            await supabase.storage
              .from(BUCKET_NAME)
              .remove([uploadedImagePath]);
          }

          throw new Error(updateError.message);
        }

        const updatedProduct: Product = {
          id: Number(data.id),
          name: data.name,
          category: data.category,
          price: Number(data.price),
          stock: Number(data.stock),
          image: data.image || "",
          active: data.is_active,
        };

        setProducts((current) =>
          current.map((product) =>
            product.id === editingId ? updatedProduct : product
          )
        );

        // Remove old Storage image after successful database update.
        if (
          selectedFile &&
          oldProduct?.image &&
          oldProduct.image !== updatedProduct.image
        ) {
          const oldPath = getStoragePath(oldProduct.image);

          if (oldPath) {
            await supabase.storage
              .from(BUCKET_NAME)
              .remove([oldPath]);
          }
        }

        setSuccess("Product updated successfully.");
      } else {
        const { data, error: insertError } = await supabase
          .from("products")
          .insert({
            ...productData,
            is_active: true,
          })
          .select("id, name, category, price, stock, image, is_active")
          .single();

        if (insertError) {
          if (uploadedImagePath) {
            await supabase.storage
              .from(BUCKET_NAME)
              .remove([uploadedImagePath]);
          }

          throw new Error(insertError.message);
        }

        const newProduct: Product = {
          id: Number(data.id),
          name: data.name,
          category: data.category,
          price: Number(data.price),
          stock: Number(data.stock),
          image: data.image || "",
          active: data.is_active,
        };

        setProducts((current) => [newProduct, ...current]);

        setSuccess("Product added successfully.");
      }

      setShowForm(false);
      resetForm();
    } catch (uploadOrSaveError) {
      setError(
        uploadOrSaveError instanceof Error
          ? uploadOrSaveError.message
          : "Something went wrong while saving the product."
      );
    } finally {
      setSaving(false);
    }
  }

  /* =====================================
     DELETE PRODUCT
  ===================================== */

  async function deleteProduct(id: number) {
    const confirmed = window.confirm(
      "Are you sure you want to permanently delete this product?"
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");
    setDeletingId(id);

    const product = products.find((item) => item.id === id);

    const { error: deleteError } = await supabase
      .from("products")
      .delete()
      .eq("id", id);

    if (deleteError) {
      setError(deleteError.message);
      setDeletingId(null);
      return;
    }

    setProducts((current) =>
      current.filter((item) => item.id !== id)
    );

    // Delete the image from Storage if it belongs to this bucket.
    if (product?.image) {
      const imagePath = getStoragePath(product.image);

      if (imagePath) {
        const { error: imageDeleteError } = await supabase.storage
          .from(BUCKET_NAME)
          .remove([imagePath]);

        if (imageDeleteError) {
          setSuccess(
            "Product deleted, but its image could not be removed from Storage."
          );
          setDeletingId(null);
          return;
        }
      }
    }

    setSuccess("Product deleted successfully.");
    setDeletingId(null);
  }

  /* =====================================
     ACTIVATE / DEACTIVATE PRODUCT
  ===================================== */

  async function toggleStatus(product: Product) {
    setError("");
    setSuccess("");
    setChangingStatusId(product.id);

    const newStatus = !product.active;

    const { error: statusError } = await supabase
      .from("products")
      .update({ is_active: newStatus })
      .eq("id", product.id);

    if (statusError) {
      setError(statusError.message);
      setChangingStatusId(null);
      return;
    }

    setProducts((current) =>
      current.map((item) =>
        item.id === product.id
          ? { ...item, active: newStatus }
          : item
      )
    );

    setSuccess(
      newStatus
        ? "Product is now active."
        : "Product is now inactive."
    );

    setChangingStatusId(null);
  }

  /* =====================================
     LOADING SCREEN
  ===================================== */

  if (loading) {
    return (
      <main className="admin-products-page">
        <div
          style={{
            minHeight: "60vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "12px",
          }}
        >
          <LoaderCircle size={32} className="animate-spin" />
          <p>Loading product management...</p>
        </div>
      </main>
    );
  }

  /* =====================================
     ACCESS DENIED
  ===================================== */

  if (!isAdmin) {
    return (
      <main className="admin-products-page">
        <div
          style={{
            minHeight: "60vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            gap: "14px",
            padding: "24px",
          }}
        >
          <EyeOff size={38} />
          <h1>Admin Access Required</h1>
          <p>
            Your account does not have permission to manage store products.
          </p>

          <Link href="/" className="products-back-link">
            <ArrowLeft size={16} />
            Back to Store
          </Link>
        </div>
      </main>
    );
  }

  /* =====================================
     ADMIN PRODUCTS PAGE
  ===================================== */

  return (
    <main className="admin-products-page">
      <header className="products-page-header">
        <div>
          <Link href="/admin" className="products-back-link">
            <ArrowLeft size={16} />
            Back to Dashboard
          </Link>

          <p className="products-eyebrow">STORE MANAGEMENT</p>
          <h1>Product Management</h1>
          <p>Manage your Royal Bazar product collection.</p>
        </div>

        <button
          type="button"
          className="products-add-btn"
          onClick={openAddForm}
        >
          <Plus size={18} />
          Add New Product
        </button>
      </header>

      {/* NOTIFICATIONS */}

      {error && (
        <div
          role="alert"
          style={{
            padding: "13px 16px",
            marginBottom: "18px",
            background: "#fff0ed",
            color: "#a33b2e",
            borderRadius: "8px",
          }}
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          style={{
            padding: "13px 16px",
            marginBottom: "18px",
            background: "#edf8ef",
            color: "#276b39",
            borderRadius: "8px",
          }}
        >
          {success}
        </div>
      )}

      {/* SUMMARY */}

      <section className="products-summary">
        <div>
          <Package size={20} />
          <span>Total Products</span>
          <strong>{products.length}</strong>
        </div>

        <div>
          <Eye size={20} />
          <span>Active Products</span>
          <strong>
            {products.filter((product) => product.active).length}
          </strong>
        </div>

        <div>
          <EyeOff size={20} />
          <span>Inactive Products</span>
          <strong>
            {products.filter((product) => !product.active).length}
          </strong>
        </div>
      </section>

      {/* PRODUCTS PANEL */}

      <section className="products-management-panel">
        <div className="products-toolbar">
          <div>
            <h2>All Products</h2>
            <p>Your store inventory</p>
          </div>

          <div className="products-filters">
            <div className="products-search">
              <Search size={17} />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search products..."
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              aria-label="Filter by category"
            >
              <option value="All">All Categories</option>

              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* PRODUCTS TABLE */}

        <div className="products-table-wrap">
          <table className="products-table">
            <thead>
              <tr>
                <th>PRODUCT</th>
                <th>CATEGORY</th>
                <th>PRICE</th>
                <th>STOCK</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {filteredProducts.map((product) => (
                <tr key={product.id}>
                  <td>
                    <div className="products-item">
                      <img
                        src={
                          product.image ||
                          "https://placehold.co/100x100?text=RB"
                        }
                        alt={product.name}
                      />
                      <strong>{product.name}</strong>
                    </div>
                  </td>

                  <td>{product.category}</td>

                  <td className="products-price">
                    PKR {product.price.toLocaleString("en-PK")}
                  </td>

                  <td>
                    <span
                      className={
                        product.stock === 0 ? "stock-empty" : ""
                      }
                    >
                      {product.stock}
                    </span>
                  </td>

                  <td>
                    <span
                      className={`product-status ${
                        product.active ? "active" : "inactive"
                      }`}
                    >
                      {product.active ? "Active" : "Inactive"}
                    </span>
                  </td>

                  <td>
                    <div className="products-actions">
                      <button
                        type="button"
                        onClick={() => openEditForm(product)}
                        aria-label={`Edit ${product.name}`}
                        title="Edit product"
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleStatus(product)}
                        disabled={changingStatusId === product.id}
                        aria-label="Change product status"
                        title="Change status"
                      >
                        {product.active ? (
                          <EyeOff size={16} />
                        ) : (
                          <Eye size={16} />
                        )}
                      </button>

                      <button
                        type="button"
                        className="delete"
                        onClick={() => deleteProduct(product.id)}
                        disabled={deletingId === product.id}
                        aria-label={`Delete ${product.name}`}
                        title="Delete product"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan={6} className="products-empty">
                    {products.length === 0
                      ? "No products in your database yet. Add your first product."
                      : "No products found."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ADD / EDIT PRODUCT MODAL */}

      {showForm && (
        <div className="product-modal-overlay">
          <section className="product-modal">
            <div className="product-modal-heading">
              <div>
                <p>ROYAL BAZAR / INVENTORY</p>
                <h2>
                  {editingId !== null ? "Edit Product" : "Add New Product"}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
                aria-label="Close form"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>
                Product Name *

                <input
                  required
                  value={form.name}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      name: event.target.value,
                    })
                  }
                  placeholder="Enter product name"
                />
              </label>

              <label>
                Category *

                <select
                  value={form.category}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      category: event.target.value,
                    })
                  }
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>

              <div className="product-form-row">
                <label>
                  Price (PKR) *

                  <input
                    type="number"
                    min="1"
                    required
                    value={form.price}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        price: event.target.value,
                      })
                    }
                    placeholder="3499"
                  />
                </label>

                <label>
                  Stock Quantity *

                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={form.stock}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        stock: event.target.value,
                      })
                    }
                    placeholder="20"
                  />
                </label>
              </div>

              {/* IMAGE UPLOAD */}

              <label className="product-image-label">
                Product Image

                <div className="product-image-upload">
                  {preview ? (
                    <img src={preview} alt="Product preview" />
                  ) : (
                    <>
                      <ImagePlus size={28} />
                      <strong>Upload Product Image</strong>
                      <span>PNG, JPG or WEBP (max 3 MB)</span>
                    </>
                  )}

                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleImageUpload}
                  />
                </div>

                {selectedFile && (
                  <span
                    style={{
                      display: "block",
                      marginTop: "8px",
                      fontSize: "12px",
                      color: "#766044",
                    }}
                  >
                    Selected: {selectedFile.name}
                  </span>
                )}

                {editingId !== null && !selectedFile && form.image && (
                  <span
                    style={{
                      display: "block",
                      marginTop: "8px",
                      fontSize: "12px",
                      color: "#766044",
                    }}
                  >
                    Existing image will be kept unless you select a new one.
                  </span>
                )}
              </label>

              {error && (
                <p
                  role="alert"
                  style={{
                    color: "#a33b2e",
                    fontSize: "13px",
                  }}
                >
                  {error}
                </p>
              )}

              {/* FORM BUTTONS */}

              <div className="product-modal-actions">
                <button
                  type="button"
                  className="product-cancel-btn"
                  onClick={() => {
                    setShowForm(false);
                    resetForm();
                  }}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="products-save-btn"
                  disabled={saving}
                >
                  {saving
                    ? "Uploading & Saving..."
                    : editingId !== null
                      ? "Update Product"
                      : "Save Product"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
