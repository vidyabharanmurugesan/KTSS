import React, {useEffect, useRef, useState} from 'react';
import {ArrowUpRight, MessageSquare, RotateCcw, Send, X} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {PageRoute} from '../types';
import {BrandLogoMark} from './BrandLogo';

interface CustomerChatbotProps {
  onNavigate: (page: PageRoute, contextTopic?: string) => void;
  loaderActive: boolean;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  failed?: boolean;
}

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome-intro',
  role: 'assistant',
  text: 'Welcome to KAINO TECH SOFTWARE SOLUTION. I can introduce our five engineering services, walk you through our five-stage delivery process, share details on our developed products, or help you reach our team.',
};

const STARTER_PROMPTS = [
  'What services do you offer?',
  'Explain your 5-stage process',
  'Tell me about your products',
];

const QUICK_LINKS: {label: string; route: PageRoute; topic?: string}[] = [
  {label: 'Services', route: 'services'},
  {label: 'Products', route: 'products'},
  {label: 'Book Discovery', route: 'contact', topic: 'Discovery & Technical Scoping'},
];

function renderInlineBold(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-zinc-950 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderCleanText(text: string, isUser: boolean) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1" />;
        if (isUser) {
          return <p key={idx}>{line}</p>;
        }
        const isBullet = line.startsWith('- ') || line.startsWith('* ');
        if (isBullet) {
          return (
            <p key={idx} className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600 dark:bg-blue-400" />
              <span>{renderInlineBold(line.slice(2))}</span>
            </p>
          );
        }
        return <p key={idx}>{renderInlineBold(line)}</p>;
      })}
    </div>
  );
}

export const CustomerChatbot: React.FC<CustomerChatbotProps> = ({
  onNavigate,
  loaderActive,
}) => {
  const [open, setOpen] = useState(false);
  const [showGreeting, setShowGreeting] = useState(false);
  const [greetingDismissed, setGreetingDismissed] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const scrollEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const activeAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      activeAbortRef.current?.abort();
    };
  }, []);

  // Show a warm, non-intrusive intro bubble shortly after the loading screen finishes
  useEffect(() => {
    if (loaderActive || open || greetingDismissed) return;
    const timer = window.setTimeout(() => {
      setShowGreeting(true);
    }, 1100);
    return () => window.clearTimeout(timer);
  }, [loaderActive, open, greetingDismissed]);

  useEffect(() => {
    if (open) {
      setShowGreeting(false);
      scrollEndRef.current?.scrollIntoView({behavior: 'smooth'});
      const focusTimer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 160);
      return () => window.clearTimeout(focusTimer);
    }
  }, [open, messages, loading]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setErrorMsg('');
    setLoading(true);

    // Send up to the last 20 valid non-welcome turns cleanly validated by /api/chat
    const payloadMessages = nextHistory
      .filter((m) => m.id !== WELCOME_MESSAGE.id && !m.failed)
      .slice(-20)
      .map(({role, text}) => ({
        role,
        text: role === 'assistant' && text.length > 8000 ? text.slice(0, 8000) : text,
      }));

    const controller = new AbortController();
    let timedOut = false;
    activeAbortRef.current = controller;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 22_000);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({messages: payloadMessages}),
        signal: controller.signal,
      });

      const data = (await response.json().catch(() => ({}))) as {
        reply?: string;
        error?: string;
      };

      if (!response.ok || !data.reply) {
        setMessages((prev) =>
          prev.map((m) => (m.id === userMsg.id ? {...m, failed: true} : m)),
        );
        setErrorMsg(
          data.error || 'Unable to reach our assistant right now. Please try again shortly.',
        );
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          text: data.reply!,
        },
      ]);
    } catch {
      if (controller.signal.aborted && !timedOut) {
        return;
      }
      setMessages((prev) =>
        prev.map((m) => (m.id === userMsg.id ? {...m, failed: true} : m)),
      );
      setErrorMsg(
        timedOut
          ? 'The assistant took too long to respond. Please try sending your message again.'
          : 'Network connection issue. Please check your connection and try again.',
      );
    } finally {
      window.clearTimeout(timeoutId);
      if (activeAbortRef.current === controller) {
        activeAbortRef.current = null;
      }
      setLoading(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input);
    }
  };

  const handleReset = () => {
    activeAbortRef.current?.abort();
    activeAbortRef.current = null;
    setLoading(false);
    setMessages([WELCOME_MESSAGE]);
    setErrorMsg('');
    setInput('');
  };

  const handleQuickNavigate = (route: PageRoute, topic?: string) => {
    setOpen(false);
    onNavigate(route, topic);
  };

  return (
    <div className="fixed right-5 bottom-5 z-40 flex flex-col items-end gap-3">
      {/* Proactive non-intrusive customer welcome callout */}
      <AnimatePresence>
        {showGreeting && !open && (
          <motion.div
            initial={{opacity: 0, y: 10, scale: 0.96}}
            animate={{opacity: 1, y: 0, scale: 1}}
            exit={{opacity: 0, y: 6, scale: 0.96}}
            transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
            className="w-64 rounded-2xl border border-zinc-200 bg-white/95 p-4 shadow-lg backdrop-blur-md dark:border-zinc-700 dark:bg-zinc-900/95"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="font-display text-xs font-semibold text-zinc-950 dark:text-zinc-50">
                Welcome to KAINO TECH
              </p>
              <button
                type="button"
                onClick={() => {
                  setShowGreeting(false);
                  setGreetingDismissed(true);
                }}
                aria-label="Dismiss welcome message"
                className="-mt-1 -mr-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
              Have a question about our web, Android, or AI solutions? Ask our client concierge.
            </p>
            <button
              type="button"
              onClick={() => {
                setGreetingDismissed(true);
                setOpen(true);
              }}
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 transition-colors hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
            >
              <span>Start a conversation</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Slide-Up Chat Concierge Panel */}
      <AnimatePresence>
        {open && (
          <motion.section
            initial={{opacity: 0, y: 14, scale: 0.96, filter: 'blur(4px)'}}
            animate={{opacity: 1, y: 0, scale: 1, filter: 'blur(0px)'}}
            exit={{opacity: 0, y: 12, scale: 0.96, filter: 'blur(2px)'}}
            transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
            aria-label="KAINO TECH Client Concierge Chat"
            className="flex h-[510px] max-h-[calc(100vh-6.5rem)] w-[370px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white/95 shadow-2xl backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-900/95"
          >
            {/* Header */}
            <header className="flex items-center justify-between gap-3 border-b border-zinc-200 bg-zinc-50/90 px-4 py-3.5 dark:border-zinc-800 dark:bg-zinc-950/80">
              <div className="flex min-w-0 items-center gap-2.5">
                <BrandLogoMark sizeClass="h-8 w-8" />
                <div className="min-w-0">
                  <p className="font-display truncate text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                    Kaino Client Concierge
                  </p>
                  <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                    Services, products &amp; delivery guide
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={handleReset}
                  title="Restart conversation"
                  aria-label="Restart conversation"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-200/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close chat"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-200/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </header>

            {/* Message Feed */}
            <div className="flex-1 space-y-3.5 overflow-y-auto px-4 py-4">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <motion.div
                    key={msg.id}
                    initial={{opacity: 0, y: 6}}
                    animate={{opacity: 1, y: 0}}
                    transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
                    className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                        isUser
                          ? 'rounded-br-sm bg-blue-700 text-white dark:bg-blue-600'
                          : 'rounded-bl-sm border border-zinc-200 bg-zinc-50 text-zinc-800 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200'
                      }`}
                    >
                      {renderCleanText(msg.text, isUser)}
                    </div>
                  </motion.div>
                );
              })}

              {/* Starter prompts visible before first user message */}
              {messages.length === 1 && !loading && (
                <div className="space-y-1.5 pt-1">
                  <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                    Suggested introductions
                  </p>
                  <div className="flex flex-col items-start gap-1.5">
                    {STARTER_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => void sendMessage(prompt)}
                        className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-left text-xs font-medium text-zinc-700 transition-colors hover:border-blue-600/50 hover:text-blue-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-blue-500/60 dark:hover:text-blue-400"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Subtle typing indicator */}
              {loading && (
                <div className="flex justify-start">
                  <div
                    className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-zinc-200 bg-zinc-50 px-3.5 py-3 dark:border-zinc-800 dark:bg-zinc-950"
                    aria-label="Assistant is typing"
                  >
                    {[0, 1, 2].map((dot) => (
                      <motion.span
                        key={dot}
                        animate={{opacity: [0.3, 1, 0.3], y: [0, -2, 0]}}
                        transition={{
                          duration: 0.9,
                          repeat: Infinity,
                          delay: dot * 0.16,
                          ease: 'easeInOut',
                        }}
                        className="h-1.5 w-1.5 rounded-full bg-blue-600 dark:bg-blue-400"
                      />
                    ))}
                  </div>
                </div>
              )}

              {errorMsg && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
                >
                  {errorMsg}
                </p>
              )}

              <div ref={scrollEndRef} />
            </div>

            {/* Footer Quick Nav + Message Composer */}
            <div className="border-t border-zinc-200 bg-zinc-50/70 px-3.5 pt-2.5 pb-3 dark:border-zinc-800 dark:bg-zinc-950/70">
              <div className="mb-2 flex items-center gap-1.5 overflow-x-auto">
                {QUICK_LINKS.map((link) => (
                  <button
                    key={link.label}
                    type="button"
                    onClick={() => handleQuickNavigate(link.route, link.topic)}
                    className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:text-zinc-950 whitespace-nowrap shrink-0 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:text-white"
                  >
                    <span>{link.label}</span>
                    <ArrowUpRight className="h-3 w-3 opacity-60" />
                  </button>
                ))}
              </div>

              <form onSubmit={handleFormSubmit} className="flex items-end gap-2">
                <label htmlFor="kaino-chat-input" className="sr-only">
                  Ask KAINO TECH a question
                </label>
                <textarea
                  id="kaino-chat-input"
                  ref={inputRef}
                  rows={1}
                  value={input}
                  maxLength={2000}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleTextareaKeyDown}
                  placeholder="Ask about services, products, or process..."
                  className="max-h-24 flex-1 resize-none rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-[13px] text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
                />
                <motion.button
                  type="submit"
                  whileTap={{scale: 0.94}}
                  disabled={loading || !input.trim()}
                  aria-label="Send message"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-700 text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-45 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  <Send className="h-4 w-4" />
                </motion.button>
              </form>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Floating Launcher Button */}
      <motion.button
        type="button"
        whileHover={{y: -1}}
        whileTap={{scale: 0.96}}
        onClick={() => {
          setGreetingDismissed(true);
          setOpen((prev) => !prev);
        }}
        aria-expanded={open}
        aria-label={open ? 'Close KAINO TECH chat concierge' : 'Open KAINO TECH chat concierge'}
        className="vfx-btn-sheen inline-flex h-12 items-center gap-2.5 rounded-2xl bg-blue-700 px-4 text-sm font-semibold text-white shadow-[0_8px_28px_rgba(29,78,216,0.34)] transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-blue-600 dark:shadow-[0_8px_30px_rgba(37,99,235,0.42)] dark:hover:bg-blue-500"
      >
        {open ? (
          <>
            <X className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline whitespace-nowrap">Close Chat</span>
          </>
        ) : (
          <>
            <MessageSquare className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline whitespace-nowrap">Ask Kaino</span>
          </>
        )}
      </motion.button>
    </div>
  );
};
