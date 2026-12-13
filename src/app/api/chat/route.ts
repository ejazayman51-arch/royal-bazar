
import { NextResponse } from "next/server";
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";

type ChatHistoryItem = {
  role: "user" | "assistant";
  text: string;
};

type Product = {
  id: number | string;
  name: string;
  category: string | null;
  price: number;
  description: string | null;
  badge: string | null;
  stock: number | null;
};

type BudgetFilter = {
  amount: number;
  inclusive: boolean;
};

type ConversationContext = {
  category: string | null;
  budget: BudgetFilter | null;
  shownProductNames: string[];
};

type OrderItem = {
  id: number | string;
  product_name: string | null;
  unit_price: number | null;
  quantity: number | null;
  line_total: number | null;
  size: string | null;
};

type CustomerOrder = {
  id: number;
  order_number: string | null;
  order_status: string | null;
  payment_method: string | null;
  payment_status: string | null;
  subtotal: number | null;
  delivery_charge: number | null;
  total: number | null;
  created_at: string;
  order_items: OrderItem[] | null;
};

type ChatbotKnowledge = {
  id: number;
  question: string;
  answer: string;
  category: string;
  is_active: boolean;
};

const PAGE_SIZE = 5;
const MAX_HISTORY = 80;
const DELIVERY_FEE = 250;
const SUPPORT_EMAIL = "support@royalbazar.pk";

const getSiteUrl = () =>
  (
    process.env.NEXT_PUBLIC_SITE_URL ||
    "https://royal-bazar-8vt0.netlify.app"
  ).replace(/\/+$/, "");

const getProductPageUrl = (id: number | string) =>
  `${getSiteUrl()}/products/${encodeURIComponent(String(id))}`;

const getCartUrl = () => `${getSiteUrl()}/cart`;
const getWishlistUrl = () => `${getSiteUrl()}/wishlist`;
const getCheckoutUrl = () => `${getSiteUrl()}/checkout`;
const getOrdersUrl = () => `${getSiteUrl()}/orders`;
const getLoginUrl = () => `${getSiteUrl()}/login?next=%2Forders`;

const formatPrice = (price: number) =>
  `PKR ${price.toLocaleString("en-PK")}`;

const words = (text: string) => text.split(" ").filter(Boolean);

const hasAny = (text: string, keywords: string[]) =>
  keywords.some((keyword) => text.includes(keyword));

/* -----------------------------------------
   LANGUAGE AND SPELLING NORMALIZATION
------------------------------------------ */

const spellingCorrections: Record<string, string> = {
  shooes: "shoes",
  shoose: "shoes",
  shose: "shoes",
  sneekers: "sneakers",
  snickers: "sneakers",
  wachtes: "watches",
  watche: "watch",
  walet: "wallet",
  walets: "wallets",
  wallete: "wallet",
  bagpack: "backpack",
  backpak: "backpack",
  accesories: "accessories",
  acessories: "accessories",
  accesory: "accessory",
  braclet: "bracelet",
  braclets: "bracelets",
  sunglases: "sunglasses",
  sunglass: "sunglasses",
  prodcut: "product",
  prodcuts: "products",
  pric: "price",
  prise: "price",
  qeemat: "price",
  keemat: "price",
  quntity: "quantity",
  quantaty: "quantity",
  avilable: "available",
  availble: "available",
  availabilty: "availability",
  descripton: "description",
  recomend: "recommend",
  recomended: "recommended",
  recomendation: "recommendation",
  dikhaoo: "dikhao",
  btao: "batao",
  btaye: "bataye",
  btaiye: "bataye",
  khareed: "kharid",
  kharidna: "kharid",

  rings: "ring",
  ringz: "ring",
  jewellry: "jewelry",
  jewellery: "jewelry",
};

function normalize(value: string): string {
  let result = value
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

  result = result
    .split(" ")
    .map((word) => spellingCorrections[word] || word)
    .join(" ");

  return result;
}

/* -----------------------------------------
   PRODUCT NAME NORMALIZATION
------------------------------------------ */

function getProductNameVariants(value: string): string[] {
  const normalized = normalize(value);

  if (!normalized) return [];

  const variants = new Set<string>([normalized]);

  const singularPlural: Record<string, string> = {
    rings: "ring",
    watches: "watch",
    shoes: "shoe",
    sneakers: "sneaker",
    wallets: "wallet",
    bags: "bag",
    backpacks: "backpack",
    shirts: "shirt",
    belts: "belt",
    bracelets: "bracelet",
    accessories: "accessory",
    products: "product",
  };

  const pluralSingular: Record<string, string> = {
    ring: "rings",
    watch: "watches",
    shoe: "shoes",
    sneaker: "sneakers",
    wallet: "wallets",
    bag: "bags",
    backpack: "backpacks",
    shirt: "shirts",
    belt: "belts",
    bracelet: "bracelets",
    accessory: "accessories",
    product: "products",
  };

  const tokens = words(normalized);

  for (const token of tokens) {
    if (singularPlural[token]) {
      variants.add(normalized.replace(token, singularPlural[token]));
    }

    if (pluralSingular[token]) {
      variants.add(normalized.replace(token, pluralSingular[token]));
    }
  }

  return [...variants];
}

function productNameMatchesQuestion(
  productName: string,
  question: string
): boolean {
  const productVariants = getProductNameVariants(productName);
  const questionVariants = getProductNameVariants(question);

  return productVariants.some((productVariant) =>
    questionVariants.some((questionVariant) => {
      const questionTokens = words(questionVariant);
      const productTokens = words(productVariant);

      if (productTokens.length === 0) return false;

      if (questionVariant === productVariant) return true;

      return (
        productTokens.every((token) =>
          questionTokens.includes(token)
        ) && questionTokens.length >= productTokens.length
      );
    })
  );
}

/* -----------------------------------------
   ANALYTICS
------------------------------------------ */

function sanitizeAnalyticsQuestion(value: string): string | null {
  let question = value.trim().slice(0, 500);

  if (
    /\bRB[\s-]*[A-Z0-9]{5,}\b/i.test(question) ||
    /\b03\d{9}\b/.test(question) ||
    /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(question)
  ) {
    return null;
  }

  question = question
    .replace(/[^\p{L}\p{N}\s?!.,'-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

  return question || null;
}

async function logChatQuery(params: {
  question: string;
  intent: string;
  category?: string | null;
  matchedProducts?: string[];
  wasAnswered: boolean;
}) {
  try {
    const safeQuestion = sanitizeAnalyticsQuestion(params.question);

    if (!safeQuestion) return;

    const supabase = await createSupabaseServerClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { error } = await supabase.from("chatbot_query_logs").insert({
      user_id: user?.id ?? null,
      question: safeQuestion,
      normalized_question: normalize(safeQuestion),
      intent: params.intent.slice(0, 80),
      category: params.category?.slice(0, 80) ?? null,
      matched_products: (params.matchedProducts ?? []).slice(0, 10),
      was_answered: params.wasAnswered,
    });

    if (error) {
      console.error("[Chatbot Analytics] Could not save query:", error.message);
    }
  } catch (error) {
    console.error("[Chatbot Analytics] Logging error:", error);
  }
}

async function replyWithAnalytics(
  reply: string,
  question: string,
  intent: string,
  options?: {
    category?: string | null;
    matchedProducts?: string[];
    wasAnswered?: boolean;
  }
) {
  await logChatQuery({
    question,
    intent,
    category: options?.category,
    matchedProducts: options?.matchedProducts,
    wasAnswered: options?.wasAnswered ?? true,
  });

  return NextResponse.json({ reply });
}

/* -----------------------------------------
   ADMIN-MANAGED CHATBOT KNOWLEDGE
------------------------------------------ */

function getKnowledgeMatchScore(
  userQuestion: string,
  savedQuestion: string
): number {
  const userText = normalize(userQuestion);
  const savedText = normalize(savedQuestion);

  if (!userText || !savedText) return 0;

  if (userText === savedText) return 1;

  if (
    userText.includes(savedText) ||
    savedText.includes(userText)
  ) {
    return 0.95;
  }

  const ignoredWords = new Set([
    "the", "is", "are", "a", "an", "to", "of", "for",
    "in", "on", "and", "please", "can", "you", "do",
    "does", "what", "how", "much", "your", "royal",
    "bazar", "hai", "hain", "ka", "ki", "ke", "kya",
    "mujhe", "batao", "bataye",
  ]);

  const userWords = new Set(
    words(userText).filter((word) => !ignoredWords.has(word))
  );

  const savedWords = new Set(
    words(savedText).filter((word) => !ignoredWords.has(word))
  );

  if (userWords.size === 0 || savedWords.size === 0) return 0;

  let common = 0;

  for (const word of userWords) {
    if (savedWords.has(word)) common++;
  }

  return common / Math.max(userWords.size, savedWords.size);
}

async function getKnowledgeReply(
  text: string
): Promise<string | null> {
  try {
    const supabase = await createSupabaseServerClient();

    const { data, error } = await supabase
      .from("chatbot_knowledge")
      .select("id, question, answer, category, is_active")
      .eq("is_active", true)
      .limit(100);

    if (error) {
      console.error("[Chatbot Knowledge] Query error:", error.message);
      return null;
    }

    const entries = (data || []) as ChatbotKnowledge[];

    let bestMatch: ChatbotKnowledge | null = null;
    let bestScore = 0;

    for (const entry of entries) {
      if (!entry.question?.trim() || !entry.answer?.trim()) continue;

      const score = getKnowledgeMatchScore(text, entry.question);

      if (score > bestScore) {
        bestScore = score;
        bestMatch = entry;
      }
    }

    if (!bestMatch || bestScore < 0.65) return null;

    return bestMatch.answer;
  } catch (error) {
    console.error("[Chatbot Knowledge] Lookup error:", error);
    return null;
  }
}

/* -----------------------------------------
   CATEGORIES AND PRODUCT SEARCH
------------------------------------------ */

const categoryKeywords: Record<string, string[]> = {
  shoes: [
    "shoe", "shoes", "sneaker", "sneakers",
    "joota", "jootay", "joote", "footwear",
  ],
  watches: [
    "watch", "watches", "ghari", "ghariyan",
    "wristwatch",
  ],
  wallets: ["wallet", "wallets", "batua"],
  bags: ["bag", "bags", "backpack", "backpacks"],
  accessories: [
    "accessory", "accessories", "belt",
    "sunglasses", "bracelet",
  ],
  jewelry: [
    "jewelry", "jewellery", "jewel",
    "ring", "rings", "anguthi", "angothi",
  ],
  "men's fashion": [
    "shirt", "shirts", "clothes", "kapray",
    "fashion", "clothing",
  ],
};

const productWords = [
  "product", "products", "price", "prices", "cost",
  "watch", "watches", "shoe", "shoes",
  "sneaker", "sneakers", "wallet", "wallets",
  "bag", "bags", "backpack", "accessory",
  "accessories", "belt", "sunglasses", "bracelet",
  "shirt", "shirts", "fashion", "category",
  "categories", "catalog", "stock", "available",
  "availability", "buy", "purchase", "budget",
  "recommend", "recommendation", "best", "compare",
  "comparison", "options", "show me", "show",
  "description", "details", "detail", "tell me about",
  "kitne", "kitni", "kon se", "kaun se",
  "kya mil", "dikha", "dikhaye", "dikhado",
  "maujood", "jootay", "joote", "kapray",
  "kharid", "khareed", "samaan", "chahiye",
  "tafseel", "maloomat", "quantity",
  "ring", "rings", "jewelry", "jewellery",
  "anguthi", "angothi",
];

function getCategory(text: string): string | null {
  const tokens = words(text);

  for (const [category, keywords] of Object.entries(categoryKeywords)) {
    if (keywords.some((keyword) => tokens.includes(keyword))) {
      return category;
    }
  }

  return null;
}

/* -----------------------------------------
   AVAILABLE CATEGORY REQUEST
------------------------------------------ */

// Detect category-list questions separately from product-list questions.

function isAvailableCategoriesRequest(text: string): boolean {
  const asksForCategories = hasAny(text, [
    "available categories",
    "show categories",
    "show me categories",
    "list categories",
    "category list",
    "categories available",
    "which categories",
    "what categories",
    "kon si categories",
    "konsi categories",
    "available category",
    "categories dikhao",
    "category dikhao",
    "category batao",
    "categories batao",
    "all categories",
    "all available categories",
  ]);

  return asksForCategories;
}

/* -----------------------------------------
   LIVE CATEGORY SUGGESTIONS
------------------------------------------ */

const categoryLabels: Record<string, string> = {
  shoes: "Shoes",
  watches: "Watches",
  wallets: "Wallets",
  bags: "Bags",
  accessories: "Accessories",
  jewelry: "Jewelry",
  "men's fashion": "Men's Fashion",
};

function getAvailableCategories(products: Product[]): string[] {
  const available: string[] = [];

  for (const category of Object.keys(categoryKeywords)) {
    const hasProducts = products.some((product) =>
      productMatchesCategory(product, category)
    );

    if (hasProducts) {
      available.push(categoryLabels[category] || category);
    }
  }

  return available;
}

function getCategorySuggestionText(products: Product[]): string {
  const categories = getAvailableCategories(products);

  if (categories.length === 0) {
    return "Aap kisi specific product ka naam likh kar search kar sakte hain.";
  }

  return `Available categories: ${categories.join(", ")}.`;
}

function getAvailableCategoriesReply(products: Product[]): string {
  const categories = getAvailableCategories(products);

  if (categories.length === 0) {
    return (
      "Maazrat, is waqt catalog mein koi active product category available nahi hai.\n\n" +
      "Please kuch dair baad dobara try karein."
    );
  }

  return (
    "Royal Bazar mein is waqt ye product categories available hain:\n\n" +
    categories.map((category) => `• ${category}`).join("\n") +
    "\n\nAap kisi bhi category ka naam likhein, main us category ke active products, prices aur stock check karke dikha dunga. 😊"
  );
}

/* -----------------------------------------
   BUDGET
------------------------------------------ */

function getBudget(text: string): BudgetFilter | null {
  const patterns = [
    {
      regex: /(?:under|below|less than|less then|kam than|se kam|ke andar|andar)\s*(?:pkr|rs|rupees)?\s*(\d{3,7})/,
      inclusive: false,
    },
    {
      regex: /(?:up to|upto|maximum|max|budget(?: of)?|tak)\s*(?:pkr|rs|rupees)?\s*(\d{3,7})/,
      inclusive: true,
    },
    {
      regex: /(\d{3,7})\s*(?:pkr|rs|rupees)?\s*(?:se kam|kam se)/,
      inclusive: false,
    },
    {
      regex: /(\d{3,7})\s*(?:pkr|rs|rupees)?\s*(?:tak|maximum|max|ke andar)/,
      inclusive: true,
    },
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern.regex);

    if (match) {
      return {
        amount: Number(match[1]),
        inclusive: pattern.inclusive,
      };
    }
  }

  return null;
}

function sameBudget(
  first: BudgetFilter | null,
  second: BudgetFilter | null
): boolean {
  if (!first || !second) return first === second;

  return (
    first.amount === second.amount &&
    first.inclusive === second.inclusive
  );
}

function isShowMoreMessage(text: string): boolean {
  return (
    text === "next" ||
    hasAny(text, [
      "show more", "show me more", "more products",
      "more options", "aur dikhao", "aur dikhaye",
      "aur dikhado", "mazeed dikhao", "mazeed products",
      "next products", "aur products", "aur options",
      "kuch aur", "any more", "another option",
      "another product", "more shoes", "aur shoes",
      "aur sneakers", "aur watches", "aur wallets",
      "aur bags", "aur shirts", "baqi products",
      "remaining products",
    ])
  );
}

function isFollowUpMessage(text: string): boolean {
  return (
    isShowMoreMessage(text) ||
    getBudget(text) !== null ||
    hasAny(text, [
      "aur ", "also ", "same ", "those ", "these ",
      "un mein", "us mein", "in mein", "these ones",
      "those ones", "iska", "iski", "iske", "wale",
      "wali", "walay",
    ]) ||
    ["aur", "also", "same", "these", "those"].includes(text)
  );
}

/* -----------------------------------------
   GREETINGS AND GOODBYE
------------------------------------------ */

function isGreeting(text: string): boolean {
  return /^(hi|hii|hello|helloo|hey|salam|salaam|assalam|assalam o alaikum|assalamualaikum|aoa|walaikum assalam|wa alaikum assalam|good morning|good afternoon|good evening|morning|hey there)$/.test(
    text
  );
}

function isGoodbye(text: string): boolean {
  return /^(bye|goodbye|good bye|allah hafiz|allah hafiz ji|khuda hafiz|khuda hafiz ji|take care|see you|see you later|thank you bye|thanks bye|phir milenge|acha bye|ok bye)$/.test(
    text
  );
}

function getGreetingReply(text: string): string {
  if (hasAny(text, ["good morning", "morning"])) {
    return "Good morning! 😊 Welcome to Royal Bazar. Aaj aap kya explore karna chahenge?";
  }

  if (hasAny(text, ["good afternoon"])) {
    return "Good afternoon! 😊 Welcome to Royal Bazar. Main aapki shopping mein help karne ke liye yahan hoon.";
  }

  if (hasAny(text, ["good evening"])) {
    return "Good evening! 😊 Welcome to Royal Bazar. Aap products, prices ya orders ke baare mein pooch sakte hain.";
  }

  if (
    hasAny(text, [
      "assalam", "salam", "salaam", "aoa",
      "walaikum assalam", "wa alaikum assalam",
    ])
  ) {
    return "Wa-Alaikum-Assalam! 😊 Welcome to Royal Bazar. Aap products, prices, stock, sizes, comparison, recommendations, delivery, payment ya apne orders ke baare mein pooch sakte hain.";
  }

  return "Hello! 😊 Welcome to Royal Bazar. Main aapki shopping mein help kar sakta hoon. Aap products, prices, stock, sizes, delivery ya apne orders ke baare mein pooch sakte hain.";
}

function getGoodbyeReply(): string {
  return "Allah Hafiz! 😊 Royal Bazar visit karne ka shukriya. Umeed hai aapko apni pasand ki products mil gayi hongi. Aapka din acha guzre!";
}

/* -----------------------------------------
   GENERAL INTENTS
------------------------------------------ */

function isCompareRequest(text: string): boolean {
  return hasAny(text, [
    "compare", "comparison", "difference between",
    "compare these", "compare both", "muqabla",
    "farq batao", "dono ka farq",
  ]);
}

function isRecommendationRequest(text: string): boolean {
  return hasAny(text, [
    "best", "recommend", "recommendation", "suggest",
    "which one", "which is better", "acha konsa",
    "behtar konsa", "best option", "konsa acha",
  ]);
}

function isAmbiguousProductQuestion(text: string): boolean {
  const asksPrice = hasAny(text, [
    "price", "price kya", "kitne ka", "kitni ki",
    "qeemat", "keemat", "cost",
  ]);

  const refersToUnknownProduct = hasAny(text, [
    "iska", "iski", "iske", "ye", "yeh",
    "this", "that", "it", "its", "uski", "uska",
  ]);

  const hasNamedCategory = getCategory(text) !== null;

  return (
    asksPrice &&
    refersToUnknownProduct &&
    !hasNamedCategory &&
    !hasAny(text, ["compare", "products"])
  );
}

/* -----------------------------------------
   ORDER ASSISTANCE
------------------------------------------ */

function isOrderAssistanceRequest(text: string): boolean {
  return hasAny(text, [
    "my orders", "my order", "view orders",
    "view my orders", "show orders", "show my order",
    "show my orders", "order history", "purchase history",
    "check my order", "check order", "check my orders",
    "order status", "my order status", "track my order",
    "track order", "order tracking", "where is my order",
    "where is my parcel", "order details",
    "details of my order", "show details of",
    "mera order", "mere orders", "mera parcel",
    "order number", "order", "rb ", "parcel kahan",
    "order kahan", "my purchases", "orders dikhao",
    "order dikhao", "orders check", "order check",
  ]);
}

function isListOrdersRequest(text: string): boolean {
  return hasAny(text, [
    "my orders", "show orders", "show my orders",
    "view orders", "view my orders", "order history",
    "purchase history", "my purchases", "orders dikhao",
    "mere orders",
  ]);
}

function getOrderReference(text: string): string | null {
  const match = text.match(/\bRB[\s-]*([A-Z0-9]+)\b/i);

  return match ? `RB-${match[1].toUpperCase()}` : null;
}

function formatDate(date: string): string {
  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "Date unavailable";
  }

  return parsed.toLocaleDateString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getOrderStatusDescription(status: string | null): string {
  switch (normalize(status || "")) {
    case "pending":
    case "order placed":
      return "Pending — Aapka order receive ho gaya hai aur confirmation ka wait kar raha hai.";
    case "confirmed":
      return "Confirmed — Royal Bazar ne aapka order confirm kar diya hai.";
    case "processing":
      return "Processing — Aapka order prepare kiya ja raha hai.";
    case "shipped":
      return "Shipped — Aapka parcel courier ko hand over kar diya gaya hai.";
    case "delivered":
      return "Delivered — Order delivered show ho raha hai.";
    case "cancelled":
      return "Cancelled — Order cancel show ho raha hai. Agar help chahiye to support se contact karein.";
    default:
      return `Current status: ${status || "Not available"}. Mazeed information ke liye ${SUPPORT_EMAIL} par contact karein.`;
  }
}

function getOrderStatusHelpReply(text: string): string | null {
  const asksMeaning =
    hasAny(text, [
      "what does", "what is", "meaning", "means",
      "explain", "status ka matlab", "matlab kya",
      "samjhao", "statuses", "status meanings",
    ]) &&
    hasAny(text, [
      "pending", "confirmed", "processing",
      "shipped", "delivered", "cancelled", "status",
    ]);

  if (!asksMeaning) return null;

  return (
    "Royal Bazar order statuses ka matlab:\n\n" +
    "• Pending — Order receive ho gaya hai aur confirmation ka wait hai.\n" +
    "• Confirmed — Order confirm ho chuka hai.\n" +
    "• Processing — Order prepare kiya ja raha hai.\n" +
    "• Shipped — Parcel courier ko hand over kar diya gaya hai.\n" +
    "• Delivered — Parcel delivered show ho raha hai.\n" +
    "• Cancelled — Order cancel ho chuka hai.\n\n" +
    `Apna personal order status check karne ke liye: ${getOrdersUrl()}`
  );
}

function formatOrderDetails(order: CustomerOrder): string {
  const orderNumber = order.order_number || `RB-${order.id}`;

  const itemLines = (order.order_items || [])
    .slice(0, 10)
    .map((item) => {
      const name = item.product_name || "Product";
      const quantity = Number(item.quantity || 0);
      const size = item.size ? ` | Size: ${item.size}` : "";
      const lineTotal =
        item.line_total !== null
          ? formatPrice(Number(item.line_total))
          : "Price unavailable";

      return `• ${name} — Qty: ${quantity}${size}\n  Item total: ${lineTotal}`;
    });

  return (
    `Order #${orderNumber}\n` +
    `Date: ${formatDate(order.created_at)}\n` +
    `Status: ${getOrderStatusDescription(order.order_status)}\n\n` +
    `Items:\n${itemLines.length ? itemLines.join("\n") : "Order items information unavailable."}\n\n` +
    `Subtotal: ${order.subtotal !== null ? formatPrice(Number(order.subtotal)) : "Not available"}\n` +
    `Delivery fee: ${order.delivery_charge !== null ? formatPrice(Number(order.delivery_charge)) : "Not available"}\n` +
    `Total: ${order.total !== null ? formatPrice(Number(order.total)) : "Not available"}\n` +
    `Payment method: ${order.payment_method || "Not specified"}\n` +
    `Payment status: ${order.payment_status || "Not available"}`
  );
}

function formatRecentOrderList(
  orders: CustomerOrder[],
  includeTotal: boolean
): string {
  return orders.map((order) => {
    let line =
      `• Order #${order.order_number || `RB-${order.id}`}\n` +
      `  Date: ${formatDate(order.created_at)}\n` +
      `  Status: ${order.order_status || "Not available"}`;

    if (includeTotal) {
      line += `\n  Total: ${
        order.total !== null
          ? formatPrice(Number(order.total))
          : "Not available"
      }`;
    }

    return line;
  }).join("\n\n");
}

async function getCustomerOrderReply(
  message: string,
  normalizedText: string
): Promise<string> {
  const supabase = await createSupabaseServerClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return (
      "Apne orders aur unka status dekhne ke liye pehle Royal Bazar account mein login karein.\n\n" +
      `Login: ${getLoginUrl()}\n\n` +
      "Login ke baad aap apne orders aur unki details yahan dekh sakenge."
    );
  }

  const { data, error } = await supabase
    .from("orders")
    .select(
      "id, order_number, order_status, payment_method, payment_status, subtotal, delivery_charge, total, created_at, order_items(id, product_name, unit_price, quantity, line_total, size)"
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    console.error("[Chatbot] Customer orders query error:", error);

    return (
      "Maazrat, abhi aapke orders access nahi ho rahe. Please My Orders page dobara check karein ya support se contact karein:\n\n" +
      `${getOrdersUrl()}\n${SUPPORT_EMAIL}`
    );
  }

  const orders = (data || []) as CustomerOrder[];

  if (orders.length === 0) {
    return (
      "Aapke account mein abhi koi order nahi mila.\n\n" +
      `My Orders: ${getOrdersUrl()}`
    );
  }

  const reference = getOrderReference(message);

  if (reference) {
    const selectedOrder = orders.find((order) => {
      const savedReference = order.order_number || `RB-${order.id}`;

      return normalize(savedReference) === normalize(reference);
    });

    if (!selectedOrder) {
      return (
        `Aapke logged-in account mein order ${reference} nahi mila.\n\n` +
        "Please order number dobara check karein. Privacy ke liye chatbot sirf isi logged-in account ke orders ki information show kar sakta hai."
      );
    }

    return (
      "Aapke order ki details:\n\n" +
      formatOrderDetails(selectedOrder) +
      `\n\nAgar is order ke hawale se help chahiye to ${SUPPORT_EMAIL} par order number ke saath email karein.\n\n` +
      `My Orders: ${getOrdersUrl()}`
    );
  }

  if (isListOrdersRequest(normalizedText)) {
    return (
      "Aapke account ke recent orders:\n\n" +
      formatRecentOrderList(orders.slice(0, 5), true) +
      "\n\nKisi specific order ki details ke liye uska complete order number likhein.\n" +
      "Example: RB-8C483BE22A\n\n" +
      `My Orders page: ${getOrdersUrl()}`
    );
  }

  if (orders.length === 1) {
    return (
      "Aapke latest order ka status:\n\n" +
      formatOrderDetails(orders[0]) +
      `\n\nMy Orders: ${getOrdersUrl()}`
    );
  }

  return (
    "Aapke account mein multiple orders hain. Kis order ka status check karna hai?\n\n" +
    formatRecentOrderList(orders.slice(0, 5), false) +
    "\n\nPlease jis order ka status chahiye uska complete order number bhejein, example: RB-8C483BE22A\n\n" +
    `My Orders: ${getOrdersUrl()}`
  );
}

/* -----------------------------------------
   STORE FAQS
------------------------------------------ */

function getFaqReply(text: string): string | null {
  if (
    hasAny(text, [
      "tomorrow delivery", "delivery tomorrow",
      "deliver tomorrow", "next day delivery",
      "next-day delivery", "next day",
      "kal delivery", "kal tak deliver",
      "kal tak parcel", "guarantee delivery",
      "guaranteed delivery", "delivery guarantee",
      "guarantee tomorrow",
    ])
  ) {
    return (
      "Royal Bazar next-day ya kal tak delivery ki guarantee nahi deta.\n\n" +
      "Delivery aapki location, order processing aur courier availability par depend karti hai. Exact estimate ke liye apna area aur order details ke saath support se contact karein:\n\n" +
      SUPPORT_EMAIL
    );
  }

  if (
    hasAny(text, [
      "delivery charge", "delivery fee", "shipping fee",
      "delivery cost", "delivery charges", "delivery kitni",
      "delivery ke charges", "shipping charges",
      "delivery ka charge", "how much is delivery",
      "how much delivery", "delivery price",
    ])
  ) {
    return (
      `Royal Bazar ki delivery fee ${formatPrice(DELIVERY_FEE)} per complete order hai.\n\n` +
      `Aap ek order mein jitni bhi products add karein, delivery fee sirf ${formatPrice(DELIVERY_FEE)} hogi — har product par alag delivery fee nahi lagegi.`
    );
  }

  if (
    hasAny(text, [
      "cod", "cash on delivery", "cash payment",
      "payment method", "payment options",
      "how can i pay", "payment kaise", "payment",
      "online payment", "pay on delivery",
      "payment at delivery",
    ])
  ) {
    return (
      "Royal Bazar par Cash on Delivery (COD) available hai.\n\n" +
      "Checkout par delivery details enter karke order place karein. Payment parcel receive karte waqt courier ko ki ja sakti hai.\n\n" +
      `Delivery fee ${formatPrice(DELIVERY_FEE)} per complete order hai.`
    );
  }

  if (
    hasAny(text, [
      "delivery time", "delivery kitne din",
      "delivery mein kitne din", "when will it arrive",
      "how long does delivery", "how long will delivery",
      "how long", "kitne din", "kab tak milega",
      "delivery kab", "parcel kab", "arrival time",
    ])
  ) {
    return (
      "Delivery time aapki location, order processing aur courier availability par depend karta hai.\n\n" +
      `Royal Bazar chatbot fixed delivery date ya exact number of days confirm nahi kar sakta. Estimated delivery time ke liye ${SUPPORT_EMAIL} par contact karein.`
    );
  }

  if (
    hasAny(text, [
      "return policy", "return my product",
      "return product", "return an item",
      "return item", "return", "returns",
      "exchange policy", "exchange my product",
      "exchange product", "exchange",
      "refund policy", "refund my money",
      "refund", "wapas", "tabdeel",
      "replace product", "replacement",
    ])
  ) {
    return (
      `Return, exchange ya replacement request ke liye apna order number, product details aur request ki wajah ${SUPPORT_EMAIL} par email karein.\n\n` +
      "Har request applicable store policy ke mutabiq review hogi. Product eligibility, time limit aur refund conditions ki confirmation support team se lein. Chatbot automatic approval confirm nahi kar sakta."
    );
  }

  if (
    hasAny(text, [
      "damaged", "damage", "wrong product",
      "incorrect item", "wrong item", "broken",
      "defective", "faulty", "kharab",
      "galat product", "galat item", "toota hua",
    ])
  ) {
    return (
      "Humein afsos hai agar aapko damaged ya wrong product receive hua hai.\n\n" +
      `Please ye details ${SUPPORT_EMAIL} par email karein:\n\n` +
      "1. Order number.\n" +
      "2. Product ka naam.\n" +
      "3. Maslay ki short description.\n" +
      "4. Product aur packaging ki clear photos.\n\n" +
      "Support team aapki complaint review karegi aur next steps batayegi."
    );
  }

  if (
    hasAny(text, [
      "cancel order", "cancel my order",
      "cancel the order", "cancellation",
      "order cancel", "cancel karna",
      "i want to cancel", "how can i cancel",
      "how to cancel", "cancel my purchase",
    ])
  ) {
    return (
      `Order cancellation ke liye jald se jald ${SUPPORT_EMAIL} par email karein.\n\n` +
      "Email mein order number aur cancellation request mention karein. Cancellation processing ya dispatch status par depend kar sakti hai. Chatbot order directly cancel nahi kar sakta."
    );
  }

  if (
    hasAny(text, [
      "change address", "wrong address",
      "address change", "address update",
      "update my address", "change my address",
      "delivery address", "address badal",
      "address ghalat", "address galat",
      "edit address", "correct address",
    ])
  ) {
    return (
      `Delivery address change ya correct karwane ke liye jald se jald ${SUPPORT_EMAIL} par email karein.\n\n` +
      "Email mein order number aur correct complete address share karein. Dispatch ke baad address change mumkin na ho, is liye support se foran contact karein."
    );
  }

  if (
    hasAny(text, [
      "delivery area", "deliver to", "deliver in",
      "deliver all over", "delivery all over pakistan",
      "pakistan wide", "pakistan-wide",
      "pakistan delivery", "which cities", "all cities",
      "everywhere in pakistan", "delivery pakistan",
      "do you deliver", "deliver pakistan",
    ])
  ) {
    return (
      "Royal Bazar Pakistan-wide delivery offer karta hai.\n\n" +
      "Delivery availability aapke area aur courier service par depend kar sakti hai. Apne area ki confirmation ke liye support se contact karein.\n\n" +
      `Delivery fee ${formatPrice(DELIVERY_FEE)} per complete order hai.`
    );
  }

  if (
    hasAny(text, [
      "contact", "support email", "email address",
      "customer service", "contact number",
      "phone number", "customer support",
      "help email", "how can i contact",
      "how to contact", "support team",
      "email", "rabta", "madad",
    ])
  ) {
    return (
      "Aap Royal Bazar customer support se is email par contact kar sakte hain:\n\n" +
      `${SUPPORT_EMAIL}\n\n` +
      "Email mein apna order number aur issue ki details mention karein. Phone contact number abhi available nahi hai."
    );
  }

  if (
    hasAny(text, [
      "size", "sizes", "measurement",
      "shirt size", "shoe size",
      "size guide", "size chart", "mera size",
    ])
  ) {
    return (
      "Royal Bazar ka size guide:\n\n" +
      "• Men's Fashion / Shirts: S, M, L, XL, XXL\n" +
      "• Shoes: 40, 41, 42, 43, 44, 45\n" +
      "• Baqi categories: One Size (jahan product page par applicable ho).\n\n" +
      "Product page par us product ke available size options select karein."
    );
  }

  return null;
}

/* -----------------------------------------
   SHOPPING NAVIGATION
------------------------------------------ */

function getShoppingNavigationReply(text: string): string | null {
  if (
    hasAny(text, [
      "wishlist", "saved products", "saved items",
      "my favorites", "favourites", "favourites list",
    ])
  ) {
    return (
      `Aap apni saved products Wishlist page par dekh sakte hain:\n${getWishlistUrl()}\n\n` +
      "Product detail page par heart icon select karke product wishlist mein add karein."
    );
  }

  if (
    hasAny(text, [
      "checkout", "place order", "how to order",
      "order kaise", "order place", "payment karna",
    ])
  ) {
    return (
      "Order place karne ke liye ye steps follow karein:\n\n" +
      "1. Products cart mein add karein.\n" +
      "2. Cart mein quantity aur total check karein.\n" +
      "3. Checkout page open karein.\n" +
      "4. Delivery details enter karke order submit karein.\n\n" +
      `Cart: ${getCartUrl()}\nCheckout: ${getCheckoutUrl()}\n\n` +
      `Delivery fee ${formatPrice(DELIVERY_FEE)} per complete order hai. COD payment parcel receive karte waqt ki ja sakti hai.`
    );
  }

  if (
    hasAny(text, [
      "my cart", "open cart", "view cart",
      "shopping cart", "cart dikhao", "cart open",
    ])
  ) {
    return (
      `Aap apna shopping cart yahan open kar sakte hain:\n${getCartUrl()}\n\n` +
      "Cart mein quantity aur stock check karne ke baad Checkout par ja sakte hain."
    );
  }

  if (
    hasAny(text, [
      "add to cart", "add in cart",
      "cart mein add", "cart me add",
      "cart mein dalo", "cart me dalo",
    ])
  ) {
    return (
      "Product ko cart mein add karne ke liye pehle uska product page open karein. Wahan required size select karein aur Add to Cart button press karein.\n\n" +
      `Cart: ${getCartUrl()}\n\n` +
      "Aap mujhe product ka naam bata dein, main uska direct product link de sakta hoon."
    );
  }

  return null;
}

/* -----------------------------------------
   CONVERSATION CONTEXT
------------------------------------------ */

function extractDisplayedProductNames(text: string): string[] {
  const names: string[] = [];
  const pattern = /^[•]\s*(.*?)\s+—\s+PKR\s*[\d,]+/gm;

  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    const name = normalize(match[1]);

    if (name) names.push(name);
  }

  return names;
}

function getConversationContext(
  history: ChatHistoryItem[]
): ConversationContext {
  const context: ConversationContext = {
    category: null,
    budget: null,
    shownProductNames: [],
  };

  for (const item of history) {
    const previousText = normalize(item.text);

    if (item.role === "user") {
      if (
        getFaqReply(previousText) ||
        getShoppingNavigationReply(previousText) ||
        isOrderAssistanceRequest(previousText) ||
        isGreeting(previousText) ||
        isGoodbye(previousText) ||
        isAvailableCategoriesRequest(previousText)
      ) {
        context.category = null;
        context.budget = null;
        context.shownProductNames = [];
        continue;
      }

      const category = getCategory(previousText);
      const budget = getBudget(previousText);
      const showMore = isShowMoreMessage(previousText);
      const followUp = isFollowUpMessage(previousText);

      if (category) {
        const categoryChanged = context.category !== category;

        if (categoryChanged || !showMore) {
          context.budget = null;
          context.shownProductNames = [];
        }

        context.category = category;
      }

      if (budget) {
        const budgetChanged = !sameBudget(context.budget, budget);

        if (budgetChanged || !showMore) {
          context.shownProductNames = [];
        }

        context.budget = budget;
      }

      if (category || budget) continue;
      if (showMore) continue;

      if (hasAny(previousText, productWords)) {
        if (!followUp) {
          context.category = null;
          context.budget = null;
          context.shownProductNames = [];
        }

        continue;
      }

      if (!followUp) {
        context.category = null;
        context.budget = null;
        context.shownProductNames = [];
      }
    } else {
      context.shownProductNames.push(
        ...extractDisplayedProductNames(item.text)
      );
    }
  }

  context.shownProductNames = [
    ...new Set(context.shownProductNames),
  ];

  return context;
}

/* -----------------------------------------
   PRODUCT MATCHING
------------------------------------------ */

function productMatchesCategory(
  product: Product,
  category: string | null
): boolean {
  if (!category) return true;

  const productCategory = normalize(product.category || "");
  const productName = normalize(product.name || "");

  switch (category) {
    case "shoes":
      return (
        productCategory.includes("shoe") ||
        productCategory.includes("footwear") ||
        productName.includes("shoe") ||
        productName.includes("sneaker")
      );

    case "watches":
      return (
        productCategory.includes("watch") ||
        productName.includes("watch")
      );

    case "wallets":
      return (
        productCategory.includes("wallet") ||
        productName.includes("wallet")
      );

    case "bags":
      return (
        productCategory.includes("bag") ||
        productCategory.includes("backpack") ||
        productName.includes("bag") ||
        productName.includes("backpack")
      );

    case "accessories":
      return (
        productCategory.includes("accessor") ||
        ["belt", "sunglasses", "bracelet"].some(
          (word) =>
            productCategory.includes(word) ||
            productName.includes(word)
        )
      );

    case "jewelry":
      return (
        productCategory.includes("jewel") ||
        productCategory.includes("jewelry") ||
        productCategory.includes("jewellery") ||
        productName.includes("ring") ||
        productName.includes("jewel")
      );

    case "men's fashion":
      return (
        productCategory.includes("men") ||
        productCategory.includes("fashion") ||
        productName.includes("shirt") ||
        productName.includes("clothes")
      );

    default:
      return productCategory.includes(category);
  }
}

function getNamedProductMatches(
  products: Product[],
  text: string
): Product[] | null {
  const exactMatches = products.filter((product) =>
    productNameMatchesQuestion(product.name, text)
  );

  return exactMatches.length > 0 ? exactMatches : null;
}

function compareProducts(products: Product[]): string {
  if (products.length < 2) {
    return (
      "Comparison ke liye mujhe kam az kam 2 product names chahiye.\n\n" +
      "Example: Compare Classic White Sneakers and Premium Casual Sneakers."
    );
  }

  const lines = products.slice(0, 5).map((product) => {
    const stock =
      typeof product.stock === "number"
        ? product.stock > 0
          ? `${product.stock} available`
          : "Out of stock"
        : "Stock information unavailable";

    return (
      `• ${product.name} — ${formatPrice(Number(product.price))}` +
      `\n  Category: ${product.category || "Not specified"}` +
      `\n  Stock: ${stock}` +
      `\n  Product page: ${getProductPageUrl(product.id)}`
    );
  });

  return (
    "Aapke selected products ka comparison:\n\n" +
    lines.join("\n\n") +
    "\n\nComparison actual catalog price aur stock par based hai."
  );
}

function getRecommendationOrder(products: Product[]): Product[] {
  return [...products].sort((a, b) => {
    const aStock = typeof a.stock === "number" && a.stock > 0 ? 1 : 0;
    const bStock = typeof b.stock === "number" && b.stock > 0 ? 1 : 0;

    if (aStock !== bStock) return bStock - aStock;

    const aBadge = normalize(a.badge || "");
    const bBadge = normalize(b.badge || "");

    const aFeatured =
      aBadge.includes("featured") || aBadge.includes("popular") ? 1 : 0;
    const bFeatured =
      bBadge.includes("featured") || bBadge.includes("popular") ? 1 : 0;

    if (aFeatured !== bFeatured) return bFeatured - aFeatured;

    return Number(a.price) - Number(b.price);
  });
}

/* -----------------------------------------
   CONTEXTUAL SUGGESTIONS
------------------------------------------ */

function getContextualSuggestion(
  category: string | null,
  budget: BudgetFilter | null,
  products: Product[]
): string {
  const availableCategories = getAvailableCategories(products);

  if (category && budget) {
    return (
      `\n\nAap chahein to isi ${category} category mein doosra budget bhi try kar sakte hain, ya kisi product ka stock aur description pooch sakte hain.`
    );
  }

  if (category) {
    return (
      `\n\nAap chahein to ${category} ke products ka budget bata dein, jaise "under 5000". Ya kisi product ki price, stock aur description pooch sakte hain.`
    );
  }

  if (budget) {
    return (
      `\n\nAap is budget mein available categories bhi explore kar sakte hain: ${availableCategories.length ? availableCategories.join(", ") : "koi matching category abhi available nahi hai"}.`
    );
  }

  return (
    "\n\nAap kisi category ka naam, budget ya product ka naam bata sakte hain. Main actual catalog se matching products check karunga."
  );
}

/* -----------------------------------------
   PRODUCT RESPONSE
------------------------------------------ */

function getProductReply(
  products: Product[],
  text: string,
  category: string | null,
  budget: BudgetFilter | null,
  shownProductNames: string[],
  excludeShownProducts: boolean
): string {
  const shownNames = new Set(shownProductNames);

  const stockAsked = hasAny(text, [
    "stock", "available", "availability",
    "in stock", "out of stock", "maujood",
    "available hai", "kitne available",
    "quantity", "kitni quantity",
  ]);

  const descriptionAsked = hasAny(text, [
    "description", "details", "detail",
    "tell me about", "describe",
    "what is this", "is product ke bare",
    "product ke bare", "tafseel", "maloomat",
    "kya khas", "features",
  ]);

  const compareAsked = isCompareRequest(text);
  const recommendAsked = isRecommendationRequest(text);
  const namedProducts = getNamedProductMatches(products, text);

  if (compareAsked) {
    return compareProducts(namedProducts || []);
  }

  const sourceProducts = namedProducts || products;

  let allMatches = sourceProducts.filter((product) => {
    if (
      !namedProducts &&
      !productMatchesCategory(product, category)
    ) {
      return false;
    }

    if (budget !== null) {
      const price = Number(product.price);

      if (
        budget.inclusive
          ? price > budget.amount
          : price >= budget.amount
      ) {
        return false;
      }
    }

    return true;
  });

  if (recommendAsked) {
    allMatches = getRecommendationOrder(allMatches);
  }

  const matches = excludeShownProducts
    ? allMatches.filter(
        (product) => !shownNames.has(normalize(product.name))
      )
    : allMatches;

  if (matches.length === 0) {
    if (excludeShownProducts && allMatches.length > 0) {
      const filterDescription = [
        category ? `${category} category` : null,
        budget
          ? `${budget.inclusive ? "up to" : "under"} ${formatPrice(budget.amount)}`
          : null,
      ]
        .filter(Boolean)
        .join(" aur ");

      return (
        `Aap ${filterDescription || "is search"} ke tamam matching active products pehle hi dekh chuke hain. 😊\n\n` +
        "Is filter mein abhi aur products available nahi hain.\n\n" +
        getCategorySuggestionText(products) +
        "\n\nAap doosra budget ya in available categories mein se koi category try kar sakte hain."
      );
    }

    if (category && budget !== null) {
      return (
        `Mujhe ${category} category mein ${budget.inclusive ? "up to" : "under"} ${formatPrice(budget.amount)} koi matching active product nahi mila.\n\n` +
        "Aap budget change karke ya doosri available category try kar sakte hain.\n\n" +
        getCategorySuggestionText(products)
      );
    }

    if (category) {
      return (
        `Mujhe ${category} category mein koi matching active product nahi mila.\n\n` +
        getCategorySuggestionText(products)
      );
    }

    if (budget !== null) {
      return (
        `Mujhe ${budget.inclusive ? "up to" : "under"} ${formatPrice(budget.amount)} koi matching active product nahi mila.\n\n` +
        "Aap apna budget change karke try kar sakte hain.\n\n" +
        getCategorySuggestionText(products)
      );
    }

    return (
      "Mujhe aapki request ke mutabiq koi matching active product nahi mila.\n\n" +
      "Please product ka naam ya category thori aur detail se batayein.\n\n" +
      getCategorySuggestionText(products)
    );
  }

  const page = matches.slice(0, PAGE_SIZE);

  const lines = page.map((product) => {
    let line =
      `• ${product.name} — ${formatPrice(Number(product.price))}`;

    if (product.category) {
      line += ` (${product.category})`;
    }

    if (stockAsked || recommendAsked) {
      if (typeof product.stock === "number") {
        line +=
          product.stock > 0
            ? ` — Stock: ${product.stock} available`
            : " — Currently out of stock";
      } else {
        line += " — Stock information is not available in the catalog";
      }
    }

    if (descriptionAsked) {
      const description = product.description?.trim();

      line += description
        ? `\n  Description: ${description.slice(0, 500)}`
        : "\n  Description: Is product ki description abhi available nahi hai.";
    }

    if (product.badge) {
      line += ` — ${product.badge}`;
    }

    line += `\n  Product page: ${getProductPageUrl(product.id)}`;

    return line;
  });

  let reply = recommendAsked
    ? "Royal Bazar catalog ke mutabiq aapke liye matching recommendations:\n\n"
    : "Royal Bazar ke matching active products:\n\n";

  reply += lines.join("\n\n");

  if (recommendAsked) {
    reply +=
      "\n\nRecommendations available stock, Featured/Popular badge aur lower price ko dekh kar arrange ki gayi hain. Yeh customer ratings ya independent quality testing par based ranking nahi hai.";
  }

  if (matches.length > page.length) {
    reply +=
      "\n\nAur products dekhne ke liye 'Aur dikhao' ya 'Show me more' likhein.";
  } else {
    reply +=
      "\n\nYe is search ke tamam matching active products hain.";
  }

  if (
    hasAny(text, [
      "cart", "add", "buy", "purchase",
      "kharid", "khareed",
    ])
  ) {
    reply +=
      `\n\nProduct page par size select karke Add to Cart press karein. Cart: ${getCartUrl()}`;
  }

  if (hasAny(text, ["wishlist", "save", "favorite", "favourite"])) {
    reply += `\n\nWishlist: ${getWishlistUrl()}`;
  }

  reply += getContextualSuggestion(category, budget, products);

  return reply;
}

/* -----------------------------------------
   HONEST FALLBACK
------------------------------------------ */

function getUnknownReply(): string {
  return (
    "Maazrat! Main aapka sawal poori tarah samajh nahi saka. 😊\n\n" +
    "Main Royal Bazar ke available catalog aur store information ki madad se ye cheezein check kar sakta hoon:\n\n" +
    "• Products, prices aur stock\n" +
    "• Product descriptions aur sizes\n" +
    "• Product comparison aur recommendations\n" +
    "• Cart, wishlist aur checkout\n" +
    "• Delivery charges aur store policies\n" +
    "• Aapke apne orders aur unka status\n\n" +
    "Please apna sawal thora aur clear likhein. Agar aap kisi product ke baare mein pooch rahe hain to uska naam bhi bata dein."
  );
}

/* -----------------------------------------
   API POST HANDLER
------------------------------------------ */

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const message = body.message;
    const history = body.history ?? [];

    if (
      typeof message !== "string" ||
      !message.trim() ||
      message.length > 2000
    ) {
      return NextResponse.json(
        { error: "Please enter a valid message." },
        { status: 400 }
      );
    }

    if (
      !Array.isArray(history) ||
      history.length > MAX_HISTORY ||
      history.some(
        (item: ChatHistoryItem) =>
          !item ||
          !["user", "assistant"].includes(item.role) ||
          typeof item.text !== "string" ||
          item.text.length > 2000
      )
    ) {
      return NextResponse.json(
        { error: "Invalid conversation history." },
        { status: 400 }
      );
    }

    const text = normalize(message);

    if (isGreeting(text)) {
      return NextResponse.json({
        reply: getGreetingReply(text),
      });
    }

    if (isGoodbye(text)) {
      return NextResponse.json({
        reply: getGoodbyeReply(),
      });
    }

    const statusHelp = getOrderStatusHelpReply(text);

    if (statusHelp) {
      return replyWithAnalytics(
        statusHelp,
        message,
        "order_status_help"
      );
    }

    if (isOrderAssistanceRequest(text)) {
      const reply = await getCustomerOrderReply(message, text);

      return NextResponse.json({ reply });
    }

    const navigationReply = getShoppingNavigationReply(text);

    if (navigationReply) {
      return replyWithAnalytics(
        navigationReply,
        message,
        "shopping_navigation"
      );
    }

    const possibleProductQuestion =
      getCategory(text) !== null ||
      getBudget(text) !== null ||
      hasAny(text, productWords) ||
      isShowMoreMessage(text) ||
      isAvailableCategoriesRequest(text);

    if (!possibleProductQuestion) {
      const knowledgeReply = await getKnowledgeReply(text);

      if (knowledgeReply) {
        return replyWithAnalytics(
          knowledgeReply,
          message,
          "custom_knowledge"
        );
      }
    }

    const faqReply = getFaqReply(text);

    if (faqReply) {
      return replyWithAnalytics(
        faqReply,
        message,
        "store_faq"
      );
    }

    if (isAmbiguousProductQuestion(text)) {
      const reply =
        "Aap kis product ki price maloom karna chahte hain? 😊\n\nPlease product ka naam likhein, jaise shirt, sneakers, ring, watch ya wallet. Main catalog se uski actual price check karunga.";

      return replyWithAnalytics(
        reply,
        message,
        "product_clarification",
        { wasAnswered: false }
      );
    }

    const previousContext = getConversationContext(
      history as ChatHistoryItem[]
    );

    const currentCategory = getCategory(text);
    const currentBudget = getBudget(text);
    const showMore = isShowMoreMessage(text);
    const followUp = isFollowUpMessage(text);
    const categoriesRequest = isAvailableCategoriesRequest(text);

    const category =
      currentCategory ||
      (followUp ? previousContext.category : null);

    const categoryChanged =
      currentCategory !== null &&
      currentCategory !== previousContext.category;

    const budget =
      currentBudget ||
      (categoryChanged
        ? null
        : followUp
          ? previousContext.budget
          : null);

    const budgetChanged =
      currentBudget !== null &&
      !sameBudget(currentBudget, previousContext.budget);

    const excludeShownProducts =
      showMore && !categoryChanged && !budgetChanged;

    if (showMore && !category && budget === null) {
      const reply =
        "Aap kis category ke aur products dekhna chahte hain? 😊\n\nAap kisi available category ya specific product ka naam likh dein. Main actual catalog check karunga.";

      return replyWithAnalytics(
        reply,
        message,
        "product_clarification",
        { wasAnswered: false }
      );
    }

    const needsProducts =
      categoriesRequest ||
      category !== null ||
      currentBudget !== null ||
      budget !== null ||
      hasAny(text, productWords) ||
      showMore;

    if (!needsProducts) {
      return replyWithAnalytics(
        getUnknownReply(),
        message,
        "unknown",
        { wasAnswered: false }
      );
    }

    const supabase = await createSupabaseServerClient();

    const { data, error } = await supabase
      .from("products")
      .select(
        "id, name, category, price, description, badge, stock"
      )
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .order("id", { ascending: true })
      .limit(200);

    if (error) {
      console.error("[Chatbot] Supabase error:", error);

      return NextResponse.json(
        {
          error:
            "Product catalog abhi access nahi ho raha. Please dobara try karein.",
        },
        { status: 503 }
      );
    }

    const products = (data || []) as Product[];

    // NEW: Category-list requests return actual active categories only.
    if (categoriesRequest) {
      const reply = getAvailableCategoriesReply(products);

      return replyWithAnalytics(
        reply,
        message,
        "available_categories",
        {
          matchedProducts: [],
          wasAnswered: products.length > 0,
        }
      );
    }

    const reply = getProductReply(
      products,
      text,
      category,
      budget,
      previousContext.shownProductNames,
      excludeShownProducts
    );

    const namedMatches = getNamedProductMatches(products, text);

    const matchedProducts = (
      namedMatches ||
      products.filter((product) => {
        if (!productMatchesCategory(product, category)) {
          return false;
        }

        if (budget !== null) {
          const price = Number(product.price);

          if (
            budget.inclusive
              ? price > budget.amount
              : price >= budget.amount
          ) {
            return false;
          }
        }

        return true;
      })
    ).slice(0, 10).map((product) => product.name);

    const hasProductResults =
      matchedProducts.length > 0 &&
      !reply.toLowerCase().includes(
        "koi matching active product nahi mila"
      );

    return replyWithAnalytics(
      reply,
      message,
      isCompareRequest(text)
        ? "product_comparison"
        : isRecommendationRequest(text)
          ? "product_recommendation"
          : "product_search",
      {
        category,
        matchedProducts,
        wasAnswered: hasProductResults,
      }
    );
  } catch (error) {
    console.error("[Chatbot] Request error:", error);

    return NextResponse.json(
      {
        error:
          "Sorry, assistant temporarily unavailable hai. Please dobara try karein.",
      },
      { status: 500 }
    );
  }
}
