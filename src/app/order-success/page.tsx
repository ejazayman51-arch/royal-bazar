
"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

import {
  Check,
  CheckCircle2,
  Package,
  ShoppingBag,
  ArrowRight,
  Truck,
  Mail,
  Clock,
  Home,
  MapPin,
} from "lucide-react";

import { createClient } from "../../lib/supabase/client";
import "./order-success.css";

type OrderItem = {
  id: number;
  name: string;
  category: string;
  price: number;
  quantity: number;
  image: string;
};

type OrderDetails = {
  orderNumber: string;
  customer: {
    fullName: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    postalCode: string;
    notes: string;
  };
  items: OrderItem[];
  subtotal: number;
  delivery: number;
  total: number;
  paymentMethod: string;
  status: string;
  createdAt: string;
};

function formatPrice(price: number) {
  return `PKR ${price.toLocaleString("en-PK")}`;
}

function OrderSuccessContent() {
  const searchParams = useSearchParams();

  const orderId = searchParams.get("order") || "";

  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [orderLoaded, setOrderLoaded] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadOrder() {
      if (!orderId) {
        setErrorMessage("Order number is missing.");
        setOrderLoaded(true);
        return;
      }

      try {
        const supabase = createClient();

        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) {
          throw authError;
        }

        if (!user) {
          setErrorMessage(
            "Please log in with the account used to place this order."
          );
          return;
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
            order_status,
            created_at,
            order_items (
              id,
              product_name,
              product_image,
              unit_price,
              quantity,
              line_total
            )
          `)
          .eq("order_number", orderId)
          .eq("user_id", user.id)
          .maybeSingle();

        if (error) {
          throw error;
        }

        if (!data) {
          setErrorMessage(
            "We could not find this order in your account."
          );
          return;
        }

        const orderItems: OrderItem[] = (data.order_items || []).map(
          (item: {
            id: number;
            product_name: string;
            product_image: string | null;
            unit_price: number;
            quantity: number;
          }) => ({
            id: Number(item.id),
            name: item.product_name,
            category: "Royal Bazar Product",
            price: Number(item.unit_price),
            quantity: Number(item.quantity),
            image: item.product_image || "",
          })
        );

        const orderDetails: OrderDetails = {
          orderNumber: data.order_number || orderId,
          customer: {
            fullName: data.customer_name || "",
            email: data.email || "",
            phone: data.phone || "",
            address: data.address || "",
            city: data.city || "",
            postalCode: data.postal_code || "",
            notes: data.notes || "",
          },
          items: orderItems,
          subtotal: Number(data.subtotal || 0),
          delivery: Number(data.delivery_charge || 0),
          total: Number(data.total || 0),
          paymentMethod: data.payment_method || "Cash on Delivery",
          status: data.order_status || "Pending",
          createdAt: data.created_at || "",
        };

        if (isMounted) {
          setOrder(orderDetails);
        }
      } catch (error) {
        console.error("Order loading error:", error);

        if (isMounted) {
          setErrorMessage(
            "Unable to load your order details. Please try again."
          );
        }
      } finally {
        if (isMounted) {
          setOrderLoaded(true);
        }
      }
    }

    loadOrder();

    return () => {
      isMounted = false;
    };
  }, [orderId]);

  if (!orderLoaded) {
    return (
      <main className="order-success-page">
        <div className="order-success-container">
          <div className="order-success-card">
            <p>Loading order confirmation...</p>
          </div>
        </div>
      </main>
    );
  }

  if (!order) {
    return (
      <main className="order-success-page">
        <div className="order-success-top-strip"></div>

        <section className="order-success-container">
          <div className="order-success-card">
            <div className="success-icon-wrapper">
              <div className="success-icon-circle">
                <Package size={42} />
              </div>
            </div>

            <span className="success-eyebrow">ORDER INFORMATION</span>

            <h1>
              Order <span>Not Found</span>
            </h1>

            <p className="success-description">
              {errorMessage ||
                "We could not load your order details."}
            </p>

            <div className="success-actions">
              <Link href="/orders" className="success-primary-button">
                View My Orders
                <ArrowRight size={18} />
              </Link>

              <Link href="/" className="success-secondary-button">
                <Home size={17} />
                Back to Home
              </Link>
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="order-success-page">
      <div className="order-success-top-strip"></div>

      <section className="order-success-container">
        <div className="order-success-card">
          <div className="success-icon-wrapper">
            <div className="success-icon-circle">
              <Check size={48} strokeWidth={2.2} />
            </div>

            <span className="success-icon-decoration decoration-one"></span>
            <span className="success-icon-decoration decoration-two"></span>
            <span className="success-icon-decoration decoration-three"></span>
          </div>

          <span className="success-eyebrow">ORDER CONFIRMED</span>

          <h1>
            Thank You for <span>Your Order!</span>
          </h1>

          <p className="success-description">
            Your order has been placed successfully. We appreciate your
            trust in Royal Bazar and look forward to serving you.
          </p>

          <div className="success-order-number">
            <span>YOUR ORDER NUMBER</span>
            <strong>{order.orderNumber}</strong>
          </div>

          <div className="success-divider"></div>

          <div className="success-details-heading">
            <h2>Order Information</h2>

            <span className="success-status">
              <CheckCircle2 size={15} />
              {order.status}
            </span>
          </div>

          <div className="success-details-grid">
            <div className="success-detail-item">
              <div className="success-detail-icon">
                <Package size={20} />
              </div>

              <div>
                <span>Order Number</span>
                <strong>{order.orderNumber}</strong>
              </div>
            </div>

            <div className="success-detail-item">
              <div className="success-detail-icon">
                <ShoppingBag size={20} />
              </div>

              <div>
                <span>Payment Method</span>
                <strong>{order.paymentMethod}</strong>
              </div>
            </div>

            <div className="success-detail-item">
              <div className="success-detail-icon">
                <Truck size={20} />
              </div>

              <div>
                <span>Delivery</span>
                <strong>Standard Delivery</strong>
              </div>
            </div>

            <div className="success-detail-item">
              <div className="success-detail-icon">
                <Clock size={20} />
              </div>

              <div>
                <span>Order Status</span>
                <strong>{order.status}</strong>
              </div>
            </div>
          </div>

          <div className="success-divider"></div>

          <div className="success-details-heading">
            <h2>Customer Details</h2>
          </div>

          <div className="success-next-step">
            <div className="success-next-icon">
              <MapPin size={21} />
            </div>

            <div>
              <h3>{order.customer.fullName}</h3>
              <p>{order.customer.email}</p>
              <p>{order.customer.phone}</p>
              <p>
                {order.customer.address}, {order.customer.city}
                {order.customer.postalCode
                  ? ` - ${order.customer.postalCode}`
                  : ""}
              </p>
            </div>
          </div>

          <div className="success-divider"></div>

          <div className="success-details-heading">
            <h2>Ordered Products</h2>
          </div>

          <div className="success-order-products">
            {order.items.map((item) => (
              <div
                className="success-order-product"
                key={item.id}
              >
                <div className="success-order-product-image">
                  {item.image ? (
                    <img src={item.image} alt={item.name} />
                  ) : (
                    <Package size={28} />
                  )}
                </div>

                <div className="success-order-product-info">
                  <h3>{item.name}</h3>
                  <p>{item.category}</p>
                  <span>Quantity: {item.quantity}</span>
                </div>

                <strong>
                  {formatPrice(item.price * item.quantity)}
                </strong>
              </div>
            ))}
          </div>

          <div className="success-divider"></div>

          <div className="success-order-total">
            <div>
              <span>Subtotal</span>
              <strong>{formatPrice(order.subtotal)}</strong>
            </div>

            <div>
              <span>Delivery</span>
              <strong>{formatPrice(order.delivery)}</strong>
            </div>

            <div className="success-order-grand-total">
              <span>Total Amount</span>
              <strong>{formatPrice(order.total)}</strong>
            </div>
          </div>

          {order.customer.notes && (
            <div className="success-next-step">
              <div className="success-next-icon">
                <Mail size={21} />
              </div>

              <div>
                <h3>Order Notes</h3>
                <p>{order.customer.notes}</p>
              </div>
            </div>
          )}

          <div className="success-next-step">
            <div className="success-next-icon">
              <Mail size={21} />
            </div>

            <div>
              <h3>What's Next?</h3>
              <p>
                Our team will process your order. Keep your order number
                safe for future reference.
              </p>
            </div>
          </div>

          <div className="success-actions">
            <Link href="/shop" className="success-primary-button">
              Continue Shopping
              <ArrowRight size={18} />
            </Link>

            <Link href="/orders" className="success-secondary-button">
              <Package size={17} />
              View My Orders
            </Link>
          </div>

          <div className="success-footer-note">
            <span>THANK YOU FOR CHOOSING</span>
            <strong>ROYAL BAZAR</strong>
          </div>
        </div>

        <div className="success-bottom-text">
          <span>Need assistance?</span>
          <Link href="/contact">Contact Our Support Team</Link>
        </div>
      </section>
    </main>
  );
}

export default function OrderSuccessPage() {
  return (
    <Suspense
      fallback={
        <main className="order-success-page">
          <div className="order-success-container">
            <div className="order-success-card">
              <p>Loading order confirmation...</p>
            </div>
          </div>
        </main>
      }
    >
      <OrderSuccessContent />
    </Suspense>
  );
}
