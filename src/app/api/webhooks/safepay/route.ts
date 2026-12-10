
import { NextRequest, NextResponse } from "next/server";
import { Safepay } from "@sfpy/node-sdk";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";


type SafepayEvent = {
  type?: string;
  token?: string;
  data?: {
    tracker?: string;
    amount?: number | string;
    currency?: string;
    metadata?: {
      order_id?: string;
      order_number?: string;
    };
    [key: string]: unknown;
  };
};

export async function POST(request: NextRequest) {
  try {
    const secretKey = process.env.SAFEPAY_SECRET_KEY;
    const apiKey = process.env.SAFEPAY_API_KEY;
    const webhookSecret = process.env.SAFEPAY_WEBHOOK_SECRET;

    const host =
      process.env.SAFEPAY_HOST ||
      "https://sandbox.api.getsafepay.com";

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (
      !secretKey ||
      !apiKey ||
      !webhookSecret ||
      !supabaseUrl ||
      !serviceRoleKey
    ) {
      console.error("Safepay webhook environment variables are missing.");

      return NextResponse.json(
        { error: "Webhook configuration is incomplete." },
        { status: 500 }
      );
    }

    // Read original request body.
    const rawBody = await request.text();

    const signature = request.headers.get("x-sfpy-signature");

    if (!signature || !rawBody) {
      return NextResponse.json(
        { error: "Missing webhook signature or body." },
        { status: 400 }
      );
    }

    let event: SafepayEvent;

    try {
      event = JSON.parse(rawBody) as SafepayEvent;
    } catch {
      return NextResponse.json(
        { error: "Invalid webhook JSON payload." },
        { status: 400 }
      );
    }

    // Preserve sandbox at runtime while satisfying SDK typing.
    const environment = (
      host.includes("sandbox") ? "sandbox" : "production"
    ) as ConstructorParameters<typeof Safepay>[0]["environment"];

    const safepay = new Safepay({
      environment,
      apiKey,
      v1Secret: secretKey,
      webhookSecret,
    });

    // SDK verifies HMAC using body.data and x-sfpy-signature.
    const sdkRequest = {
      body: event,
      headers: {
        "x-sfpy-signature": signature,
      },
    };

    const signatureValid = await safepay.verify.webhook(
      sdkRequest as unknown as Parameters<
        typeof safepay.verify.webhook
      >[0]
    );

    if (!signatureValid) {
      console.error("Safepay webhook signature verification failed.");

      return NextResponse.json(
        { error: "Invalid Safepay webhook signature." },
        { status: 401 }
      );
    }

    // Ignore unrelated events.
    if (event.type !== "payment.succeeded") {
      return NextResponse.json({
        received: true,
        message: "Event received; no payment update required.",
      });
    }

    const payment = event.data;

    const tracker = payment?.tracker?.trim();
    const amount = Number(payment?.amount);
    const currency = payment?.currency;

    if (
      !tracker ||
      !Number.isSafeInteger(amount) ||
      amount <= 0 ||
      currency !== "PKR"
    ) {
      return NextResponse.json(
        { error: "Invalid payment information." },
        { status: 400 }
      );
    }

    // Server-side Supabase service-role client.
    const supabase = createSupabaseClient(
      supabaseUrl,
      serviceRoleKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // Find exact order associated with tracker.
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select(
        "id, total, payment_status, payment_provider, payment_tracker, order_status, inventory_restored"
      )
      .eq("payment_tracker", tracker)
      .eq("payment_provider", "Safepay")
      .maybeSingle();

    if (orderError) {
      console.error("Safepay order lookup failed:", orderError);

      return NextResponse.json(
        { error: "Unable to verify the order." },
        { status: 500 }
      );
    }

    if (!order) {
      return NextResponse.json(
        { error: "No matching Safepay order found." },
        { status: 404 }
      );
    }

    // Verify amount in paisa.
    const expectedAmount = Math.round(Number(order.total) * 100);

    if (
      !Number.isSafeInteger(expectedAmount) ||
      amount !== expectedAmount
    ) {
      console.error("Safepay payment amount mismatch:", {
        orderId: order.id,
        expectedAmount,
        receivedAmount: amount,
      });

      return NextResponse.json(
        { error: "Payment amount does not match the order." },
        { status: 400 }
      );
    }

    // Acknowledge duplicate notifications.
    if (order.payment_status === "Paid") {
      return NextResponse.json({
        received: true,
        message: "Payment was already confirmed.",
      });
    }

    // Never mark cancelled/restored orders as paid.
    if (
      order.order_status === "Cancelled" ||
      order.inventory_restored === true
    ) {
      console.error(
        "Payment received for a cancelled/restored order:",
        order.id
      );

      return NextResponse.json(
        { error: "This order has already been cancelled." },
        { status: 409 }
      );
    }

    if (
      order.payment_status !== "Pending" ||
      order.order_status !== "Pending"
    ) {
      return NextResponse.json(
        { error: "Order is not awaiting payment." },
        { status: 409 }
      );
    }

    // Update only if order is still pending.
    const { data: updatedOrder, error: updateError } = await supabase
      .from("orders")
      .update({
        payment_status: "Paid",
        payment_reference: event.token || tracker,
        paid_at: new Date().toISOString(),
      })
      .eq("id", order.id)
      .eq("payment_tracker", tracker)
      .eq("payment_provider", "Safepay")
      .eq("payment_status", "Pending")
      .eq("order_status", "Pending")
      .eq("inventory_restored", false)
      .select("id")
      .maybeSingle();

    if (updateError) {
      console.error("Safepay payment update failed:", updateError);

      return NextResponse.json(
        { error: "Unable to update payment status." },
        { status: 500 }
      );
    }

    if (!updatedOrder) {
      // Check whether another webhook already processed it.
      const { data: latestOrder, error: latestError } = await supabase
        .from("orders")
        .select("payment_status, order_status")
        .eq("id", order.id)
        .maybeSingle();

      if (latestError) {
        console.error(
          "Unable to verify latest order status:",
          latestError
        );

        return NextResponse.json(
          { error: "Unable to verify payment status." },
          { status: 500 }
        );
      }

      if (latestOrder?.payment_status === "Paid") {
        return NextResponse.json({
          received: true,
          message: "Payment was already confirmed.",
        });
      }

      return NextResponse.json(
        { error: "Order payment could not be updated." },
        { status: 409 }
      );
    }

    console.log(
      "Safepay payment successfully verified for order:",
      order.id
    );

    return NextResponse.json({
      received: true,
      success: true,
      message: "Payment verified and order updated.",
    });
  } catch (error) {
    console.error("Safepay webhook processing error:", error);

    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: 500 }
    );
  }
}
