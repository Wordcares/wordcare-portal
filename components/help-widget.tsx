"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircle, Send, X } from "lucide-react";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import type { ChatMessage } from "@/lib/chat";
import { MAX_QUESTION_LENGTH } from "@/lib/chat-limits";
import { CATEGORY } from "@/lib/labels";
import type { AppCategory } from "@/lib/types";
import { CATEGORY_ORDER, COUNSELLORS, counsellorLink, isCategory } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

const SUGGESTIONS: Record<AppCategory | "general", string[]> = {
  general: ["Which form should I fill in?", "What happens after I apply?"],
  study: ["Which documents do I need to study abroad?", "Do I need an English test?"],
  visit: ["Which documents do I need for a visit visa?", "What if I was refused before?"],
  immigration: ["Which immigration routes can you help with?", "Do I need a job offer?"],
};

/** Turns form addresses such as /apply/study in a reply into links. */
function ReplyText({ text }: { text: string }) {
  return text.split(/(\/apply(?:\/(?:study|visit|immigration))?\b)/).map((part, i) =>
    i % 2 ? <Link key={i} href={part} className="font-semibold text-brand-600 underline">{part}</Link> : <Fragment key={i}>{part}</Fragment>,
  );
}

function CounsellorList({ onPick }: { onPick?: () => void }) {
  return (
    <ul className="space-y-1">
      {CATEGORY_ORDER.map((c) => (
        <li key={c}>
          <a href={counsellorLink(c)} target="_blank" rel="noopener noreferrer" onClick={onPick} className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-slate-100">
            <WhatsAppIcon className="size-5 shrink-0 text-whatsapp" />
            <span>
              <span className="block text-sm font-semibold text-navy">{COUNSELLORS[c].label}</span>
              <span className="block text-xs text-slate-500">{COUNSELLORS[c].display}</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

const roundButton = "flex size-14 items-center justify-center rounded-full text-white shadow-lg ring-2 ring-white transition";

/**
 * Chat assistant and counsellor WhatsApp buttons, shown on every public and client page.
 * The WhatsApp button goes straight to one counsellor when the category is known.
 */
export function HelpWidget({ chatEnabled, clientCategory }: { chatEnabled: boolean; clientCategory?: AppCategory }) {
  const pathname = usePathname();
  const pageCategory = pathname.startsWith("/apply/") ? pathname.split("/")[2] : undefined;
  const category = isCategory(pageCategory) ? pageCategory : clientCategory;

  const [panel, setPanel] = useState<"chat" | "whatsapp" | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [waiting, setWaiting] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (panel === "chat") inputRef.current?.focus();
  }, [panel]);

  useEffect(() => {
    if (panel === "chat") endRef.current?.scrollIntoView({ block: "end" });
  }, [panel, messages, waiting, error]);

  useEffect(() => {
    if (!panel) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setPanel(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panel]);

  async function ask(question: string) {
    const content = question.trim();
    if (!content || waiting) return;
    const next: ChatMessage[] = [...messages, { role: "user", content }];
    setMessages(next);
    setDraft("");
    setError(null);
    setWaiting(true);
    let failure = "We could not reach the server. Please check your connection and try again.";
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, messages: next.slice(-40) }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessages([...next, { role: "assistant", content: data.reply }]);
        return;
      }
      failure = data.error ?? failure;
    } catch {
      // keep the connection message
    } finally {
      setWaiting(false);
    }
    // Put the question back so it can be sent again
    setMessages(messages);
    setDraft(content);
    setError(failure);
  }

  const whatsappButton = category ? (
    <a href={counsellorLink(category)} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp: ${COUNSELLORS[category].label}`} title={COUNSELLORS[category].label}
      className={cn(roundButton, "bg-whatsapp hover:bg-whatsapp-600")}>
      <WhatsAppIcon className="size-7" />
    </a>
  ) : (
    <button type="button" onClick={() => setPanel(panel === "whatsapp" ? null : "whatsapp")} aria-expanded={panel === "whatsapp"} aria-label="WhatsApp a counsellor" title="WhatsApp a counsellor"
      className={cn(roundButton, "bg-whatsapp hover:bg-whatsapp-600")}>
      <WhatsAppIcon className="size-7" />
    </button>
  );

  return (
    <div className="print:hidden">
      {panel === "whatsapp" && !category ? (
        <div role="dialog" aria-label="Choose a counsellor" className="fixed bottom-24 right-4 z-30 w-72 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl">
          <p className="px-3 pb-1 pt-1 text-sm text-slate-600">What do you need help with?</p>
          <CounsellorList onPick={() => setPanel(null)} />
        </div>
      ) : null}

      {panel === "chat" ? (
        <section role="dialog" aria-label="Chat with the Wordcare assistant"
          className="fixed inset-x-0 bottom-0 z-40 flex h-[85dvh] flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:inset-x-auto sm:bottom-4 sm:right-4 sm:h-[min(36rem,85dvh)] sm:w-96 sm:rounded-2xl">
          <header className="flex items-center justify-between bg-navy px-4 py-3 text-white">
            <div>
              <p className="font-semibold">Wordcare assistant</p>
              <p className="text-xs text-white/70">Automated{category ? ` · ${CATEGORY[category].short}` : ""}</p>
            </div>
            <button type="button" onClick={() => setPanel(null)} aria-label="Close chat" className="rounded-lg p-2 hover:bg-white/10"><X className="size-5" /></button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 text-sm" aria-live="polite">
            <p className="rounded-2xl rounded-tl-sm bg-slate-100 px-4 py-3">
              Assalam o Alaikum. I am an automated assistant. Ask me about study, visit visas or immigration in English, Urdu or Roman Urdu. Please do not send passport, CNIC or card numbers.
            </p>
            {messages.map((m, i) => (
              <p key={i} dir="auto" className={cn("w-fit max-w-[85%] whitespace-pre-line break-words rounded-2xl px-4 py-3",
                m.role === "user" ? "ml-auto rounded-tr-sm bg-navy text-white" : "rounded-tl-sm bg-slate-100")}>
                {m.role === "assistant" ? <ReplyText text={m.content} /> : m.content}
              </p>
            ))}
            {messages.length === 0 && !waiting ? (
              <div className="flex flex-col items-start gap-2">
                {SUGGESTIONS[category ?? "general"].map((s) => (
                  <button key={s} type="button" onClick={() => ask(s)} className="rounded-xl border border-slate-300 px-3 py-2 text-left font-medium text-navy hover:border-brand">{s}</button>
                ))}
              </div>
            ) : null}
            {waiting ? <p className="w-fit animate-pulse rounded-2xl rounded-tl-sm bg-slate-100 px-4 py-3 text-slate-500">Writing a reply…</p> : null}
            {error ? <p role="alert" className="rounded-xl bg-danger-50 px-4 py-3 text-danger">{error}</p> : null}
            <div ref={endRef} />
          </div>

          <div className="border-t border-slate-200 p-3">
            {category ? (
              <a href={counsellorLink(category)} target="_blank" rel="noopener noreferrer" className="mb-2 flex items-center justify-center gap-2 rounded-xl px-3 py-1.5 text-sm font-semibold text-whatsapp hover:bg-slate-50">
                <WhatsAppIcon className="size-4" /> Talk to the {COUNSELLORS[category].label.toLowerCase()}
              </a>
            ) : (
              <details className="mb-2">
                <summary className="flex cursor-pointer list-none items-center justify-center gap-2 rounded-xl px-3 py-1.5 text-sm font-semibold text-whatsapp hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
                  <WhatsAppIcon className="size-4" /> Talk to a counsellor
                </summary>
                <CounsellorList />
              </details>
            )}
            <form onSubmit={(e) => { e.preventDefault(); void ask(draft); }} className="flex items-end gap-2">
              <textarea ref={inputRef} value={draft} onChange={(e) => setDraft(e.target.value)} rows={1} maxLength={MAX_QUESTION_LENGTH} dir="auto"
                aria-label="Your question" placeholder="Type your question"
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void ask(draft); } }}
                className="max-h-28 min-h-11 flex-1 resize-none rounded-xl border border-slate-300 px-3 py-2.5 text-base focus:border-brand focus:outline-none sm:text-sm [field-sizing:content]" />
              <button type="submit" disabled={waiting || !draft.trim()} aria-label="Send" className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand text-white hover:bg-brand-600 disabled:opacity-50"><Send className="size-5" /></button>
            </form>
          </div>
        </section>
      ) : (
        <div className="fixed bottom-4 right-4 z-20 flex gap-3">
          {whatsappButton}
          {chatEnabled ? (
            <button type="button" onClick={() => setPanel("chat")} aria-label="Ask the assistant" title="Ask the assistant" className={cn(roundButton, "bg-navy hover:bg-navy-700")}>
              <MessageCircle className="size-7" />
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}
