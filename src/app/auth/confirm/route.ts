
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "../../../lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);

  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const next = searchParams.get("next") ?? "/";

  const allowedNext = next.startsWith("/") && !next.startsWith("//")
    ? next
    : "/";

  if (tokenHash && type) {
    const supabase = await createClient();

    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: type as "signup" | "email" | "recovery" | "invite" | "magiclink" | "email_change",
    });

    if (!error) {
      return NextResponse.redirect(`${origin}${allowedNext}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=confirmation`);
}
