
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Package,
  RefreshCw,
  ShoppingBag,
  CalendarDays,
  MapPin,
} from "lucide-react";

import { createClient } from "../../lib/supabase/client";
import "./orders.css";

type OrderItem = {
  id: number;
  product_name: string;
  product_image: string | null;
  unit_price: number;
  quantity: number;
  line_total: number;
  size: string | null;
};

type CustomerOrder = {
  id: number;
  order_number: string | null;
  customer_name: string;
  address: string;
  city: string;
  subtotal: number;
  delivery_charge: number;
  total: number;
  payment_method: string;
  payment_status: string;
  order_status: string;
  created_at: string;
  order_items: OrderItem[];
};

export default function MyOrdersPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data, error: ordersError } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (ordersError) throw ordersError;

      setOrders((data || []) as CustomerOrder[]);
    } catch (err) {
      console.error("My orders error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Orders load nahi ho sake. Dobara try karein."
      );
    } finally {
      setLoading(false);
    }
  }, [router, supabase]);

  // Initial load, automatic refresh, and refresh on returning to the tab
  useEffect(() => {
    loadOrders();

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        loadOrders();
      }
    }, 15000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        loadOrders();
      }
    };

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      window.clearInterval(interval);

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, [loadOrders]);

  const formatPrice = (amount: number) =>
    `Rs. ${Number(amount || 0).toLocaleString("en-PK")}`;

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-PK", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  const getStatusClass = (status: string) => {
    const value = status?.toLowerCase();

    switch (value) {
      case "confirmed":
        return "my-order-status confirmed";

      case "processing":
        return "my-order-status processing";

      case "shipped":
        return "my-order-status shipped";

      case "delivered":
        return "my-order-status delivered";

      case "cancelled":
        return "my-order-status cancelled";

      case "pending":
      default:
        return "my-order-status pending";
    }
  };

  return (
    <main className="my-orders-page">
      <div className="my-orders-container">
        <Link href="/account" className="my-orders-back">
          <ArrowLeft size={17} />
          Back to My Account
        </Link>

        <div className="my-orders-heading">
          <div>
            <span className="my-orders-eyebrow">YOUR ACCOUNT</span>
            <h1>My Orders</h1>
            <p>Track and review your Royal Bazar purchases.</p>
          </div>

          <button
            type="button"
            className="my-orders-refresh"
            onClick={loadOrders}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="my-orders-message">
            <div className="my-orders-spinner" />
            <p>Loading your orders...</p>
          </div>
        ) : error ? (
          <div className="my-orders-message my-orders-error">
            <p>{error}</p>
            <button onClick={loadOrders}>Try Again</button>
          </div>
        ) : orders.length === 0 ? (
          <div className="my-orders-empty">
            <div className="my-orders-empty-icon">
              <ShoppingBag size={32} />
            </div>

            <h2>No orders yet</h2>

            <p>
              You have not placed any orders with this account yet. Your
              purchases will appear here.
            </p>

            <Link href="/shop" className="my-orders-shop-button">
              Explore Shop
            </Link>
          </div>
        ) : (
          <div className="my-orders-list">
            {orders.map((order) => (
              <article className="my-order-card" key={order.id}>
                <div className="my-order-card-header">
                  <div>
                    <span className="my-order-label">ORDER NUMBER</span>
                    <h2>
                      {order.order_number || `RB-${order.id}`}
                    </h2>
                  </div>

                  <span className={getStatusClass(order.order_status)}>
                    {order.order_status || "Pending"}
                  </span>
                </div>

                <div className="my-order-meta">
                  <span>
                    <CalendarDays size={15} />
                    {formatDate(order.created_at)}
                  </span>

                  <span>
                    <Package size={15} />
                    {order.order_items?.length || 0} product(s)
                  </span>
                </div>

                <div className="my-order-products">
                  {(order.order_items || []).map((item) => (
                    <div className="my-order-product" key={item.id}>
                      {item.product_image ? (
                        <img
                          src={item.product_image}
                          alt={item.product_name}
                        />
                      ) : (
                        <div className="my-order-product-placeholder">
                          <Package size={22} />
                        </div>
                      )}

                      <div className="my-order-product-info">
                        <h3>{item.product_name}</h3>

                        <p>
                          Quantity: {item.quantity} ×{" "}
                          {formatPrice(Number(item.unit_price))}
                        </p>

                        {item.size && (
                          <p className="my-order-product-size">
                            Size: <strong>{item.size}</strong>
                          </p>
                        )}
                      </div>

                      <strong>
                        {formatPrice(Number(item.line_total))}
                      </strong>
                    </div>
                  ))}
                </div>

                <div className="my-order-delivery">
                  <MapPin size={16} />
                  <span>
                    {order.address}, {order.city}
                  </span>
                </div>

                <div className="my-order-footer">
                  <div className="my-order-payment">
                    <span>Payment</span>
                    <strong>
                      {order.payment_method || "COD"} ·{" "}
                      {order.payment_status || "Pending"}
                    </strong>
                  </div>

                  <div className="my-order-total">
                    <span>Order Total</span>
                    <strong>{formatPrice(Number(order.total))}</strong>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
