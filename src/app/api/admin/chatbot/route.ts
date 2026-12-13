
import { NextResponse } from "next/server";
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";

async function getAdminClient() {
  const supabase = await createSupabaseServerClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { supabase, authorized: false };
  }

  const { data: isAdmin, error: adminError } =
    await supabase.rpc("is_admin");

  if (adminError || isAdmin !== true) {
    return { supabase, authorized: false };
  }

  return { supabase, authorized: true };
}

function unauthorized() {
  return NextResponse.json(
    { error: "Admin access required." },
    { status: 403 }
  );
}

export async function GET() {
  try {
    const { supabase, authorized } = await getAdminClient();

    if (!authorized) return unauthorized();

    const [
      logsResult,
      knowledgeResult,
    ] = await Promise.all([
      supabase
        .from("chatbot_query_logs")
        .select(
          "id, question, normalized_question, intent, category, matched_products, was_answered, created_at"
        )
        .order("created_at", { ascending: false })
        .limit(1000),

      supabase
        .from("chatbot_knowledge")
        .select(
          "id, question, answer, category, is_active, created_at, updated_at"
        )
        .order("created_at", { ascending: false }),
    ]);

    if (logsResult.error) {
      console.error("[Admin Chatbot] Logs error:", logsResult.error);
      return NextResponse.json(
        { error: "Analytics load nahi ho sakin." },
        { status: 500 }
      );
    }

    if (knowledgeResult.error) {
      console.error(
        "[Admin Chatbot] Knowledge error:",
        knowledgeResult.error
      );
      return NextResponse.json(
        { error: "Chatbot knowledge load nahi ho saki." },
        { status: 500 }
      );
    }

    const logs = logsResult.data || [];
    const knowledge = knowledgeResult.data || [];

    const unanswered = logs.filter(
      (item) => item.was_answered === false
    );

    const questionCounts = new Map<
      string,
      { question: string; count: number }
    >();

    const categoryCounts = new Map<string, number>();
    const productCounts = new Map<string, number>();
    const dailyCounts = new Map<string, number>();

    for (const log of logs) {
      const key = log.normalized_question || log.question;

      const existing = questionCounts.get(key);

      questionCounts.set(key, {
        question: existing?.question || log.question,
        count: (existing?.count || 0) + 1,
      });

      if (log.category) {
        categoryCounts.set(
          log.category,
          (categoryCounts.get(log.category) || 0) + 1
        );
      }

      for (const product of log.matched_products || []) {
        productCounts.set(
          product,
          (productCounts.get(product) || 0) + 1
        );
      }

      const day = new Date(log.created_at)
        .toISOString()
        .slice(0, 10);

      dailyCounts.set(day, (dailyCounts.get(day) || 0) + 1);
    }

    const topQuestions = Array.from(questionCounts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const popularCategories = Array.from(categoryCounts.entries())
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count);

    const popularProducts = Array.from(productCounts.entries())
      .map(([product, count]) => ({ product, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const dailyQueries = Array.from(dailyCounts.entries())
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return NextResponse.json({
      analytics: {
        totalQueries: logs.length,
        unansweredCount: unanswered.length,
        answeredCount: logs.length - unanswered.length,
        topQuestions,
        popularCategories,
        popularProducts,
        dailyQueries,
        unanswered: unanswered.slice(0, 100),
      },
      knowledge,
    });
  } catch (error) {
    console.error("[Admin Chatbot] GET error:", error);

    return NextResponse.json(
      { error: "Analytics load karte waqt error aa gaya." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const { supabase, authorized } = await getAdminClient();

    if (!authorized) return unauthorized();

    const body = await request.json();

    const question =
      typeof body.question === "string"
        ? body.question.trim()
        : "";

    const answer =
      typeof body.answer === "string"
        ? body.answer.trim()
        : "";

    const category =
      typeof body.category === "string" &&
      body.category.trim()
        ? body.category.trim().toLowerCase()
        : "general";

    if (
      !question ||
      !answer ||
      question.length > 500 ||
      answer.length > 3000 ||
      category.length > 80
    ) {
      return NextResponse.json(
        { error: "Question, answer ya category invalid hai." },
        { status: 400 }
      );
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from("chatbot_knowledge")
      .insert({
        question,
        answer,
        category,
        is_active: true,
        updated_by: user?.id,
      })
      .select()
      .single();

    if (error) {
      console.error("[Admin Chatbot] Insert error:", error);
      return NextResponse.json(
        { error: "FAQ save nahi ho saka." },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, knowledge: data });
  } catch (error) {
    console.error("[Admin Chatbot] POST error:", error);

    return NextResponse.json(
      { error: "FAQ save karte waqt error aa gaya." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const { supabase, authorized } = await getAdminClient();

    if (!authorized) return unauthorized();

    const body = await request.json();
    const id = Number(body.id);

    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { error: "Valid FAQ ID required hai." },
        { status: 400 }
      );
    }

    const updates: Record<string, unknown> = {};

    if (typeof body.question === "string") {
      const question = body.question.trim();

      if (!question || question.length > 500) {
        return NextResponse.json(
          { error: "Question invalid hai." },
          { status: 400 }
        );
      }

      updates.question = question;
    }

    if (typeof body.answer === "string") {
      const answer = body.answer.trim();

      if (!answer || answer.length > 3000) {
        return NextResponse.json(
          { error: "Answer invalid hai." },
          { status: 400 }
        );
      }

      updates.answer = answer;
    }

    if (typeof body.category === "string") {
      const category = body.category.trim().toLowerCase();

      if (!category || category.length > 80) {
        return NextResponse.json(
          { error: "Category invalid hai." },
          { status: 400 }
        );
      }

      updates.category = category;
    }

    if (typeof body.is_active === "boolean") {
      updates.is_active = body.is_active;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "Update ke liye koi valid field nahi mili." },
        { status: 400 }
      );
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    updates.updated_at = new Date().toISOString();
    updates.updated_by = user?.id;

    const { data, error } = await supabase
      .from("chatbot_knowledge")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("[Admin Chatbot] Update error:", error);
      return NextResponse.json(
        { error: "FAQ update nahi ho saka." },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, knowledge: data });
  } catch (error) {
    console.error("[Admin Chatbot] PATCH error:", error);

    return NextResponse.json(
      { error: "FAQ update karte waqt error aa gaya." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { supabase, authorized } = await getAdminClient();

    if (!authorized) return unauthorized();

    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get("id"));

    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { error: "Valid FAQ ID required hai." },
        { status: 400 }
      );
    }

    const { error } = await supabase
      .from("chatbot_knowledge")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("[Admin Chatbot] Delete error:", error);
      return NextResponse.json(
        { error: "FAQ delete nahi ho saka." },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[Admin Chatbot] DELETE error:", error);

    return NextResponse.json(
      { error: "FAQ delete karte waqt error aa gaya." },
      { status: 500 }
    );
  }
}
