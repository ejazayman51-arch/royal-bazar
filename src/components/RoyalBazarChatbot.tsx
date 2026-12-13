
"use client";

import { useEffect, useRef, useState } from "react";
import {
  Bot,
  MessageCircle,
  Send,
  Sparkles,
  X,
  RotateCcw,
} from "lucide-react";

import "./RoyalBazarChatbot.css";

type Message = {
  role: "user" | "assistant";
  text: string;
};

const STORAGE_KEY = "royalBazarChatHistory";
const MAX_SAVED_MESSAGES = 80;

const welcomeMessage: Message = {
  role: "assistant",
  text: "Assalam-o-Alaikum! Welcome to Royal Bazar. How can I help you today?",
};

const quickQuestions = [
  "Delivery charges?",
  "How can I track my order?",
  "Tell me about returns",
];

function isValidMessage(value: unknown): value is Message {
  if (!value || typeof value !== "object") return false;

  const item = value as Message;

  return (
    (item.role === "user" || item.role === "assistant") &&
    typeof item.text === "string" &&
    item.text.length <= 2000
  );
}

function renderMessageText(text: string) {
  const parts = text.split(/(https?:\/\/[^\s]+)/g);

  return parts.map((part, index) => {
    if (/^https?:\/\//i.test(part)) {
      const cleanUrl = part.replace(/[.,!?;:)]+$/, "");
      const trailingText = part.slice(cleanUrl.length);

      return (
        <span key={index}>
          <a
            href={cleanUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              color: "inherit",
              textDecoration: "underline",
              overflowWrap: "anywhere",
            }}
          >
            {cleanUrl}
          </a>
          {trailingText}
        </span>
      );
    }

    return (
      <span key={index}>
        {part.split("\n").map((line, lineIndex) => (
          <span key={lineIndex}>
            {lineIndex > 0 && <br />}
            {line}
          </span>
        ))}
      </span>
    );
  });
}

export default function RoyalBazarChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isHistoryLoaded, setIsHistoryLoaded] = useState(false);

  const [messages, setMessages] = useState<Message[]>([
    welcomeMessage,
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const savedHistory = localStorage.getItem(STORAGE_KEY);

      if (savedHistory) {
        const parsed: unknown = JSON.parse(savedHistory);

        if (Array.isArray(parsed)) {
          const validMessages = parsed
            .filter(isValidMessage)
            .filter((item) => item.text.trim())
            .slice(-MAX_SAVED_MESSAGES);

          if (validMessages.length > 0) {
            setMessages(validMessages);
          }
        }
      }
    } catch (error) {
      console.error(
        "Could not restore Royal Bazar chat history:",
        error
      );
    } finally {
      setIsHistoryLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!isHistoryLoaded) return;

    try {
      const completedMessages = messages
        .filter((item) => item.text.trim())
        .slice(-MAX_SAVED_MESSAGES);

      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(completedMessages)
      );
    } catch (error) {
      console.error(
        "Could not save Royal Bazar chat history:",
        error
      );
    }
  }, [messages, isHistoryLoaded]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, isLoading, isOpen]);

  async function sendMessage(message?: string) {
    const text = (message ?? input).trim();

    if (!text || isLoading || !isHistoryLoaded) return;

    const history = messages
      .filter((item) => item.text.trim())
      .slice(-MAX_SAVED_MESSAGES);

    const assistantIndex = messages.length + 1;

    setInput("");

    setMessages((previous) => [
      ...previous,
      { role: "user", text },
      { role: "assistant", text: "" },
    ]);

    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: text,
          history: history.map((item) => ({
            role: item.role,
            text: item.text,
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Something went wrong."
        );
      }

      const assistantReply =
        typeof data.reply === "string" && data.reply.trim()
          ? data.reply
          : "Sorry, I could not generate a response. Please try again.";

      setMessages((previous) =>
        previous.map((item, index) =>
          index === assistantIndex
            ? { ...item, text: assistantReply }
            : item
        )
      );
    } catch (error) {
      console.error("Chatbot request failed:", error);

      const errorMessage =
        error instanceof Error
          ? error.message
          : "Sorry, I am temporarily unavailable. Please try again.";

      setMessages((previous) =>
        previous.map((item, index) =>
          index === assistantIndex
            ? { ...item, text: errorMessage }
            : item
        )
      );
    } finally {
      setIsLoading(false);
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    sendMessage();
  }

  function startNewChat() {
    if (isLoading) return;

    setMessages([welcomeMessage]);
    setInput("");

    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.error("Could not clear chat history:", error);
    }
  }

  return (
    <div className="rb-chatbot">
      {isOpen && (
        <section
          className="rb-chat-window"
          aria-label="Royal Bazar Shopping Assistant"
        >
          <header className="rb-chat-header">
            <div className="rb-chat-brand">
              <div className="rb-chat-avatar">
                <Bot size={23} />
              </div>

              <div>
                <h3>Royal Bazar</h3>
                <p>
                  <span className="rb-online-dot" />
                  Shopping Assistant
                </p>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <button
                type="button"
                onClick={startNewChat}
                disabled={isLoading}
                title="Start a new chat"
                aria-label="Start a new chat"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "5px",
                  padding: "7px 9px",
                  border: "1px solid rgba(255,255,255,0.35)",
                  borderRadius: "7px",
                  background: "transparent",
                  color: "inherit",
                  cursor: isLoading ? "not-allowed" : "pointer",
                  fontSize: "12px",
                  opacity: isLoading ? 0.5 : 1,
                }}
              >
                <RotateCcw size={14} />
                New Chat
              </button>

              <button
                type="button"
                className="rb-chat-close"
                onClick={() => setIsOpen(false)}
                aria-label="Close chat"
              >
                <X size={20} />
              </button>
            </div>
          </header>

          <div className="rb-chat-welcome">
            <Sparkles size={17} />
            <span>How can we assist you today?</span>
          </div>

          <div className="rb-chat-messages">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`rb-chat-message ${message.role}`}
              >
                {message.role === "assistant" && (
                  <div className="rb-message-avatar">
                    <Bot size={16} />
                  </div>
                )}

                <div className="rb-message-bubble">
                  {renderMessageText(message.text)}
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="rb-chat-message assistant">
                <div className="rb-message-avatar">
                  <Bot size={16} />
                </div>

                <div className="rb-message-bubble rb-typing">
                  Thinking...
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {messages.length === 1 && (
            <div className="rb-chat-quick">
              <p>Quick help</p>

              {quickQuestions.map((question) => (
                <button
                  type="button"
                  key={question}
                  onClick={() => sendMessage(question)}
                  disabled={isLoading || !isHistoryLoaded}
                >
                  {question}
                </button>
              ))}
            </div>
          )}

          <form
            className="rb-chat-input-area"
            onSubmit={handleSubmit}
          >
            <input
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Type your message..."
              maxLength={2000}
              disabled={isLoading || !isHistoryLoaded}
              aria-label="Type your message"
            />

            <button
              type="submit"
              disabled={
                !input.trim() || isLoading || !isHistoryLoaded
              }
              aria-label="Send message"
            >
              <Send size={18} />
            </button>
          </form>

          <div className="rb-chat-footer">
            Powered by Royal Bazar
          </div>
        </section>
      )}

      <button
        type="button"
        className="rb-chat-toggle"
        onClick={() => setIsOpen((previous) => !previous)}
        aria-label={isOpen ? "Close chat" : "Open chat"}
      >
        {isOpen ? (
          <X size={25} />
        ) : (
          <MessageCircle size={25} />
        )}
      </button>
    </div>
  );
}
