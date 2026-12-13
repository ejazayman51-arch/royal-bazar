
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import "./admin.css";

import {
  Bot,
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  ChartNoAxesCombined,
  Settings,
  Menu,
  ArrowUpRight,
  Clock,
  Truck,
  CheckCircle,
  CircleDollarSign,
  LogOut,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

import { createClient } from "../../lib/supabase/client";

type OrderStatus =
  | "Pending"
  | "Confirmed"
  | "Processing"
  | "Shipped"
  | "Delivered"
  | "Cancelled";

type DatabaseOrder = {
  id: number;
  order_number: string | null;
  customer_name: string;
  total: number | string | null;
  order_status: string | null;
  created_at: string;
  order_items: {
    product_name: string;
  }[];
};

type SalesBar = {
  label: string;
  amount: number;
};

const menuItems = [
  { label: "Dashboard", icon: LayoutDashboard, href: "/admin" },
  { label: "Products", icon: Package, href: "/admin/products" },
  { label: "Orders", icon: ShoppingCart, href: "/admin/orders" },
  { label: "Customers", icon: Users, href: "/admin/customers" },
  {
    label: "Chatbot",
    icon: Bot,
    href: "/admin/chatbot",
  },
  {
    label: "Analytics",
    icon: ChartNoAxesCombined,
    href: "/admin/analytics",
  },
  { label: "Settings", icon: Settings, href: "/admin/settings" },
];

function formatPrice(amount: number) {
  return `PKR ${Math.round(amount).toLocaleString("en-PK")}`;
}

function normalizeStatus(
  status: string | null | undefined
): OrderStatus {
  const value = (status || "Pending").trim().toLowerCase();

  const statuses: OrderStatus[] = [
    "Pending",
    "Confirmed",
    "Processing",
    "Shipped",
    "Delivered",
    "Cancelled",
  ];

  return (
    statuses.find((item) => item.toLowerCase() === value) || "Pending"
  );
}

function isCancelled(order: DatabaseOrder) {
  return normalizeStatus(order.order_status) === "Cancelled";
}

function getLocalDayStart(date: Date) {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  );
}

function formatChartLabel(date: Date, days: number) {
  if (days === 7) {
    return date.toLocaleDateString("en-PK", {
      weekday: "short",
    });
  }

  return date.toLocaleDateString("en-PK", {
    day: "numeric",
    month: "short",
  });
}

export default function AdminDashboard() {
  const supabase = useMemo(() => createClient(), []);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [currentDate, setCurrentDate] = useState("");
  const [chartToday, setChartToday] = useState<Date | null>(null);

  const [adminName, setAdminName] = useState("Admin");
  const [adminInitial, setAdminInitial] = useState("A");

  const [totalRevenue, setTotalRevenue] = useState(0);
  const [totalOrders, setTotalOrders] = useState(0);
  const [totalCustomers, setTotalCustomers] = useState(0);
  const [totalProducts, setTotalProducts] = useState(0);

  const [pendingOrders, setPendingOrders] = useState(0);
  const [processingOrders, setProcessingOrders] = useState(0);
  const [shippedOrders, setShippedOrders] = useState(0);
  const [deliveredOrders, setDeliveredOrders] = useState(0);

  const [recentOrders, setRecentOrders] = useState<DatabaseOrder[]>([]);
  const [allOrders, setAllOrders] = useState<DatabaseOrder[]>([]);

  const [salesPeriod, setSalesPeriod] = useState("7");
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  // Set current date after the component mounts
  useEffect(() => {
    const now = new Date();

    const date = new Intl.DateTimeFormat("en-PK", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(now);

    setCurrentDate(date);
    setChartToday(getLocalDayStart(now));
  }, []);

  // Load real dashboard information
  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Please login to your admin account.");
      }

      // Verify admin role
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role, full_name")
        .eq("id", user.id)
        .single();

      if (profileError || profile?.role !== "admin") {
        throw new Error(
          "You do not have permission to access this dashboard."
        );
      }

      const displayName =
        profile.full_name?.trim() ||
        user.email?.split("@")[0] ||
        "Admin";

      setAdminName(displayName);
      setAdminInitial(displayName.charAt(0).toUpperCase());

      // Load products, customers and orders
      const [
        productsResult,
        customersResult,
        ordersResult,
      ] = await Promise.all([
        supabase
          .from("products")
          .select("id", { count: "exact", head: true }),

        // Count all profiles except the logged-in admin
        supabase
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .neq("id", user.id),

        supabase
          .from("orders")
          .select(`
            id,
            order_number,
            customer_name,
            total,
            order_status,
            created_at,
            order_items (
              product_name
            )
          `)
          .order("created_at", { ascending: false }),
      ]);

      if (productsResult.error) {
        throw new Error(
          `Products: ${productsResult.error.message}`
        );
      }

      if (customersResult.error) {
        throw new Error(
          `Customers: ${customersResult.error.message}`
        );
      }

      if (ordersResult.error) {
        throw new Error(
          `Orders: ${ordersResult.error.message}`
        );
      }

      const productsCount = productsResult.count ?? 0;
      const customersCount = customersResult.count ?? 0;

      const databaseOrders = (
        ordersResult.data || []
      ) as unknown as DatabaseOrder[];

      setTotalProducts(productsCount);
      setTotalCustomers(customersCount);
      setTotalOrders(databaseOrders.length);

      setAllOrders(databaseOrders);
      setRecentOrders(databaseOrders.slice(0, 5));

      // Order status statistics
      setPendingOrders(
        databaseOrders.filter(
          (order) =>
            normalizeStatus(order.order_status) === "Pending"
        ).length
      );

      setProcessingOrders(
        databaseOrders.filter(
          (order) =>
            normalizeStatus(order.order_status) === "Processing"
        ).length
      );

      setShippedOrders(
        databaseOrders.filter(
          (order) =>
            normalizeStatus(order.order_status) === "Shipped"
        ).length
      );

      setDeliveredOrders(
        databaseOrders.filter(
          (order) =>
            normalizeStatus(order.order_status) === "Delivered"
        ).length
      );

      // Revenue includes all non-cancelled orders
      const validOrders = databaseOrders.filter(
        (order) => !isCancelled(order)
      );

      const revenue = validOrders.reduce(
        (sum, order) => sum + Number(order.total || 0),
        0
      );

      setTotalRevenue(revenue);
    } catch (error) {
      console.error("Dashboard loading error:", error);

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to load dashboard data."
      );
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Calculate sales using the date set after mounting
  const salesData = useMemo(() => {
    const days = Number(salesPeriod);

    if (!chartToday) {
      return {
        buckets: Array.from(
          { length: 7 },
          () => ({ label: "", amount: 0 })
        ),
        periodTotal: 0,
        chartMaximum: 1000,
      };
    }

    const today = chartToday;

    const startDate = new Date(today);
    startDate.setDate(startDate.getDate() - (days - 1));

    const buckets: SalesBar[] = Array.from(
      { length: 7 },
      (_, index) => {
        const bucketDate = new Date(startDate);

        const bucketOffset = Math.floor((index * days) / 7);
        bucketDate.setDate(bucketDate.getDate() + bucketOffset);

        return {
          label: formatChartLabel(bucketDate, days),
          amount: 0,
        };
      }
    );

    let periodTotal = 0;

    allOrders.forEach((order) => {
      if (isCancelled(order)) {
        return;
      }

      const orderDate = getLocalDayStart(
        new Date(order.created_at)
      );

      if (orderDate < startDate || orderDate > today) {
        return;
      }

      const difference = Math.floor(
        (orderDate.getTime() - startDate.getTime()) /
          (1000 * 60 * 60 * 24)
      );

      const bucketIndex = Math.min(
        6,
        Math.floor((difference * 7) / days)
      );

      const amount = Number(order.total || 0);

      buckets[bucketIndex].amount += amount;
      periodTotal += amount;
    });

    const maxAmount = Math.max(
      ...buckets.map((bucket) => bucket.amount),
      1000
    );

    const chartMaximum = Math.ceil(maxAmount / 1000) * 1000;

    return {
      buckets,
      periodTotal,
      chartMaximum,
    };
  }, [allOrders, salesPeriod, chartToday]);

  const stats = [
    {
      title: "Total Revenue",
      value: formatPrice(totalRevenue),
      icon: CircleDollarSign,
    },
    {
      title: "Total Orders",
      value: totalOrders.toLocaleString("en-PK"),
      icon: ShoppingCart,
    },
    {
      title: "Total Customers",
      value: totalCustomers.toLocaleString("en-PK"),
      icon: Users,
    },
    {
      title: "Total Products",
      value: totalProducts.toLocaleString("en-PK"),
      icon: Package,
    },
  ];

  return (
    <main className="admin-layout">
      {sidebarOpen && (
        <button
          className="admin-overlay"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close menu"
        />
      )}

      <aside className={`admin-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="admin-brand">
          <div className="admin-logo">RB</div>
          <div className="admin-brand-name">ROYAL BAZAR</div>
          <span>ADMIN PANEL</span>
        </div>

        <div className="admin-menu-label">MAIN MENU</div>

        <nav className="admin-nav">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <Link
                href={item.href}
                key={item.label}
                className={`admin-nav-link ${
                  item.label === "Dashboard" ? "active" : ""
                }`}
                onClick={() => setSidebarOpen(false)}
              >
                <Icon size={19} />
                <span>{item.label}</span>

                {item.label === "Dashboard" && (
                  <span className="admin-active-dot" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="admin-support-card">
            <div className="admin-support-icon">
              <Settings size={19} />
            </div>
            <strong>Need help?</strong>
            <p>Manage your store with ease.</p>
          </div>

          <Link href="/" className="admin-back-store">
            <LogOut size={18} />
            <span>Back to Store</span>
          </Link>
        </div>
      </aside>

      <section className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              className="admin-menu-toggle"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={22} />
            </button>

            <div>
              <p className="admin-breadcrumb">ROYAL BAZAR / ADMIN</p>
              <h1>Dashboard</h1>
            </div>
          </div>

          <div className="admin-topbar-right">
            <button
              type="button"
              className="admin-menu-toggle"
              onClick={loadDashboard}
              disabled={loading}
              aria-label="Refresh dashboard"
              title="Refresh dashboard"
            >
              <RefreshCw size={18} />
            </button>

            <div className="admin-profile">
              <div className="admin-avatar">{adminInitial}</div>
              <div className="admin-profile-info">
                <strong>{adminName}</strong>
                <span>Store Owner</span>
              </div>
            </div>
          </div>
        </header>

        <div className="admin-content">
          <div className="admin-welcome">
            <div>
              <p className="admin-eyebrow">STORE OVERVIEW</p>
              <h2>Welcome back, {adminName}!</h2>
              <p>Here is what is happening with your store today.</p>
            </div>

            <div className="admin-date">
              <Clock size={16} />
              <span>{currentDate || "Loading date..."}</span>
            </div>
          </div>

          {errorMessage && (
            <div className="admin-panel" style={{ marginBottom: 20 }}>
              <p style={{ color: "#ad6259", fontSize: 13 }}>
                {errorMessage}
              </p>
            </div>
          )}

          {/* REAL DATABASE STATISTICS */}

          <div className="admin-stats-grid">
            {stats.map((stat) => {
              const Icon = stat.icon;

              return (
                <article className="admin-stat-card" key={stat.title}>
                  <div className="admin-stat-top">
                    <span>{stat.title}</span>

                    <div className="admin-stat-icon">
                      <Icon size={20} />
                    </div>
                  </div>

                  <h3>
                    {loading ? (
                      <LoaderCircle
                        size={22}
                        className="admin-loading-icon"
                      />
                    ) : (
                      stat.value
                    )}
                  </h3>

                  <div className="admin-stat-change">
                    <span>Live database data</span>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="admin-dashboard-grid">
            {/* SALES OVERVIEW */}

            <section className="admin-panel admin-sales-panel">
              <div className="admin-panel-heading">
                <div>
                  <h3>Sales Overview</h3>
                  <p>Non-cancelled orders revenue</p>
                </div>

                <select
                  aria-label="Sales period"
                  value={salesPeriod}
                  onChange={(event) =>
                    setSalesPeriod(event.target.value)
                  }
                >
                  <option value="7">Last 7 days</option>
                  <option value="30">Last 30 days</option>
                  <option value="90">Last 90 days</option>
                </select>
              </div>

              <div className="admin-sales-summary">
                <strong>
                  {loading
                    ? "Loading..."
                    : formatPrice(salesData.periodTotal)}
                </strong>
                <span>Actual sales</span>
              </div>

              <div className="admin-chart">
                <div className="admin-chart-y">
                  <span>
                    {(salesData.chartMaximum / 1000).toFixed(0)}k
                  </span>
                  <span>
                    {((salesData.chartMaximum * 0.75) / 1000).toFixed(0)}k
                  </span>
                  <span>
                    {((salesData.chartMaximum * 0.5) / 1000).toFixed(0)}k
                  </span>
                  <span>0</span>
                </div>

                <div className="admin-chart-area">
                  <div className="admin-chart-lines">
                    <span />
                    <span />
                    <span />
                    <span />
                  </div>

                  <div className="admin-bars">
                    {salesData.buckets.map((bar, index) => {
                      const height =
                        bar.amount > 0
                          ? Math.max(
                              5,
                              (bar.amount / salesData.chartMaximum) * 100
                            )
                          : 0;

                      return (
                        <div
                          className="admin-bar-column"
                          key={index}
                        >
                          <div
                            className="admin-bar"
                            style={{ height: `${height}%` }}
                            title={formatPrice(bar.amount)}
                          />
                          <span>{bar.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            {/* REAL ORDER STATUS */}

            <section className="admin-panel admin-quick-panel">
              <div className="admin-panel-heading">
                <div>
                  <h3>Order Status</h3>
                  <p>Current order progress</p>
                </div>
              </div>

              <div className="admin-order-progress">
                <div className="admin-progress-icon pending">
                  <Clock size={19} />
                </div>
                <div>
                  <strong>Pending</strong>
                  <span>
                    {loading ? "Loading..." : `${pendingOrders} orders`}
                  </span>
                </div>
              </div>

              <div className="admin-order-progress">
                <div className="admin-progress-icon processing">
                  <Package size={19} />
                </div>
                <div>
                  <strong>Processing</strong>
                  <span>
                    {loading ? "Loading..." : `${processingOrders} orders`}
                  </span>
                </div>
              </div>

              <div className="admin-order-progress">
                <div className="admin-progress-icon shipped">
                  <Truck size={19} />
                </div>
                <div>
                  <strong>Shipped</strong>
                  <span>
                    {loading ? "Loading..." : `${shippedOrders} orders`}
                  </span>
                </div>
              </div>

              <div className="admin-order-progress">
                <div className="admin-progress-icon delivered">
                  <CheckCircle size={19} />
                </div>
                <div>
                  <strong>Delivered</strong>
                  <span>
                    {loading ? "Loading..." : `${deliveredOrders} orders`}
                  </span>
                </div>
              </div>
            </section>
          </div>

          {/* RECENT REAL ORDERS */}

          <section className="admin-panel admin-recent-orders">
            <div className="admin-panel-heading">
              <div>
                <h3>Recent Orders</h3>
                <p>Latest customer purchases</p>
              </div>

              <Link href="/admin/orders" className="admin-view-all">
                View All <ArrowUpRight size={16} />
              </Link>
            </div>

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>ORDER ID</th>
                    <th>CUSTOMER</th>
                    <th>PRODUCT</th>
                    <th>AMOUNT</th>
                    <th>STATUS</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td
                        colSpan={5}
                        style={{
                          textAlign: "center",
                          padding: 25,
                        }}
                      >
                        Loading recent orders...
                      </td>
                    </tr>
                  ) : recentOrders.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        style={{
                          textAlign: "center",
                          padding: 25,
                        }}
                      >
                        No orders have been placed yet.
                      </td>
                    </tr>
                  ) : (
                    recentOrders.map((order) => {
                      const status = normalizeStatus(
                        order.order_status
                      );

                      const productNames = (
                        order.order_items || []
                      )
                        .map((item) => item.product_name)
                        .join(", ");

                      return (
                        <tr key={order.id}>
                          <td className="admin-order-id">
                            {order.order_number || `RB-${order.id}`}
                          </td>

                          <td>{order.customer_name}</td>

                          <td>
                            {productNames ||
                              "Product details unavailable"}
                          </td>

                          <td className="admin-amount">
                            {formatPrice(Number(order.total || 0))}
                          </td>

                          <td>
                            <span
                              className={`admin-status ${status.toLowerCase()}`}
                            >
                              {status}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <footer className="admin-footer">
            © 2026 Royal Bazar. All rights reserved.
            <span>Premium Shopping Experience</span>
          </footer>
        </div>
      </section>
    </main>
  );
}
