
import { NextRequest, NextResponse } from "next/server";
import { Safepay } from "@sfpy/node-sdk";
import { createClient } from "@/lib/supabase/server";

type CheckoutItem = {
  id: string;
  quantity: number;
  price?: number;
  size?: string | null;
};

type CheckoutCustomer = {
  full_name?: string;
  name?: string;
  email?: string;
  phone?: string;
  phone_number?: string;
  address?: string;
  city?: string;
  postal_code?: string;
  notes?: string;
};

function getText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/*
  TEMPORARY PAYMENT CONTROL

  false = Safepay disabled
  true  = Safepay enabled

  Keep false while Royal Bazar accepts COD only.
*/

const SAFEPAY_ENABLED = false;

/*
  Existing Safepay checkout implementation is preserved
  so it can be restored when online payments are enabled.
*/

async function createSafepayCheckout(request: NextRequest) {
  let supabase: Awaited<ReturnType<typeof createClient>> | null = null;
  let createdOrderId: string | number | null = null;

  try {
    const secretKey = process.env.SAFEPAY_SECRET_KEY;
    const apiKey = process.env.SAFEPAY_API_KEY;
    const webhookSecret = process.env.SAFEPAY_WEBHOOK_SECRET;

    const host =
      process.env.SAFEPAY_HOST ||
      "https://sandbox.api.getsafepay.com";

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

    if (!secretKey || !apiKey || !webhookSecret || !siteUrl) {
      return NextResponse.json(
        { error: "Safepay environment variables are missing." },
        { status: 500 }
      );
    }

    const environment = (
      host.includes("sandbox") ? "sandbox" : "production"
    ) as ConstructorParameters<typeof Safepay>[0]["environment"];

    const baseUrl = siteUrl.replace(/\/+$/, "");

    supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Please login before making payment." },
        { status: 401 }
      );
    }

    if (!user.email || !user.email_confirmed_at) {
      return NextResponse.json(
        {
          error:
            "Please verify your account email before making an online payment.",
        },
        { status: 403 }
      );
    }

    const accountEmail = user.email.trim().toLowerCase();

    const body = await request.json();

    const customer = body?.customer as CheckoutCustomer | undefined;
    const items = body?.items as CheckoutItem[] | undefined;

    if (
      !customer ||
      typeof customer !== "object" ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return NextResponse.json(
        { error: "Invalid checkout information." },
        { status: 400 }
      );
    }

    const fullName = getText(customer.full_name || customer.name);
    const phone = getText(customer.phone || customer.phone_number);
    const address = getText(customer.address);
    const city = getText(customer.city);

    if (!fullName || !phone || !address || !city) {
      return NextResponse.json(
        { error: "Please complete all required customer details." },
        { status: 400 }
      );
    }

    const cleanItems = items.map((item) => ({
      id: getText(item?.id),
      quantity: Number(item?.quantity),
      price: Number(item?.price),
      size: getText(item?.size) || null,
    }));

    const invalidItem = cleanItems.some(
      (item) =>
        !item.id ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 10 ||
        !Number.isFinite(item.price) ||
        item.price < 0
    );

    if (invalidItem) {
      return NextResponse.json(
        { error: "One or more cart items are invalid." },
        { status: 400 }
      );
    }

    const { data: order, error: orderError } =
      await supabase.rpc("place_online_order", {
        p_customer: {
          fullName,
          email: accountEmail,
          phone,
          address,
          city,
          postalCode: getText(customer.postal_code),
          notes: getText(customer.notes),
        },
        p_items: cleanItems,
      });

    if (orderError || !order) {
      throw new Error(
        orderError?.message || "Unable to create online order."
      );
    }

    createdOrderId = order.id;

    const orderTotal = Number(order.total);

    if (
      !createdOrderId ||
      !Number.isFinite(orderTotal) ||
      orderTotal <= 0
    ) {
      throw new Error("Invalid order details received from Supabase.");
    }

    const safepay = new Safepay({
      environment,
      apiKey,
      v1Secret: secretKey,
      webhookSecret,
    });

    const paymentAmount = Math.round(orderTotal * 100) / 100;

    const paymentResponse = await safepay.payments.create({
      amount: paymentAmount,
      currency: "PKR",
    });

    const tracker = paymentResponse?.token;

    if (!tracker || typeof tracker !== "string") {
      throw new Error("Safepay did not return a payment token.");
    }

    const checkoutUrl = safepay.checkout.create({
      token: tracker,
      orderId: String(order.order_number || order.id),
      cancelUrl: `${baseUrl}/checkout?payment=cancelled`,
      redirectUrl: `${baseUrl}/orders?payment=pending`,
      source: "custom",
      webhooks: true,
    });

    if (
      !checkoutUrl ||
      typeof checkoutUrl !== "string" ||
      !checkoutUrl.startsWith("https://")
    ) {
      throw new Error("Safepay did not return a valid checkout URL.");
    }

    const { error: trackerError } = await supabase.rpc(
      "attach_safepay_tracker",
      {
        p_order_id: createdOrderId,
        p_tracker: tracker,
      }
    );

    if (trackerError) {
      throw new Error(
        trackerError.message ||
          "Unable to save the Safepay payment tracker."
      );
    }

    return NextResponse.json({
      success: true,
      checkoutUrl,
      orderNumber: order.order_number,
    });
  } catch (error) {
    if (supabase && createdOrderId !== null) {
      const { error: cancelError } = await supabase.rpc(
        "cancel_pending_safepay_order",
        {
          p_order_id: createdOrderId,
        }
      );

      if (cancelError) {
        console.error(
          "Unable to cancel pending Safepay order:",
          cancelError
        );
      }
    }

    console.error("Safepay checkout error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to start Safepay payment.",
      },
      { status: 500 }
    );
  }
}

/*
  Public API entry point.
  Safepay is blocked before authentication, request parsing,
  order creation, or payment session creation.
*/

export async function POST(request: NextRequest) {
  if (!SAFEPAY_ENABLED) {
    return NextResponse.json(
      {
        success: false,
        error:
          "Online payments are temporarily unavailable. Please select Cash on Delivery.",
      },
      { status: 503 }
    );
  }

  return createSafepayCheckout(request);
}
