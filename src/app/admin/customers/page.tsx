
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

import {
  ArrowLeft,
  Search,
  Eye,
  X,
  Users,
  UserCheck,
  UserX,
  Mail,
  Phone,
  MapPin,
  ShoppingBag,
  RefreshCw,
  LoaderCircle,
} from "lucide-react";

import { createClient } from "../../../lib/supabase/client";
import "../admin.css";
import "./customers.css";

type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  joined: string;
  orders: number;
  spent: number;
  status: "Active";
};

type ProfileRecord = {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  created_at: string;
};

type OrderRecord = {
  id: number;
  user_id: string | null;
  customer_name: string;
  address: string;
  city: string;
  total: number;
  order_status: string;
  created_at: string;
};

function formatPrice(amount: number) {
  return `PKR ${amount.toLocaleString("en-PK")}`;
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-PK", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function AdminCustomersPage() {
  const supabase = useMemo(() => createClient(), []);

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] =
    useState<Customer | null>(null);

  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  // Load customers from Supabase.
  async function loadCustomers() {
    setLoading(true);
    setRefreshing(true);
    setErrorMessage("");

    try {
      // Verify current user.
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Please login to your admin account.");
      }

      // Verify admin role.
      const { data: adminProfile, error: adminError } =
        await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .single();

      if (adminError || adminProfile?.role !== "admin") {
        throw new Error(
          "You do not have permission to view customers."
        );
      }

      // Fetch registered customer profiles.
      const { data: profiles, error: profilesError } =
        await supabase
          .from("profiles")
          .select("id, full_name, email, phone, created_at")
          .eq("role", "customer")
          .order("created_at", { ascending: false });

      if (profilesError) {
        throw new Error(profilesError.message);
      }

      // Fetch orders for customer statistics and addresses.
      const { data: orders, error: ordersError } =
        await supabase
          .from("orders")
          .select(`
            id,
            user_id,
            customer_name,
            address,
            city,
            total,
            order_status,
            created_at
          `)
          .order("created_at", { ascending: false });

      if (ordersError) {
        throw new Error(ordersError.message);
      }

      const profileRecords = (profiles || []) as ProfileRecord[];
      const orderRecords = (orders || []) as OrderRecord[];

      // Map profiles and their related orders.
      const mappedCustomers: Customer[] = profileRecords.map(
        (profile) => {
          const customerOrders = orderRecords.filter(
            (order) => order.user_id === profile.id
          );

          const validOrders = customerOrders.filter(
            (order) =>
              order.order_status?.toLowerCase() !== "cancelled"
          );

          const deliveredOrders = customerOrders.filter(
            (order) =>
              order.order_status?.toLowerCase() === "delivered"
          );

          // Most recent order address.
          const latestOrder = customerOrders[0];

          const address = latestOrder
            ? [latestOrder.address, latestOrder.city]
                .filter(Boolean)
                .join(", ")
            : "No delivery address yet";

          const spent = deliveredOrders.reduce(
            (sum, order) => sum + Number(order.total || 0),
            0
          );

          return {
            id: profile.id,
            name:
              profile.full_name?.trim() ||
              "Unnamed Customer",
            email: profile.email || "Email unavailable",
            phone: profile.phone || "Not provided",
            address,
            joined: formatDate(profile.created_at),
            orders: validOrders.length,
            spent,
            status: "Active",
          };
        }
      );

      setCustomers(mappedCustomers);
    } catch (error) {
      console.error("Customers loading error:", error);

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to load customers."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadCustomers();
  }, [supabase]);

  // Search customers.
  const filteredCustomers = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    if (!searchText) {
      return customers;
    }

    return customers.filter((customer) => {
      return (
        customer.name.toLowerCase().includes(searchText) ||
        customer.email.toLowerCase().includes(searchText) ||
        customer.phone.toLowerCase().includes(searchText)
      );
    });
  }, [customers, search]);

  // Dashboard statistics.
  const totalCustomers = customers.length;

  const activeCustomers = customers.length;

  const customersWithoutOrders = customers.filter(
    (customer) => customer.orders === 0
  ).length;

  const totalOrders = customers.reduce(
    (sum, customer) => sum + customer.orders,
    0
  );

  return (
    <main className="admin-customers-page">
      <header className="customers-page-header">
        <div>
          <Link href="/admin" className="customers-back-link">
            <ArrowLeft size={16} />
            Back to Dashboard
          </Link>

          <p className="customers-eyebrow">
            STORE MANAGEMENT
          </p>

          <h1>Customer Management</h1>

          <p>
            View and manage your Royal Bazar registered customers.
          </p>
        </div>
      </header>

      {/* CUSTOMER STATISTICS */}

      <section className="customers-summary">
        <div>
          <Users size={20} />
          <span>Total Customers</span>
          <strong>
            {loading ? "..." : totalCustomers}
          </strong>
        </div>

        <div>
          <UserCheck size={20} />
          <span>Active Customers</span>
          <strong>
            {loading ? "..." : activeCustomers}
          </strong>
        </div>

        <div>
          <UserX size={20} />
          <span>Customers Without Orders</span>
          <strong>
            {loading ? "..." : customersWithoutOrders}
          </strong>
        </div>

        <div>
          <ShoppingBag size={20} />
          <span>Total Customer Orders</span>
          <strong>
            {loading ? "..." : totalOrders}
          </strong>
        </div>
      </section>

      {/* CUSTOMERS TABLE */}

      <section className="customers-management-panel">
        <div className="customers-toolbar">
          <div>
            <h2>All Customers</h2>
            <p>
              Registered customers from your Supabase database.
            </p>
          </div>

          <div className="customers-filters">
            <div className="customers-search">
              <Search size={17} />

              <input
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search customers..."
              />
            </div>

            <button
              type="button"
              onClick={loadCustomers}
              disabled={refreshing}
              title="Refresh customers"
              aria-label="Refresh customers"
            >
              <RefreshCw
                size={17}
                className={
                  refreshing ? "customers-spin" : ""
                }
              />
            </button>
          </div>
        </div>

        {errorMessage && (
          <div className="customers-empty">
            {errorMessage}
          </div>
        )}

        <div className="customers-table-wrap">
          <table className="customers-table">
            <thead>
              <tr>
                <th>CUSTOMER</th>
                <th>PHONE</th>
                <th>JOINED DATE</th>
                <th>ORDERS</th>
                <th>TOTAL SPENT</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="customers-empty">
                    <LoaderCircle
                      size={20}
                      className="customers-spin"
                    />
                    <span>Loading customers...</span>
                  </td>
                </tr>
              ) : filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="customers-empty">
                    {search
                      ? "No matching customers found."
                      : "No registered customers found."}
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((customer) => (
                  <tr key={customer.id}>
                    <td>
                      <div className="customers-item">
                        <div className="customers-avatar">
                          {getInitials(customer.name)}
                        </div>

                        <div>
                          <strong>{customer.name}</strong>
                          <span>{customer.email}</span>
                        </div>
                      </div>
                    </td>

                    <td>{customer.phone}</td>

                    <td>{customer.joined}</td>

                    <td>{customer.orders}</td>

                    <td className="customers-spent">
                      {formatPrice(customer.spent)}
                    </td>

                    <td>
                      <span className="customer-status active">
                        Active
                      </span>
                    </td>

                    <td>
                      <div className="customers-actions">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedCustomer(customer)
                          }
                          aria-label={`View ${customer.name}`}
                          title="View customer"
                        >
                          <Eye size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* CUSTOMER DETAILS MODAL */}

      {selectedCustomer && (
        <div
          className="customer-modal-overlay"
          onClick={() => setSelectedCustomer(null)}
        >
          <section
            className="customer-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="customer-modal-heading">
              <div>
                <p>ROYAL BAZAR / CUSTOMER DETAILS</p>
                <h2>Customer Profile</h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                aria-label="Close customer details"
              >
                <X size={21} />
              </button>
            </div>

            <div className="customer-profile">
              <div className="customers-avatar customer-large-avatar">
                {getInitials(selectedCustomer.name)}
              </div>

              <div>
                <h3>{selectedCustomer.name}</h3>

                <span className="customer-status active">
                  Active
                </span>
              </div>
            </div>

            <div className="customer-detail-grid">
              <div>
                <Mail size={16} />
                <span>Email Address</span>
                <strong>{selectedCustomer.email}</strong>
              </div>

              <div>
                <Phone size={16} />
                <span>Phone Number</span>
                <strong>{selectedCustomer.phone}</strong>
              </div>

              <div className="full">
                <MapPin size={16} />
                <span>Latest Delivery Address</span>
                <strong>{selectedCustomer.address}</strong>
              </div>

              <div>
                <UserCheck size={16} />
                <span>Joined Date</span>
                <strong>{selectedCustomer.joined}</strong>
              </div>

              <div>
                <ShoppingBag size={16} />
                <span>Total Orders</span>
                <strong>{selectedCustomer.orders}</strong>
              </div>
            </div>

            <div className="customer-spending">
              <span>Total Delivered Order Spending</span>

              <strong>
                {formatPrice(selectedCustomer.spent)}
              </strong>
            </div>

            <div className="customer-modal-actions">
              <button
                type="button"
                className="customer-close-btn"
                onClick={() => setSelectedCustomer(null)}
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
