
import { NextRequest, NextResponse } from "next/server";
import { createRequire } from "node:module";
import { createClient } from "@/lib/supabase/server";

const require = createRequire(import.meta.url);
const Safepay = require("@sfpy/node-core");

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

export async function POST(request: NextRequest) {
  let supabase: Awaited<ReturnType<typeof createClient>> | null = null;
  let createdOrderId: string | number | null = null;

  try {
    const secretKey = process.env.SAFEPAY_SECRET_KEY;
    const apiKey = process.env.SAFEPAY_API_KEY;

    const host =
      process.env.SAFEPAY_HOST ||
      "https://sandbox.api.getsafepay.com";

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

    if (!secretKey || !apiKey || !siteUrl) {
      return NextResponse.json(
        { error: "Safepay environment variables are missing." },
        { status: 500 }
      );
    }

    supabase = await createClient();

    // Require an authenticated account.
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

    // Require verified email ownership.
    if (!user.email || !user.email_confirmed_at) {
      return NextResponse.json(
        {
          error:
            "Please verify your account email before making an online payment.",
        },
        { status: 403 }
      );
    }

    // Always use the authenticated account email.
    // Never trust the email supplied in the checkout request.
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

    const fullName = getText(
      customer.full_name || customer.name
    );

    const phone = getText(
      customer.phone || customer.phone_number
    );

    const address = getText(customer.address);
    const city = getText(customer.city);

    if (!fullName || !phone || !address || !city) {
      return NextResponse.json(
        {
          error:
            "Please complete all required customer details.",
        },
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

    // Create online order through Supabase.
    // Database independently verifies email, prices and stock.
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
        orderError?.message ||
          "Unable to create online order."
      );
    }

    createdOrderId = order.id;

    const orderTotal = Number(order.total);

    if (
      !createdOrderId ||
      !Number.isFinite(orderTotal) ||
      orderTotal <= 0
    ) {
      throw new Error(
        "Invalid order details received from Supabase."
      );
    }

    const safepay = new Safepay(secretKey, {
      authType: "secret",
      host,
    });

    // Safepay expects the amount in paisa.
    const amountInPaisa = Math.round(orderTotal * 100);

    // Create Safepay payment session.
    const sessionResponse =
      await safepay.payments.session.setup({
        merchant_api_key: apiKey,
        intent: "CYBERSOURCE",
        mode: "payment",
        entry_mode: "raw",
        currency: "PKR",
        amount: amountInPaisa,
        metadata: {
          order_id: String(order.id),
          order_number: String(order.order_number),
          customer_id: user.id,
        },
        include_fees: false,
      });

    const tracker =
      sessionResponse?.data?.tracker?.token;

    if (!tracker) {
      throw new Error(
        "Safepay did not return a payment tracker."
      );
    }

    // Generate temporary Safepay authentication token.
    const passportResponse =
      await safepay.auth.passport.create();

    const temporaryToken = passportResponse?.data;

    if (
      !temporaryToken ||
      typeof temporaryToken !== "string"
    ) {
      throw new Error(
        "Unable to create Safepay authentication token."
      );
    }

    // Generate hosted checkout URL.
    const checkoutResponse =
      await safepay.checkouts.payment.create({
        tracker,
        tbt: temporaryToken,
        environment: "sandbox",
        source: "hosted",
        redirect_url: `${siteUrl}/orders?payment=pending`,
        cancel_url: `${siteUrl}/checkout?payment=cancelled`,
      });

    const checkoutUrl =
      typeof checkoutResponse === "string"
        ? checkoutResponse
        : checkoutResponse?.url;

    if (
      !checkoutUrl ||
      typeof checkoutUrl !== "string" ||
      !checkoutUrl.startsWith("https://")
    ) {
      throw new Error(
        "Safepay did not return a valid checkout URL."
      );
    }

    // Save tracker against the authenticated customer's order.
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
    // Cancel the pending order if payment setup fails.
    // Existing database trigger restores reserved stock.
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
