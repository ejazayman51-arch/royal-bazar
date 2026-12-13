
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  Eye,
  X,
  Package,
  Clock,
  Truck,
  CheckCircle,
  ShoppingBag,
  ChevronDown,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

import { createClient } from "../../../lib/supabase/client";

import "../admin.css";
import "./orders.css";

type OrderStatus =
  | "Pending"
  | "Confirmed"
  | "Processing"
  | "Shipped"
  | "Delivered"
  | "Cancelled";

type OrderItem = {
  name: string;
  quantity: number;
  price: number;
  size: string | null;
};

type Order = {
  id: string;
  databaseId: number;
  customer: string;
  email: string;
  phone: string;
  address: string;
  date: string;
  items: OrderItem[];
  total: number;
  subtotal: number;
  delivery: number;
  payment: string;
  paymentStatus: string;
  status: OrderStatus;
  notes: string;
};

type DatabaseOrder = {
  id: number;
  order_number: string | null;
  customer_name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postal_code: string | null;
  notes: string | null;
  subtotal: number;
  delivery_charge: number;
  total: number;
  payment_method: string;
  payment_status: string;
  order_status: string;
  created_at: string;
  order_items: {
    id: number;
    product_name: string;
    product_image: string | null;
    unit_price: number;
    quantity: number;
    line_total: number;
    size: string | null;
  }[];
};

const statusOptions: OrderStatus[] = [
  "Pending",
  "Confirmed",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];

function formatPrice(price: number) {
  return `PKR ${price.toLocaleString("en-PK")}`;
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-PK", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

function normalizeStatus(status: string): OrderStatus {
  const normalized = status.toLowerCase();

  const match = statusOptions.find(
    (option) => option.toLowerCase() === normalized
  );

  return match || "Pending";
}

export default function AdminOrdersPage() {
  const supabase = useMemo(() => createClient(), []);

  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [updatedStatus, setUpdatedStatus] =
    useState<OrderStatus>("Pending");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  /* LOAD REAL ORDERS */

  async function loadOrders() {
    setLoading(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Please login to your admin account.");
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (profileError || profile?.role !== "admin") {
        throw new Error("You do not have permission to access orders.");
      }

      const { data, error } = await supabase
        .from("orders")
        .select(`
          id,
          order_number,
          customer_name,
          email,
          phone,
          address,
          city,
          postal_code,
          notes,
          subtotal,
          delivery_charge,
          total,
          payment_method,
          payment_status,
          order_status,
          created_at,
          order_items (
            id,
            product_name,
            product_image,
            unit_price,
            quantity,
            line_total,
            size
          )
        `)
        .order("created_at", { ascending: false });

      if (error) {
        throw new Error(error.message);
      }

      const mappedOrders: Order[] = (
        (data || []) as unknown as DatabaseOrder[]
      ).map((order) => ({
        id: order.order_number || `RB-${order.id}`,
        databaseId: order.id,
        customer: order.customer_name,
        email: order.email,
        phone: order.phone,
        address: [
          order.address,
          order.city,
          order.postal_code,
        ]
          .filter(Boolean)
          .join(", "),
        date: formatDate(order.created_at),
        items: (order.order_items || []).map((item) => ({
          name: item.product_name,
          quantity: item.quantity,
          price: Number(item.unit_price),
          size: item.size || null,
        })),
        subtotal: Number(order.subtotal),
        delivery: Number(order.delivery_charge),
        total: Number(order.total),
        payment:
          order.payment_method === "COD"
            ? "Cash on Delivery"
            : order.payment_method,
        paymentStatus: order.payment_status,
        status: normalizeStatus(order.order_status),
        notes: order.notes || "",
      }));

      setOrders(mappedOrders);

      if (selectedOrder) {
        const refreshedSelectedOrder = mappedOrders.find(
          (order) => order.databaseId === selectedOrder.databaseId
        );

        if (refreshedSelectedOrder) {
          setSelectedOrder(refreshedSelectedOrder);
          setUpdatedStatus(refreshedSelectedOrder.status);
        } else {
          setSelectedOrder(null);
        }
      }
    } catch (error) {
      console.error("Unable to load orders:", error);

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to load orders."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
    // Initial load only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* SEARCH AND FILTER */

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        order.id.toLowerCase().includes(searchText) ||
        order.customer.toLowerCase().includes(searchText) ||
        order.email.toLowerCase().includes(searchText) ||
        order.phone.toLowerCase().includes(searchText);

      const matchesStatus =
        statusFilter === "All" || order.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [orders, search, statusFilter]);

  /* ORDER STATISTICS */

  const totalOrders = orders.length;

  const pendingOrders = orders.filter(
    (order) => order.status === "Pending"
  ).length;

  const shippedOrders = orders.filter(
    (order) => order.status === "Shipped"
  ).length;

  const deliveredOrders = orders.filter(
    (order) => order.status === "Delivered"
  ).length;

  /* OPEN ORDER DETAILS */

  function openOrder(order: Order) {
    setSelectedOrder(order);
    setUpdatedStatus(order.status);
    setErrorMessage("");
    setSuccessMessage("");
  }

  /* SAVE ORDER STATUS USING SECURE DATABASE RPC */

  async function saveOrderStatus() {
    if (!selectedOrder || saving) return;

    if (updatedStatus === selectedOrder.status) {
      return;
    }

    setSaving(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Please login again.");
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (profileError || profile?.role !== "admin") {
        throw new Error("You do not have permission to update orders.");
      }

      /*
        Secure RPC checks:
        - Admin authorization
        - Existing order status
        - Allowed status transition
        - Inventory restoration state
        - Safepay payment restrictions
      */

      const { data, error } = await supabase.rpc(
        "admin_update_order_status",
        {
          p_order_id: selectedOrder.databaseId,
          p_new_status: updatedStatus,
          p_expected_status: selectedOrder.status,
        }
      );

      if (error) {
        throw new Error(error.message);
      }

      /*
        The RPC returns JSON. Handle an explicit unsuccessful
        response as an error instead of showing false success.
      */

      if (
        data &&
        typeof data === "object" &&
        "success" in data &&
        data.success === false
      ) {
        const message =
          "message" in data && typeof data.message === "string"
            ? data.message
            : "The database rejected this status update.";

        throw new Error(message);
      }

      const savedStatus = updatedStatus;
      const orderId = selectedOrder.databaseId;

      setOrders((previous) =>
        previous.map((order) =>
          order.databaseId === orderId
            ? { ...order, status: savedStatus }
            : order
        )
      );

      setSelectedOrder((previous) =>
        previous && previous.databaseId === orderId
          ? { ...previous, status: savedStatus }
          : previous
      );

      setUpdatedStatus(savedStatus);

      setSuccessMessage("Order status updated successfully.");
    } catch (error) {
      console.error("Unable to update order:", error);

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to update order status."
      );
    } finally {
      setSaving(false);
    }
  }

  /* CUSTOMER INITIALS */

  function getInitials(name: string) {
    return name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }

  return (
    <main className="admin-orders-page">
      <header className="orders-page-header">
        <div>
          <Link href="/admin" className="orders-back-link">
            <ArrowLeft size={16} />
            Back to Dashboard
          </Link>

          <p className="orders-eyebrow">STORE MANAGEMENT</p>
          <h1>Order Management</h1>
          <p>View, manage and track your Royal Bazar orders.</p>
        </div>
      </header>

      {/* SUMMARY CARDS */}

      <section className="orders-summary">
        <div>
          <ShoppingBag size={20} />
          <span>Total Orders</span>
          <strong>{totalOrders}</strong>
        </div>

        <div>
          <Clock size={20} />
          <span>Pending Orders</span>
          <strong>{pendingOrders}</strong>
        </div>

        <div>
          <Truck size={20} />
          <span>Shipped Orders</span>
          <strong>{shippedOrders}</strong>
        </div>

        <div>
          <CheckCircle size={20} />
          <span>Delivered Orders</span>
          <strong>{deliveredOrders}</strong>
        </div>
      </section>

      {/* ORDERS TABLE */}

      <section className="orders-management-panel">
        <div className="orders-toolbar">
          <div>
            <h2>All Orders</h2>
            <p>Manage customer orders and delivery status.</p>
          </div>

          <div className="orders-filters">
            <div className="orders-search">
              <Search size={17} />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search order or customer..."
              />
            </div>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter orders by status"
            >
              <option value="All">All Statuses</option>

              {statusOptions.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="orders-view-btn"
              onClick={loadOrders}
              disabled={loading}
              title="Refresh orders"
              aria-label="Refresh orders"
            >
              <RefreshCw size={16} />
            </button>
          </div>
        </div>

        {errorMessage && !selectedOrder && (
          <div className="orders-empty">
            {errorMessage}
          </div>
        )}

        {successMessage && !selectedOrder && (
          <div className="orders-empty">
            {successMessage}
          </div>
        )}

        <div className="orders-table-wrap">
          <table className="orders-table">
            <thead>
              <tr>
                <th>ORDER</th>
                <th>CUSTOMER</th>
                <th>DATE</th>
                <th>ITEMS</th>
                <th>TOTAL</th>
                <th>PAYMENT</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="orders-empty">
                    <LoaderCircle size={20} />
                    Loading orders...
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="orders-empty">
                    No orders found.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order.databaseId}>
                    <td className="orders-id">{order.id}</td>

                    <td>
                      <div className="orders-customer">
                        <div className="orders-avatar">
                          {getInitials(order.customer)}
                        </div>

                        <div>
                          <strong>{order.customer}</strong>
                          <span>{order.email}</span>
                        </div>
                      </div>
                    </td>

                    <td>{order.date}</td>

                    <td>
                      {order.items.reduce(
                        (sum, item) => sum + item.quantity,
                        0
                      )}
                    </td>

                    <td className="orders-total">
                      {formatPrice(order.total)}
                    </td>

                    <td>{order.payment}</td>

                    <td>
                      <span
                        className={`order-status ${order.status
                          .toLowerCase()
                          .replace(" ", "-")}`}
                      >
                        {order.status}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="orders-view-btn"
                        onClick={() => openOrder(order)}
                        aria-label={`View ${order.id}`}
                        title="View order"
                      >
                        <Eye size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ORDER DETAILS MODAL */}

      {selectedOrder && (
        <div
          className="order-modal-overlay"
          onClick={() => {
            if (!saving) {
              setSelectedOrder(null);
            }
          }}
        >
          <section
            className="order-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="order-modal-heading">
              <div>
                <p>ROYAL BAZAR / ORDER DETAILS</p>
                <h2>{selectedOrder.id}</h2>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!saving) {
                    setSelectedOrder(null);
                  }
                }}
                disabled={saving}
                aria-label="Close order details"
              >
                <X size={21} />
              </button>
            </div>

            <div className="order-detail-customer">
              <div className="orders-avatar">
                {getInitials(selectedOrder.customer)}
              </div>

              <div>
                <strong>{selectedOrder.customer}</strong>
                <span>{selectedOrder.email}</span>
              </div>
            </div>

            <div className="order-detail-grid">
              <div>
                <span>Phone Number</span>
                <strong>{selectedOrder.phone}</strong>
              </div>

              <div>
                <span>Order Date</span>
                <strong>{selectedOrder.date}</strong>
              </div>

              <div className="full">
                <span>Delivery Address</span>
                <strong>{selectedOrder.address}</strong>
              </div>

              <div>
                <span>Payment Method</span>
                <strong>{selectedOrder.payment}</strong>
              </div>

              <div>
                <span>Payment Status</span>
                <strong>{selectedOrder.paymentStatus}</strong>
              </div>

              {selectedOrder.notes && (
                <div className="full">
                  <span>Customer Notes</span>
                  <strong>{selectedOrder.notes}</strong>
                </div>
              )}
            </div>

            <div className="order-items-section">
              <h3>
                <Package size={17} />
                Ordered Products
              </h3>

              {selectedOrder.items.map((item, index) => (
                <div className="order-item-row" key={index}>
                  <div>
                    <strong>{item.name}</strong>

                    <span>Quantity: {item.quantity}</span>

                    {item.size && (
                      <span>
                        Selected Size: <strong>{item.size}</strong>
                      </span>
                    )}
                  </div>

                  <strong>
                    {formatPrice(item.price * item.quantity)}
                  </strong>
                </div>
              ))}
            </div>

            <div className="order-detail-total">
              <div>
                <span>Subtotal</span>
                <strong>{formatPrice(selectedOrder.subtotal)}</strong>
              </div>

              <div>
                <span>Delivery</span>
                <strong>{formatPrice(selectedOrder.delivery)}</strong>
              </div>

              <div>
                <span>Total Amount</span>
                <strong>{formatPrice(selectedOrder.total)}</strong>
              </div>
            </div>

            <div className="order-status-control">
              <label htmlFor="order-status">
                Update Order Status
              </label>

              <div>
                <select
                  id="order-status"
                  value={updatedStatus}
                  disabled={saving}
                  onChange={(event) => {
                    setUpdatedStatus(
                      event.target.value as OrderStatus
                    );
                    setErrorMessage("");
                    setSuccessMessage("");
                  }}
                >
                  {statusOptions.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>

                <ChevronDown size={15} />
              </div>
            </div>

            {errorMessage && (
              <p className="orders-empty">{errorMessage}</p>
            )}

            {successMessage && (
              <p className="orders-empty">{successMessage}</p>
            )}

            <div className="order-modal-actions">
              <button
                type="button"
                className="order-cancel-btn"
                onClick={() => setSelectedOrder(null)}
                disabled={saving}
              >
                Close
              </button>

              <button
                type="button"
                className="order-save-btn"
                onClick={saveOrderStatus}
                disabled={
                  saving ||
                  updatedStatus === selectedOrder.status
                }
              >
                {saving ? (
                  <>
                    <LoaderCircle size={16} className="animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Changes"
                )}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
