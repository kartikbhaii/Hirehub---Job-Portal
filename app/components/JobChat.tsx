"use client";

import axios from "axios";
import { Bot, Send, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";

type JobResult = {
  _id: string;
  title: string;
  company: string;
  location: string;
};

type ChatResponse = {
  message: string;
  jobs?: JobResult[];
};

type ChatMessage = ChatResponse & { role: "user" | "assistant" };

export default function JobChat() {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sending, setSending] = useState(false);
  const launcher = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const transcript = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);

  useEffect(() => {
    if (transcript.current) {
      transcript.current.scrollTop = transcript.current.scrollHeight;
    }
  }, [messages, open, sending]);

  function closeChat() {
    setOpen(false);
    launcher.current?.focus();
  }

  async function sendQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = question.trim();
    if (!message || sending) return;

    setMessages((current) => [...current, { role: "user", message }]);
    setQuestion("");
    setSending(true);

    try {
      const { data } = await axios.post<ChatResponse>("/api/chat", { message }, { timeout: 30000 });
      setMessages((current) => [...current, { ...data, role: "assistant" }]);
    } catch (error) {
      const apiMessage = axios.isAxiosError<ChatResponse>(error)
        ? error.response?.data?.message
        : undefined;

      setMessages((current) => [
        ...current,
        { role: "assistant", message: apiMessage || "I couldn’t search for jobs right now. Please try again." },
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="relative z-50 shrink-0">
      {open && (
        <section
          id="hirehub-job-chat"
          aria-labelledby="hirehub-job-chat-title"
          onKeyDown={(event) => {
            if (event.key === "Escape") closeChat();
          }}
          className="absolute top-full right-0 mt-2 flex max-h-[calc(100dvh-5rem)] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-xl"
        >
          <header className="flex items-center justify-between gap-3 border-b border-blue-100 px-4 py-3">
            <h2 id="hirehub-job-chat-title" className="flex items-center gap-2 font-semibold text-slate-900">
              <Bot aria-hidden="true" className="size-5 text-blue-600" />
              HireHub Job Assistant
            </h2>
            <button type="button" onClick={closeChat} aria-label="Close job chat" className="rounded-lg p-2 text-slate-600 hover:bg-blue-50">
              <X aria-hidden="true" className="size-5" />
            </button>
          </header>

          <div ref={transcript} role="log" aria-label="Chat messages" className="flex h-72 min-h-0 flex-col gap-3 overflow-y-auto bg-[#EFF5F9] p-4 text-sm text-slate-900">
            <p className="rounded-xl bg-white px-3 py-2">
              What kind of job are you looking for? Try “Show me React jobs.”
            </p>
            {messages.map((entry, index) => (
              <div key={index} className={entry.role === "user" ? "max-w-[85%] self-end rounded-xl bg-blue-600 px-3 py-2 text-white" : "rounded-xl bg-white px-3 py-2"}>
                <p className="wrap-break-word"><span className="sr-only">{entry.role === "user" ? "You: " : "HireHub: "}</span>{entry.message}</p>
                {!!entry.jobs?.length && (
                  <ul className="mt-2 space-y-2">
                    {entry.jobs.map((job) => (
                      <li key={job._id}>
                        <Link href={`/jobs/${job._id}`} onClick={closeChat} className="block rounded-lg border border-blue-100 px-3 py-2 hover:bg-blue-50">
                          <span className="block font-semibold text-blue-700">{job.title}</span>
                          <span className="text-xs text-slate-600">{job.company} · {job.location}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
            {sending && <p className="text-slate-600">Searching HireHub…</p>}
          </div>

          <form onSubmit={sendQuestion} className="flex gap-2 border-t border-blue-100 p-3">
            <input ref={input} aria-label="Ask about jobs" value={question} onChange={(event) => setQuestion(event.target.value)} maxLength={500} placeholder="Ask about jobs…" className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-blue-600 focus:outline-none sm:text-sm" />
            <button type="submit" aria-label="Send question" disabled={sending || !question.trim()} className="rounded-lg bg-blue-600 px-3 text-white hover:bg-blue-700 disabled:opacity-50">
              <Send aria-hidden="true" className="size-4" />
            </button>
          </form>
        </section>
      )}

      <button
        ref={launcher}
        type="button"
        onClick={() => open ? closeChat() : setOpen(true)}
        aria-label={open ? "Ask HirehubAI, close chat" : "Ask HirehubAI, open chat"}
        aria-expanded={open}
        aria-controls={open ? "hirehub-job-chat" : undefined}
        className="flex h-10 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full bg-blue-700 px-3 text-sm sm:px-4 font-semibold text-white shadow-lg shadow-blue-950/25 ring-2 ring-white hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700"
      >
        {open ? <X aria-hidden="true" className="size-5" /> : <Bot aria-hidden="true" className="size-5" />}
        <span className="hidden sm:inline">Ask HirehubAI</span><span className="sm:hidden">Chat</span>
      </button>
    </div>
  );
}

