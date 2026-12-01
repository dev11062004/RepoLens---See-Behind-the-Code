"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, askRepoQA } from "@/lib/api";
import type { QAMessage } from "@/lib/types";
import {
  AlertCircle,
  Bot,
  Loader2,
  MessageSquare,
  Send,
  Trash2,
  User,
} from "lucide-react";
import React, { useState } from "react";

const STARTER_QUESTIONS = [
  "What are the major development phases in this repository?",
  "Who are the top contributors and what areas do they own?",
  "What key milestones or architectural shifts happened over time?",
  "What is the current state and commit quality of this codebase?",
];

export function QATab({
  owner,
  repo,
  token,
}: {
  owner: string;
  repo: string;
  token: string;
}) {
  const [messages, setMessages] = useState<QAMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendQuestion = async (textToAsk: string) => {
    const trimmed = textToAsk.trim();
    if (!trimmed || trimmed.length > 500 || loading) return;

    const userMsg: QAMessage = {
      role: "user",
      content: trimmed,
      timestamp: new Date().toISOString(),
    };

    const historySlice = messages.slice(-5);
    const updated = [...messages, userMsg];
    setMessages(updated);
    setQuestion("");
    setError(null);
    setLoading(true);

    try {
      const res = await askRepoQA(
        {
          owner,
          repo,
          question: trimmed,
          history: historySlice,
        },
        token,
      );

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: res.answer,
          timestamp: res.timestamp,
        },
      ]);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Failed to get an answer from the QA endpoint.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendQuestion(question);
  };

  return (
    <Card className="flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <CardTitle className="text-base flex items-center gap-2">
            <MessageSquare className="size-4" />
            Repository Q&amp;A (RAG + Commit Context)
          </CardTitle>
          <CardDescription>
            Answers grounded in pgvector commit chunks and stored analysis for{" "}
            <span className="font-mono text-foreground">
              {owner}/{repo}
            </span>
          </CardDescription>
        </div>
        {messages.length > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setMessages([]);
              setError(null);
            }}
          >
            <Trash2 className="size-3.5" />
            <span>Clear</span>
          </Button>
        )}
      </CardHeader>

      <CardContent className="pt-4 space-y-4">
        {/* Conversation Area */}
        <div className="min-h-[20rem] max-h-[30rem] overflow-y-auto space-y-4 rounded-xl border border-border bg-muted/20 p-4">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center py-8 text-center space-y-4">
              <Bot className="size-8 text-muted-foreground" />
              <div className="space-y-1 max-w-md">
                <p className="text-sm font-medium text-foreground">
                  Ask anything about {owner}/{repo}
                </p>
                <p className="text-xs text-muted-foreground">
                  OceanLab retrieves relevant commit history chunks and
                  synthesizes concise, evidence-based answers.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 max-w-2xl">
                {STARTER_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendQuestion(q)}
                    className="rounded-full border border-border bg-background px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div
                key={`${msg.timestamp}-${idx}`}
                className={`flex gap-3 ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {msg.role === "assistant" && (
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground mt-0.5">
                    <Bot className="size-3.5" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-card text-foreground"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                </div>

                {msg.role === "user" && (
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border bg-background text-foreground mt-0.5">
                    <User className="size-3.5" />
                  </div>
                )}
              </div>
            ))
          )}

          {loading && (
            <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              <span>Retrieving repository context and generating answer...</span>
            </div>
          )}
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
            <AlertCircle className="size-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-2">
          <Textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            maxLength={500}
            placeholder={`Ask a question about ${owner}/${repo} (max 500 chars)...`}
            className="min-h-20 resize-none"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendQuestion(question);
              }
            }}
          />
          <div className="flex items-center justify-between gap-2">
            <span
              className={`text-xs ${
                question.length >= 480
                  ? "text-destructive font-medium"
                  : "text-muted-foreground"
              }`}
            >
              {question.length} / 500 characters
            </span>
            <Button
              type="submit"
              size="sm"
              disabled={loading || !question.trim() || question.length > 500}
            >
              {loading ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Send className="size-3.5" />
              )}
              <span>Ask Question</span>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
