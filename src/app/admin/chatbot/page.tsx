
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Bot,
  MessageSquare,
  CircleHelp,
  CheckCircle,
  Search,
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  X,
  Save,
  TrendingUp,
  Package,
} from "lucide-react";
import "./chatbot.css";

type Knowledge = {
  id: number;
  question: string;
  answer: string;
  category: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

type QueryLog = {
  id: number;
  question: string;
  intent: string;
  category: string | null;
  was_answered: boolean;
  created_at: string;
};

type Analytics = {
  totalQueries: number;
  unansweredCount: number;
  answeredCount: number;
  topQuestions: { question: string; count: number }[];
  popularCategories: { category: string; count: number }[];
  popularProducts: { product: string; count: number }[];
  dailyQueries: { date: string; count: number }[];
  unanswered: QueryLog[];
};

type ApiResponse = {
  analytics?: Analytics;
  knowledge?: Knowledge[];
  error?: string;
};

const emptyAnalytics: Analytics = {
  totalQueries: 0,
  unansweredCount: 0,
  answeredCount: 0,
  topQuestions: [],
  popularCategories: [],
  popularProducts: [],
  dailyQueries: [],
  unanswered: [],
};

export default function AdminChatbotPage() {
  const [analytics, setAnalytics] = useState<Analytics>(emptyAnalytics);
  const [knowledge, setKnowledge] = useState<Knowledge[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [category, setCategory] = useState("general");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/chatbot", {
        method: "GET",
        cache: "no-store",
      });

      const result: ApiResponse = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Dashboard load nahi ho saka.");
      }

      setAnalytics(result.analytics || emptyAnalytics);
      setKnowledge(result.knowledge || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Dashboard load karte waqt error aa gaya."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  function resetForm() {
    setQuestion("");
    setAnswer("");
    setCategory("general");
    setEditingId(null);
    setShowForm(false);
  }

  function startEditing(item: Knowledge) {
    setEditingId(item.id);
    setQuestion(item.question);
    setAnswer(item.answer);
    setCategory(item.category);
    setShowForm(true);
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveKnowledge(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!question.trim() || !answer.trim()) {
      setError("Question aur answer dono enter karein.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const isEditing = editingId !== null;

      const response = await fetch("/api/admin/chatbot", {
        method: isEditing ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(
          isEditing
            ? {
                id: editingId,
                question,
                answer,
                category,
              }
            : {
                question,
                answer,
                category,
              }
        ),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "FAQ save nahi ho saka.");
      }

      setSuccess(
        isEditing
          ? "FAQ successfully update ho gaya."
          : "Naya FAQ successfully add ho gaya."
      );

      resetForm();
      await loadDashboard();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "FAQ save karte waqt error aa gaya."
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleKnowledge(item: Knowledge) {
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/admin/chatbot", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: item.id,
          is_active: !item.is_active,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "FAQ status update nahi hua.");
      }

      setSuccess(
        item.is_active
          ? "FAQ deactivate kar diya gaya."
          : "FAQ activate kar diya gaya."
      );

      await loadDashboard();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "FAQ status update nahi ho saka."
      );
    }
  }

  async function deleteKnowledge(item: Knowledge) {
    const confirmed = window.confirm(
      `Kya aap "${item.question}" FAQ delete karna chahte hain?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `/api/admin/chatbot?id=${item.id}`,
        { method: "DELETE" }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "FAQ delete nahi ho saka.");
      }

      setSuccess("FAQ successfully delete ho gaya.");

      if (editingId === item.id) {
        resetForm();
      }

      await loadDashboard();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "FAQ delete karte waqt error aa gaya."
      );
    }
  }

  const filteredKnowledge = knowledge.filter((item) => {
    const query = search.toLowerCase().trim();

    return (
      !query ||
      item.question.toLowerCase().includes(query) ||
      item.answer.toLowerCase().includes(query) ||
      item.category.toLowerCase().includes(query)
    );
  });

  const maxDailyCount = Math.max(
    1,
    ...analytics.dailyQueries.map((item) => item.count)
  );

  return (
    <main className="rb-chatbot-admin">
      <div className="rb-chatbot-header">
        <div>
          <Link href="/admin" className="rb-chatbot-back">
            ← Back to Admin
          </Link>

          <div className="rb-chatbot-heading">
            <span className="rb-chatbot-heading-icon">
              <Bot size={25} />
            </span>

            <div>
              <h1>Chatbot Management</h1>
              <p>Royal Bazar chatbot analytics aur knowledge control</p>
            </div>
          </div>
        </div>

        <button
          type="button"
          className="rb-chatbot-refresh"
          onClick={loadDashboard}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rb-chatbot-alert error">
          <span>{error}</span>
          <button type="button" onClick={() => setError("")}>
            <X size={17} />
          </button>
        </div>
      )}

      {success && (
        <div className="rb-chatbot-alert success">
          <span>{success}</span>
          <button type="button" onClick={() => setSuccess("")}>
            <X size={17} />
          </button>
        </div>
      )}

      {loading ? (
        <div className="rb-chatbot-loading">
          <RefreshCw size={24} className="rb-chatbot-spinner" />
          <p>Chatbot dashboard load ho raha hai...</p>
        </div>
      ) : (
        <>
          <section className="rb-chatbot-stats">
            <div className="rb-chatbot-stat-card">
              <span className="rb-stat-icon">
                <MessageSquare size={20} />
              </span>
              <p>Total Queries</p>
              <strong>{analytics.totalQueries}</strong>
            </div>

            <div className="rb-chatbot-stat-card">
              <span className="rb-stat-icon">
                <CheckCircle size={20} />
              </span>
              <p>Answered Queries</p>
              <strong>{analytics.answeredCount}</strong>
            </div>

            <div className="rb-chatbot-stat-card">
              <span className="rb-stat-icon warning">
                <CircleHelp size={20} />
              </span>
              <p>Unanswered Questions</p>
              <strong>{analytics.unansweredCount}</strong>
            </div>

            <div className="rb-chatbot-stat-card">
              <span className="rb-stat-icon">
                <Bot size={20} />
              </span>
              <p>Knowledge Entries</p>
              <strong>{knowledge.length}</strong>
            </div>
          </section>

          <section className="rb-chatbot-analytics-grid">
            <div className="rb-chatbot-panel">
              <div className="rb-chatbot-panel-heading">
                <div>
                  <TrendingUp size={19} />
                  <h2>Popular Questions</h2>
                </div>
              </div>

              {analytics.topQuestions.length === 0 ? (
                <p className="rb-chatbot-empty">
                  Abhi query records available nahi hain.
                </p>
              ) : (
                <div className="rb-chatbot-ranking-list">
                  {analytics.topQuestions.map((item, index) => (
                    <div className="rb-chatbot-ranking-row" key={`${item.question}-${index}`}>
                      <span className="rb-rank-number">{index + 1}</span>
                      <span className="rb-rank-name">{item.question}</span>
                      <strong>{item.count}</strong>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rb-chatbot-panel">
              <div className="rb-chatbot-panel-heading">
                <div>
                  <Package size={19} />
                  <h2>Popular Product Searches</h2>
                </div>
              </div>

              {analytics.popularProducts.length === 0 ? (
                <p className="rb-chatbot-empty">
                  Abhi product search records available nahi hain.
                </p>
              ) : (
                <div className="rb-chatbot-ranking-list">
                  {analytics.popularProducts.map((item) => (
                    <div className="rb-chatbot-ranking-row" key={item.product}>
                      <span className="rb-rank-name">{item.product}</span>
                      <strong>{item.count}</strong>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rb-chatbot-panel">
              <div className="rb-chatbot-panel-heading">
                <div>
                  <Search size={19} />
                  <h2>Popular Categories</h2>
                </div>
              </div>

              {analytics.popularCategories.length === 0 ? (
                <p className="rb-chatbot-empty">
                  Abhi category records available nahi hain.
                </p>
              ) : (
                <div className="rb-chatbot-ranking-list">
                  {analytics.popularCategories.map((item) => (
                    <div className="rb-chatbot-ranking-row" key={item.category}>
                      <span className="rb-rank-name">{item.category}</span>
                      <strong>{item.count}</strong>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rb-chatbot-panel">
              <div className="rb-chatbot-panel-heading">
                <div>
                  <TrendingUp size={19} />
                  <h2>Daily Queries</h2>
                </div>
              </div>

              {analytics.dailyQueries.length === 0 ? (
                <p className="rb-chatbot-empty">
                  Abhi daily query records available nahi hain.
                </p>
              ) : (
                <div className="rb-chatbot-daily-list">
                  {analytics.dailyQueries.slice(-14).map((item) => (
                    <div className="rb-chatbot-daily-row" key={item.date}>
                      <span>{item.date}</span>
                      <div className="rb-chatbot-bar-track">
                        <div
                          className="rb-chatbot-bar"
                          style={{
                            width: `${(item.count / maxDailyCount) * 100}%`,
                          }}
                        />
                      </div>
                      <strong>{item.count}</strong>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="rb-chatbot-panel rb-chatbot-unanswered">
            <div className="rb-chatbot-section-heading">
              <div>
                <h2>Unanswered Questions</h2>
                <p>Customer ke woh sawal jin ka chatbot jawab nahi de saka.</p>
              </div>
              <span>{analytics.unansweredCount} questions</span>
            </div>

            {analytics.unanswered.length === 0 ? (
              <p className="rb-chatbot-empty">
                Abhi unanswered questions ka record available nahi hai.
              </p>
            ) : (
              <div className="rb-chatbot-table-wrap">
                <table className="rb-chatbot-table">
                  <thead>
                    <tr>
                      <th>Customer Question</th>
                      <th>Intent</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.unanswered.map((item) => (
                      <tr key={item.id}>
                        <td>{item.question}</td>
                        <td>{item.intent}</td>
                        <td>
                          {new Date(item.created_at).toLocaleDateString("en-PK")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="rb-chatbot-panel rb-chatbot-knowledge">
            <div className="rb-chatbot-section-heading">
              <div>
                <h2>Chatbot Knowledge / FAQs</h2>
                <p>Yahan se chatbot ke answers manage karein.</p>
              </div>

              <button
                type="button"
                className="rb-chatbot-primary-btn"
                onClick={() => {
                  if (showForm && editingId === null) {
                    resetForm();
                  } else {
                    setEditingId(null);
                    setQuestion("");
                    setAnswer("");
                    setCategory("general");
                    setShowForm(true);
                  }
                }}
              >
                <Plus size={17} />
                Add FAQ
              </button>
            </div>

            {showForm && (
              <form
                className="rb-chatbot-form"
                onSubmit={saveKnowledge}
              >
                <h3>
                  {editingId === null ? "Add New FAQ" : "Edit FAQ"}
                </h3>

                <label htmlFor="faq-question">Customer Question</label>
                <input
                  id="faq-question"
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  placeholder="Example: What are your delivery charges?"
                  maxLength={500}
                  required
                />

                <label htmlFor="faq-answer">Chatbot Answer</label>
                <textarea
                  id="faq-answer"
                  value={answer}
                  onChange={(event) => setAnswer(event.target.value)}
                  placeholder="Write the answer the chatbot should give..."
                  rows={5}
                  maxLength={3000}
                  required
                />

                <label htmlFor="faq-category">Category</label>
                <select
                  id="faq-category"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                >
                  <option value="general">General</option>
                  <option value="delivery">Delivery</option>
                  <option value="payment">Payment</option>
                  <option value="returns">Returns / Exchange</option>
                  <option value="products">Products</option>
                  <option value="orders">Orders</option>
                  <option value="contact">Contact</option>
                </select>

                <div className="rb-chatbot-form-actions">
                  <button
                    type="submit"
                    className="rb-chatbot-primary-btn"
                    disabled={saving}
                  >
                    <Save size={16} />
                    {saving
                      ? "Saving..."
                      : editingId === null
                        ? "Save FAQ"
                        : "Update FAQ"}
                  </button>

                  <button
                    type="button"
                    className="rb-chatbot-cancel-btn"
                    onClick={resetForm}
                    disabled={saving}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="rb-chatbot-search">
              <Search size={18} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search questions, answers or categories..."
              />
            </div>

            {filteredKnowledge.length === 0 ? (
              <p className="rb-chatbot-empty">
                Koi FAQ nahi mila. Add FAQ button se naya FAQ add karein.
              </p>
            ) : (
              <div className="rb-chatbot-faq-list">
                {filteredKnowledge.map((item) => (
                  <article className="rb-chatbot-faq-card" key={item.id}>
                    <div className="rb-chatbot-faq-content">
                      <div className="rb-chatbot-faq-meta">
                        <span className="rb-chatbot-category">
                          {item.category}
                        </span>
                        <span
                          className={
                            item.is_active
                              ? "rb-chatbot-status active"
                              : "rb-chatbot-status inactive"
                          }
                        >
                          {item.is_active ? "Active" : "Inactive"}
                        </span>
                      </div>

                      <h3>{item.question}</h3>
                      <p>{item.answer}</p>
                    </div>

                    <div className="rb-chatbot-faq-actions">
                      <button
                        type="button"
                        onClick={() => startEditing(item)}
                        title="Edit FAQ"
                      >
                        <Pencil size={16} />
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleKnowledge(item)}
                        title="Change FAQ status"
                      >
                        {item.is_active ? "Deactivate" : "Activate"}
                      </button>

                      <button
                        type="button"
                        className="delete"
                        onClick={() => deleteKnowledge(item)}
                        title="Delete FAQ"
                      >
                        <Trash2 size={16} />
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}
