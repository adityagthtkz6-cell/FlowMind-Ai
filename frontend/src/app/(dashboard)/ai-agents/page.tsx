"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Bot, Sparkles, Send, Loader2, RefreshCw, Cpu } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { aiApi, getApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const EXAMPLE_PROMPTS = [
  "Summarize this week's sales performance",
  "Draft a follow-up email for a cold lead",
  "Create a workflow to process customer orders",
  "Analyze sentiment from customer feedback",
];

export default function AIAgentsPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const sendMessage = async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || loading) return;

    const userMsg: Message = { role: "user", content };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await aiApi.complete({
        messages: [...messages, userMsg].map((m) => ({ role: m.role, content: m.content })),
        model: "openai/gpt-4o-mini",
      });
      const reply = res.data.content || res.data.choices?.[0]?.message?.content || "No response";
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
    } catch (e) {
      toast.error(getApiError(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout title="AI Agents">
      <div className="max-w-3xl mx-auto space-y-4 h-[calc(100vh-7rem)] flex flex-col">
        <Card className="flex-1 flex flex-col overflow-hidden">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Cpu className="w-4 h-4 text-primary" />
              FlowMind Agent
              <span className="ml-auto text-xs text-muted-foreground font-normal">GPT-4o Mini</span>
            </CardTitle>
          </CardHeader>

          <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-center gap-6 py-12">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500/20 to-purple-600/20 flex items-center justify-center">
                  <Bot className="w-7 h-7 text-violet-400" />
                </div>
                <div>
                  <h3 className="font-semibold mb-1">How can I help you today?</h3>
                  <p className="text-sm text-muted-foreground">
                    Ask me anything about your business, or try one of the examples below.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2 w-full max-w-lg">
                  {EXAMPLE_PROMPTS.map((p) => (
                    <button
                      key={p}
                      onClick={() => sendMessage(p)}
                      className="p-3 text-xs text-left rounded-xl border border-border hover:border-primary/40 hover:bg-accent/50 transition-all leading-snug"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn("flex gap-3", msg.role === "user" ? "justify-end" : "justify-start")}
              >
                {msg.role === "assistant" && (
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500/20 to-purple-600/20 flex items-center justify-center shrink-0 mt-0.5">
                    <Sparkles className="w-4 h-4 text-violet-400" />
                  </div>
                )}
                <div
                  className={cn(
                    "max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap",
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground rounded-br-sm"
                      : "bg-accent text-foreground rounded-bl-sm"
                  )}
                >
                  {msg.content}
                </div>
              </motion.div>
            ))}

            {loading && (
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500/20 to-purple-600/20 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4 text-violet-400" />
                </div>
                <div className="bg-accent rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Thinking…</span>
                </div>
              </div>
            )}
          </CardContent>

          {messages.length > 0 && (
            <div className="px-4 pb-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setMessages([])}
                className="text-xs text-muted-foreground gap-1.5"
              >
                <RefreshCw className="w-3 h-3" />
                New conversation
              </Button>
            </div>
          )}

          <div className="p-4 border-t border-border">
            <form
              onSubmit={(e) => { e.preventDefault(); sendMessage(); }}
              className="flex gap-2"
            >
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask the AI agent anything…"
                className="flex-1"
              />
              <Button type="submit" disabled={!input.trim() || loading} className="gap-2 shrink-0">
                <Send className="w-4 h-4" />
                Send
              </Button>
            </form>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
