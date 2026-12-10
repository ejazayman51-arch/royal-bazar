
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  TrendingUp,
  ShoppingBag,
  Wallet,
  Users,
  ArrowUpRight,
  CalendarDays,
  Download,
  Package,
} from "lucide-react";

import { createClient } from "../../../lib/supabase/client";

import "../admin.css";
import "./analytics.css";

type Period = "7 Days" | "30 Days" | "12 Months";

type Row = Record<string, any>;

type SalesPoint = {
  month: string;
  revenue: number;
  orders: number;
};

type ProductSummary = {
  id: string;
  name: string;
  category: string;
  sold: number;
  revenue: number;
};

type RecentSale = {
  id: string;
  customer: string;
  date: string;
  amount: number;
  status: string;
};

function formatCurrency(amount: number) {
  return `PKR ${Math.round(amount).toLocaleString("en-PK")}`;
}

function getOrderStatus(order: Row) {
  return String(order.order_status ?? order.status ?? "Pending");
}

function isCancelled(order: Row) {
  return getOrderStatus(order).toLowerCase().includes("cancel");
}

function getOrderTotal(order: Row) {
  return Number(
    order.total ??
      order.total_amount ??
      order.grand_total ??
      order.amount ??
      0
  );
}

function getOrderDate(order: Row) {
  return order.created_at ?? order.order_date ?? order.date ?? null;
}

function getOrderNumber(order: Row, index: number) {
  return String(
    order.order_number ?? order.id ?? `Order ${index + 1}`
  );
}

function getCustomerName(order: Row) {
  return (
    order.customer_name ??
    order.full_name ??
    order.shipping_name ??
    order.name ??
    order.email ??
    "Customer"
  );
}

function getDateLabel(date: Date) {
  return date.toLocaleDateString("en-PK", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getCategoryName(value: unknown) {
  return typeof value === "string" && value.trim()
    ? value
    : "Other";
}

function getItemRevenue(item: Row) {
  const lineTotal = Number(item.line_total);

  if (Number.isFinite(lineTotal) && item.line_total !== null && item.line_total !== undefined) {
    return lineTotal;
  }

  return (
    Number(item.unit_price ?? 0) *
    Number(item.quantity ?? 0)
  );
}

export default function AdminAnalyticsPage() {
  const [period, setPeriod] = useState<Period>("12 Months");

  const [orders, setOrders] = useState<Row[]>([]);
  const [orderItems, setOrderItems] = useState<Row[]>([]);
  const [productCategories, setProductCategories] = useState<
    Record<string, string>
  >({});
  const [totalCustomers, setTotalCustomers] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [currentDate, setCurrentDate] = useState<Date | null>(null);

  useEffect(() => {
    setCurrentDate(new Date());
  }, []);

  // Load actual database data
  useEffect(() => {
    let active = true;

    async function loadAnalytics() {
      setLoading(true);
      setError("");

      try {
        const supabase = createClient();

        const [
          ordersResult,
          itemsResult,
          productsResult,
          customersResult,
        ] = await Promise.all([
          supabase
            .from("orders")
            .select("*")
            .order("created_at", { ascending: false }),

          supabase
            .from("order_items")
            .select("*"),

          supabase
            .from("products")
            .select("id, category"),

          supabase
            .from("profiles")
            .select("id", { count: "exact", head: true }),
        ]);

        if (ordersResult.error) throw ordersResult.error;
        if (itemsResult.error) throw itemsResult.error;
        if (productsResult.error) throw productsResult.error;
        if (customersResult.error) throw customersResult.error;

        if (!active) return;

        const categoryMap: Record<string, string> = {};

        (productsResult.data ?? []).forEach((product: Row) => {
          categoryMap[String(product.id)] = getCategoryName(
            product.category
          );
        });

        setOrders(ordersResult.data ?? []);
        setOrderItems(itemsResult.data ?? []);
        setProductCategories(categoryMap);
        setTotalCustomers(customersResult.count ?? 0);
      } catch (err: any) {
        console.error("Analytics loading error:", err);

        if (active) {
          setError(
            err?.message ||
              "Analytics data could not be loaded. Please refresh the page."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadAnalytics();

    return () => {
      active = false;
    };
  }, []);

  // Exclude cancelled orders
  const validOrders = useMemo(
    () => orders.filter((order) => !isCancelled(order)),
    [orders]
  );

  // Only include order items connected to a real order
  // and a product that exists in the products table.
  const validOrderItems = useMemo(() => {
    const validOrderIds = new Set(
      validOrders.map((order) => String(order.id))
    );

    const validProductIds = new Set(
      Object.keys(productCategories)
    );

    return orderItems.filter((item) => {
      const orderId = String(item.order_id ?? "");
      const productId = String(item.product_id ?? "");

      return (
        orderId !== "" &&
        productId !== "" &&
        validOrderIds.has(orderId) &&
        validProductIds.has(productId)
      );
    });
  }, [orderItems, validOrders, productCategories]);

  const totalRevenue = useMemo(
    () =>
      validOrders.reduce(
        (sum, order) => sum + getOrderTotal(order),
        0
      ),
    [validOrders]
  );

  const totalOrders = orders.length;

  const averageOrder = validOrders.length
    ? Math.round(totalRevenue / validOrders.length)
    : 0;

  const completedOrders = orders.filter((order) => {
    const status = getOrderStatus(order).toLowerCase();

    return (
      status.includes("delivered") ||
      status.includes("completed")
    );
  }).length;

  const productsSold = useMemo(() => {
    return validOrderItems.reduce(
      (sum, item) => sum + Number(item.quantity ?? 0),
      0
    );
  }, [validOrderItems]);

  const returningCustomers = useMemo(() => {
    const customerOrders: Record<string, number> = {};

    validOrders.forEach((order) => {
      const customerId = String(
        order.user_id ?? getCustomerName(order)
      );

      customerOrders[customerId] =
        (customerOrders[customerId] ?? 0) + 1;
    });

    return Object.values(customerOrders).filter(
      (count) => count > 1
    ).length;
  }, [validOrders]);

  // Sales chart
  const chartData = useMemo((): SalesPoint[] => {
    if (!currentDate) return [];

    const now = currentDate;

    if (period === "7 Days") {
      return Array.from({ length: 7 }, (_, index) => {
        const date = new Date(now);
        date.setHours(0, 0, 0, 0);
        date.setDate(now.getDate() - (6 - index));

        const nextDate = new Date(date);
        nextDate.setDate(date.getDate() + 1);

        const dayOrders = validOrders.filter((order) => {
          const orderDate = getOrderDate(order);
          if (!orderDate) return false;

          const dateValue = new Date(orderDate);

          return dateValue >= date && dateValue < nextDate;
        });

        return {
          month: date.toLocaleDateString("en-PK", {
            weekday: "short",
          }),
          revenue: dayOrders.reduce(
            (sum, order) => sum + getOrderTotal(order),
            0
          ),
          orders: dayOrders.length,
        };
      });
    }

    if (period === "30 Days") {
      return Array.from({ length: 4 }, (_, index) => {
        const start = new Date(now);
        start.setHours(0, 0, 0, 0);
        start.setDate(now.getDate() - (27 - index * 7));

        const end = new Date(start);
        end.setDate(start.getDate() + 7);

        const weekOrders = validOrders.filter((order) => {
          const orderDate = getOrderDate(order);
          if (!orderDate) return false;

          const dateValue = new Date(orderDate);

          return dateValue >= start && dateValue < end;
        });

        return {
          month: `Week ${index + 1}`,
          revenue: weekOrders.reduce(
            (sum, order) => sum + getOrderTotal(order),
            0
          ),
          orders: weekOrders.length,
        };
      });
    }

    return Array.from({ length: 12 }, (_, index) => {
      const date = new Date(
        now.getFullYear(),
        now.getMonth() - (11 - index),
        1
      );

      const nextDate = new Date(
        date.getFullYear(),
        date.getMonth() + 1,
        1
      );

      const monthOrders = validOrders.filter((order) => {
        const orderDate = getOrderDate(order);
        if (!orderDate) return false;

        const dateValue = new Date(orderDate);

        return dateValue >= date && dateValue < nextDate;
      });

      return {
        month: date.toLocaleDateString("en-PK", {
          month: "short",
        }),
        revenue: monthOrders.reduce(
          (sum, order) => sum + getOrderTotal(order),
          0
        ),
        orders: monthOrders.length,
      };
    });
  }, [period, validOrders, currentDate]);

  const chartRevenue = chartData.reduce(
    (sum, item) => sum + item.revenue,
    0
  );

  const chartOrders = chartData.reduce(
    (sum, item) => sum + item.orders,
    0
  );

  const maxRevenue = Math.max(
    ...chartData.map((item) => item.revenue),
    1
  );

  // Top products: only verified products with actual order items
  const topProducts = useMemo((): ProductSummary[] => {
    const summaries: Record<string, ProductSummary> = {};

    validOrderItems.forEach((item) => {
      const productId = String(item.product_id);
      const quantity = Number(item.quantity ?? 0);

      if (quantity <= 0) return;

      if (!summaries[productId]) {
        summaries[productId] = {
          id: productId,
          name: String(item.product_name ?? "Product"),
          category: productCategories[productId] ?? "Other",
          sold: 0,
          revenue: 0,
        };
      }

      summaries[productId].sold += quantity;
      summaries[productId].revenue += getItemRevenue(item);
    });

    return Object.values(summaries)
      .filter((product) => product.sold > 0)
      .sort((a, b) => b.sold - a.sold)
      .slice(0, 5);
  }, [validOrderItems, productCategories]);

  // Sales by category: same verified order data
  const categorySales = useMemo(() => {
    const categories: Record<
      string,
      { name: string; sales: number; revenue: number }
    > = {};

    validOrderItems.forEach((item) => {
      const productId = String(item.product_id);
      const category =
        productCategories[productId] ?? "Other";

      const quantity = Number(item.quantity ?? 0);

      if (quantity <= 0) return;

      if (!categories[category]) {
        categories[category] = {
          name: category,
          sales: 0,
          revenue: 0,
        };
      }

      categories[category].sales += quantity;
      categories[category].revenue += getItemRevenue(item);
    });

    const result = Object.values(categories).sort(
      (a, b) => b.revenue - a.revenue
    );

    const totalUnits = result.reduce(
      (sum, category) => sum + category.sales,
      0
    );

    return result.map((category) => ({
      ...category,
      sales: totalUnits
        ? Math.round((category.sales / totalUnits) * 100)
        : 0,
    }));
  }, [validOrderItems, productCategories]);

  // Recent sales
  const recentSales = useMemo((): RecentSale[] => {
    return [...orders]
      .sort((a, b) => {
        const dateA = new Date(getOrderDate(a) ?? 0).getTime();
        const dateB = new Date(getOrderDate(b) ?? 0).getTime();

        return dateB - dateA;
      })
      .slice(0, 5)
      .map((order, index) => {
        const orderDate = getOrderDate(order);

        return {
          id: getOrderNumber(order, index),
          customer: getCustomerName(order),
          date: orderDate
            ? getDateLabel(new Date(orderDate))
            : "Date unavailable",
          amount: getOrderTotal(order),
          status: getOrderStatus(order),
        };
      });
  }, [orders]);

  // Export CSV
  function exportReport() {
    const rows = [
      ["Product", "Category", "Units Sold", "Revenue"],
      ...topProducts.map((product) => [
        product.name,
        product.category,
        String(product.sold),
        String(product.revenue),
      ]),
    ];

    const csv = rows
      .map((row) =>
        row
          .map((value) =>
            `"${String(value).replace(/"/g, '""')}"`
          )
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "royal-bazar-analytics-report.csv";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  }

  return (
    <main className="admin-analytics-page">
      <header className="analytics-page-header">
        <div>
          <Link href="/admin" className="analytics-back-link">
            <ArrowLeft size={16} />
            Back to Dashboard
          </Link>

          <p className="analytics-eyebrow">STORE PERFORMANCE</p>

          <h1>Analytics & Reports</h1>

          <p>
            Track your store performance, sales and customer activity.
          </p>
        </div>

        <button
          type="button"
          className="analytics-export-btn"
          onClick={exportReport}
          disabled={loading}
        >
          <Download size={17} />
          Export Report
        </button>
      </header>

      {error && (
        <div className="analytics-error">
          {error}
        </div>
      )}

      {loading || !currentDate ? (
        <section className="analytics-chart-panel">
          <p>Loading real store analytics from Supabase...</p>
        </section>
      ) : (
        <>
          <section className="analytics-summary">
            <div className="analytics-stat-card">
              <div className="analytics-stat-top">
                <span>Total Revenue</span>

                <div className="analytics-stat-icon gold">
                  <Wallet size={20} />
                </div>
              </div>

              <strong>{formatCurrency(totalRevenue)}</strong>

              <div className="analytics-stat-growth positive">
                <ArrowUpRight size={15} />
                <span>Based on non-cancelled orders</span>
              </div>
            </div>

            <div className="analytics-stat-card">
              <div className="analytics-stat-top">
                <span>Total Orders</span>

                <div className="analytics-stat-icon brown">
                  <ShoppingBag size={20} />
                </div>
              </div>

              <strong>{totalOrders}</strong>

              <div className="analytics-stat-growth positive">
                <ArrowUpRight size={15} />
                <span>Actual database orders</span>
              </div>
            </div>

            <div className="analytics-stat-card">
              <div className="analytics-stat-top">
                <span>Average Order Value</span>

                <div className="analytics-stat-icon green">
                  <TrendingUp size={20} />
                </div>
              </div>

              <strong>{formatCurrency(averageOrder)}</strong>

              <div className="analytics-stat-growth positive">
                <ArrowUpRight size={15} />
                <span>Based on non-cancelled orders</span>
              </div>
            </div>

            <div className="analytics-stat-card">
              <div className="analytics-stat-top">
                <span>Total Customers</span>

                <div className="analytics-stat-icon soft">
                  <Users size={20} />
                </div>
              </div>

              <strong>{totalCustomers}</strong>

              <div className="analytics-stat-growth positive">
                <ArrowUpRight size={15} />
                <span>Registered profiles</span>
              </div>
            </div>
          </section>

          <section className="analytics-chart-panel">
            <div className="analytics-panel-heading">
              <div>
                <p>REVENUE OVERVIEW</p>

                <h2>Sales Performance</h2>

                <span>
                  Monitor your actual revenue and order trends.
                </span>
              </div>

              <div className="analytics-period-control">
                <CalendarDays size={16} />

                <select
                  value={period}
                  onChange={(event) =>
                    setPeriod(event.target.value as Period)
                  }
                  aria-label="Select analytics period"
                >
                  <option value="7 Days">Last 7 Days</option>
                  <option value="30 Days">Last 30 Days</option>
                  <option value="12 Months">Last 12 Months</option>
                </select>
              </div>
            </div>

            <div className="analytics-chart-stats">
              <div>
                <span>Revenue in selected period</span>
                <strong>{formatCurrency(chartRevenue)}</strong>
              </div>

              <div>
                <span>Orders in selected period</span>
                <strong>{chartOrders}</strong>
              </div>
            </div>

            <div className="analytics-chart">
              <div className="analytics-chart-y-axis">
                <span>{formatCurrency(maxRevenue)}</span>
                <span>{formatCurrency(maxRevenue * 0.66)}</span>
                <span>{formatCurrency(maxRevenue * 0.33)}</span>
                <span>0</span>
              </div>

              <div className="analytics-chart-content">
                <div className="analytics-chart-grid">
                  <span />
                  <span />
                  <span />
                  <span />
                </div>

                <div className="analytics-chart-bars">
                  {chartData.map((item) => (
                    <div
                      className="analytics-bar-column"
                      key={item.month}
                    >
                      <div className="analytics-bar-track">
                        <div
                          className="analytics-bar"
                          style={{
                            height: `${
                              (item.revenue / maxRevenue) * 100
                            }%`,
                          }}
                          title={`${item.month}: ${formatCurrency(
                            item.revenue
                          )}`}
                        />
                      </div>

                      <span>{item.month}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="analytics-chart-legend">
              <span />
              Revenue
            </div>
          </section>

          <section className="analytics-insights-grid">
            <div className="analytics-insight-panel">
              <div className="analytics-panel-heading">
                <div>
                  <p>SALES BREAKDOWN</p>
                  <h2>Sales by Category</h2>
                </div>
              </div>

              <div className="analytics-category-list">
                {categorySales.length === 0 ? (
                  <p>No category sales available yet.</p>
                ) : (
                  categorySales.map((category) => (
                    <div
                      className="analytics-category-item"
                      key={category.name}
                    >
                      <div className="analytics-category-info">
                        <strong>{category.name}</strong>
                        <span>{category.sales}%</span>
                      </div>

                      <div className="analytics-progress-track">
                        <div
                          className="analytics-progress-fill"
                          style={{
                            width: `${category.sales}%`,
                          }}
                        />
                      </div>

                      <p>{formatCurrency(category.revenue)}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="analytics-insight-panel">
              <div className="analytics-panel-heading">
                <div>
                  <p>STORE ACTIVITY</p>
                  <h2>Performance Summary</h2>
                </div>
              </div>

              <div className="analytics-performance-list">
                <div>
                  <div className="analytics-performance-icon">
                    <Package size={19} />
                  </div>

                  <span>Products Sold</span>
                  <strong>{productsSold}</strong>
                </div>

                <div>
                  <div className="analytics-performance-icon">
                    <Users size={19} />
                  </div>

                  <span>Returning Customers</span>
                  <strong>{returningCustomers}</strong>
                </div>

                <div>
                  <div className="analytics-performance-icon">
                    <ShoppingBag size={19} />
                  </div>

                  <span>Completed Orders</span>
                  <strong>{completedOrders}</strong>
                </div>

                <div>
                  <div className="analytics-performance-icon">
                    <TrendingUp size={19} />
                  </div>

                  <span>Conversion Rate</span>
                  <strong>—</strong>
                </div>
              </div>
            </div>
          </section>

          <section className="analytics-products-panel">
            <div className="analytics-panel-heading">
              <div>
                <p>BEST PERFORMING PRODUCTS</p>

                <h2>Top Selling Products</h2>

                <span>
                  Products generating the most sales.
                </span>
              </div>
            </div>

            <div className="analytics-products-table-wrap">
              <table className="analytics-products-table">
                <thead>
                  <tr>
                    <th>PRODUCT</th>
                    <th>CATEGORY</th>
                    <th>UNITS SOLD</th>
                    <th>TOTAL REVENUE</th>
                  </tr>
                </thead>

                <tbody>
                  {topProducts.length === 0 ? (
                    <tr>
                      <td colSpan={4}>
                        No product sales available yet.
                      </td>
                    </tr>
                  ) : (
                    topProducts.map((product, index) => (
                      <tr key={product.id}>
                        <td>
                          <div className="analytics-product-name">
                            <div className="analytics-product-rank">
                              {index + 1}
                            </div>

                            <strong>{product.name}</strong>
                          </div>
                        </td>

                        <td>{product.category}</td>

                        <td>{product.sold} units</td>

                        <td className="analytics-revenue">
                          {formatCurrency(product.revenue)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="analytics-recent-panel">
            <div className="analytics-panel-heading">
              <div>
                <p>RECENT TRANSACTIONS</p>

                <h2>Recent Sales</h2>

                <span>
                  Latest customer orders and their status.
                </span>
              </div>
            </div>

            <div className="analytics-recent-list">
              {recentSales.length === 0 ? (
                <p>No orders available yet.</p>
              ) : (
                recentSales.map((sale) => (
                  <div
                    className="analytics-recent-row"
                    key={sale.id}
                  >
                    <div className="analytics-recent-icon">
                      <ShoppingBag size={18} />
                    </div>

                    <div className="analytics-recent-customer">
                      <strong>{sale.customer}</strong>

                      <span>
                        {sale.id} · {sale.date}
                      </span>
                    </div>

                    <strong className="analytics-recent-amount">
                      {formatCurrency(sale.amount)}
                    </strong>

                    <span
                      className={`analytics-order-status ${sale.status.toLowerCase()}`}
                    >
                      {sale.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>
        </>
      )}
    </main>
  );
}
