import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";

type QueryLog = {
  question: string;
  normalizedQuestion: string;
  intent: string;
  category?: string | null;
  matchedProducts?: string[];
  wasAnswered: boolean;
};

function normalizeKnowledgeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Customer questions ko safely analytics mein save karta hai.
 * Private order requests aur personal information skip hoti hai.
 */
export async function logChatbotQuery(input: QueryLog): Promise<void> {
  try {
    const question = input.question.trim().slice(0, 500);

    // Never store order references, emails, phone numbers or private order queries.
    const containsSensitiveInfo =
      /\bRB[\s-]*[A-Z0-9]{5,}\b/i.test(question) ||
      /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(question) ||
      /\b03\d{9}\b/.test(question);

    if (
      containsSensitiveInfo ||
      input.intent === "order_assistance" ||
      !question
    ) {
      return;
    }

    const supabase = await createSupabaseServerClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { error } = await supabase
      .from("chatbot_query_logs")
      .insert({
        user_id: user?.id ?? null,
        question,
        normalized_question: input.normalizedQuestion.slice(0, 500),
        intent: input.intent,
        category: input.category ?? null,
        matched_products: (input.matchedProducts ?? []).slice(0, 10),
        was_answered: input.wasAnswered,
      });

    if (error) {
      console.error("[Chatbot] Analytics logging error:", error.message);
    }
  } catch (error) {
    // Analytics failure must never break the chatbot.
    console.error("[Chatbot] Analytics error:", error);
  }
}

/**
 * Admin ke active saved FAQs mein matching answer search karta hai.
 * Product searches aur private order requests ke liye is function ko call na karein.
 */
export async function getSavedKnowledgeReply(
  normalizedQuestion: string
): Promise<string | null> {
  try {
    const question = normalizeKnowledgeText(normalizedQuestion);

    if (question.length < 5) return null;

    const supabase = await createSupabaseServerClient();

    const { data, error } = await supabase
      .from("chatbot_knowledge")
      .select("question, answer")
      .eq("is_active", true)
      .limit(200);

    if (error) {
      console.error("[Chatbot] Knowledge lookup error:", error.message);
      return null;
    }

    const entries = data ?? [];

    // Exact normalized match is safest.
    const exactMatch = entries.find(
      (entry) =>
        normalizeKnowledgeText(entry.question) === question
    );

    if (exactMatch?.answer?.trim()) {
      return exactMatch.answer.trim();
    }

    // Allow a saved FAQ phrase inside a longer customer question.
    // Require a reasonably specific phrase to reduce false matches.
    const phraseMatch = entries.find((entry) => {
      const savedQuestion = normalizeKnowledgeText(entry.question);

      return (
        savedQuestion.length >= 9 &&
        question.includes(savedQuestion)
      );
    });

    return phraseMatch?.answer?.trim() || null;
  } catch (error) {
    console.error("[Chatbot] Knowledge lookup error:", error);
    return null;
  }
}