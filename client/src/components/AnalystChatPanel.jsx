import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Bot, Loader2, Send, Sparkles, User as UserIcon, FileText, TrendingUp } from 'lucide-react';
import { apiFetch, streamAskAI } from '../api/client';

export default function AnalystChatPanel({
  mode = 'general',
  reportIds = [],
  tickers = [],
  quickPrompts = [],
  title = 'ArthaAI Financial Analyst',
  subtitle = 'Powered by Groq Cloud & Hybrid RAG',
  initialConversationId = null,
}) {
  const [conversationId, setConversationId] = useState(initialConversationId);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState('');
  const messagesContainerRef = useRef(null);

  useEffect(() => {
    setConversationId(initialConversationId);
    if (!initialConversationId) {
      setMessages([]);
      return;
    }
    apiFetch(`/api/chat/conversations/${initialConversationId}`)
      .then((data) => setMessages(data.conversation?.messages || []))
      .catch(() => {});
  }, [initialConversationId]);

  useEffect(() => {
    if (!messages.length && !streaming) return;
    const container = messagesContainerRef.current;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages, streaming]);

  async function handleSend(textToSend) {
    const clean = (textToSend ?? input).trim();
    if (!clean || streaming) return;

    setError('');
    setInput('');
    setStreaming(true);
    setStatusText('Connecting to ArthaAI...');

    const userMsg = { role: 'user', content: clean };
    const assistantPlaceholder = { role: 'assistant', content: '', citations: [], toolCalls: [] };

    setMessages((prev) => [...prev, userMsg, assistantPlaceholder]);

    try {
      await streamAskAI(
        {
          message: clean,
          conversationId,
          mode,
          reportIds,
          tickers,
        },
        {
          onMeta: (meta) => {
            if (meta.conversationId) setConversationId(meta.conversationId);
          },
          onStatus: (txt) => setStatusText(txt),
          onToken: (tok) => {
            setMessages((prev) => {
              const updated = [...prev];
              const lastIdx = updated.length - 1;
              updated[lastIdx] = {
                ...updated[lastIdx],
                content: updated[lastIdx].content + tok,
              };
              return updated;
            });
          },
          onDone: (doneData) => {
            if (doneData.conversationId) setConversationId(doneData.conversationId);
            setMessages((prev) => {
              const updated = [...prev];
              const lastIdx = updated.length - 1;
              updated[lastIdx] = {
                ...updated[lastIdx],
                content: doneData.answer || updated[lastIdx].content,
                citations: doneData.citations || [],
                toolCalls: doneData.toolCalls || [],
              };
              return updated;
            });
          },
          onError: (err) => {
            setError(err.message);
          },
        }
      );
    } catch (err) {
      setError(err.message);
      setMessages((prev) => {
        const updated = [...prev];
        if (updated.length > 0 && !updated[updated.length - 1].content) {
          updated.pop();
        }
        return updated;
      });
    } finally {
      setStreaming(false);
      setStatusText('');
    }
  }

  return (
    <div className="flex flex-col h-[540px] rounded-xl bg-[#0a0a0a] border border-neutral-800 overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-neutral-800 bg-[#0d0d0d] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-neutral-900 border border-neutral-700/80 flex items-center justify-center text-emerald-400">
            <Bot className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-neutral-100">{title}</h3>
            <p className="text-[11px] text-neutral-500">{subtitle}</p>
          </div>
        </div>
        {streaming && statusText && (
          <div className="flex items-center gap-1.5 text-[11px] text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1 rounded-full">
            <Loader2 className="h-3 w-3 animate-spin" />
            <span className="truncate max-w-[210px]">{statusText}</span>
          </div>
        )}
      </div>

      {/* Messages */}
      <div ref={messagesContainerRef} className="flex-1 overflow-y-auto p-4 space-y-4 bg-black">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center px-4">
            <div className="h-11 w-11 rounded-xl bg-neutral-900 border border-neutral-800 flex items-center justify-center mb-3">
              <Sparkles className="h-5 w-5 text-emerald-400" />
            </div>
            <p className="text-sm font-medium text-neutral-200">
              Ask ArthaAI about financials, red flags, or peer valuation
            </p>
            <p className="text-xs text-neutral-500 mt-1 max-w-md">
              All metrics are normalized in ₹ Crores with citations from uploaded PDFs or live NSE/BSE feeds.
            </p>
            {quickPrompts.length > 0 && (
              <div className="flex flex-wrap justify-center gap-2 mt-4 max-w-xl">
                {quickPrompts.map((qp) => (
                  <button
                    key={qp}
                    type="button"
                    onClick={() => handleSend(qp)}
                    className="text-xs px-3 py-1.5 rounded-lg bg-[#0d0d0d] hover:bg-neutral-900 hover:text-emerald-400 border border-neutral-800 hover:border-emerald-500/40 text-neutral-300 transition-colors"
                  >
                    {qp}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {m.role === 'assistant' && (
              <div className="h-7 w-7 rounded-lg bg-neutral-900 border border-neutral-800 flex items-center justify-center text-emerald-400 shrink-0 mt-0.5">
                <Bot className="h-3.5 w-3.5" />
              </div>
            )}

            <div
              className={`max-w-[85%] rounded-xl px-4 py-3 text-sm ${
                m.role === 'user'
                  ? 'bg-emerald-600 text-white border border-emerald-500/50'
                  : 'bg-[#0b0b0b] border border-neutral-800 text-neutral-200'
              }`}
            >
              {m.role === 'user' ? (
                <p className="whitespace-pre-wrap">{m.content}</p>
              ) : (
                <div className="ai-prose">
                  {m.content ? (
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
                  ) : (
                    <span className="text-neutral-500 italic text-xs">Analyzing...</span>
                  )}
                </div>
              )}

              {/* Citations */}
              {m.citations && m.citations.length > 0 && (
                <div className="mt-2.5 pt-2 border-t border-neutral-800 flex flex-wrap gap-1.5">
                  {m.citations.map((cit, cIdx) => (
                    <span
                      key={cIdx}
                      className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded bg-black text-neutral-300 border border-neutral-800"
                    >
                      {cit.type === 'report' ? (
                        <>
                          <FileText className="h-3 w-3 text-amber-400" />
                          Page {cit.pageNumber || '?'}
                        </>
                      ) : (
                        <>
                          <TrendingUp className="h-3 w-3 text-emerald-400" />
                          {cit.symbol}
                        </>
                      )}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {m.role === 'user' && (
              <div className="h-7 w-7 rounded-lg bg-neutral-900 border border-neutral-800 flex items-center justify-center text-neutral-300 shrink-0 mt-0.5">
                <UserIcon className="h-3.5 w-3.5" />
              </div>
            )}
          </div>
        ))}
      </div>

      {error && (
        <div className="px-4 py-2 bg-rose-500/10 border-t border-rose-500/25 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="p-3 border-t border-neutral-800 bg-[#0d0d0d] flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={streaming}
          placeholder="Ask about Revenue, PAT, Debt, Red Flags, or compare with peers..."
          className="flex-1 px-3.5 py-2.5 rounded-lg bg-black border border-neutral-800 text-sm text-neutral-100 placeholder:text-neutral-600 focus:outline-none focus:border-emerald-500/60"
        />
        <button
          type="submit"
          disabled={streaming || !input.trim()}
          className="px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-black font-semibold text-sm flex items-center gap-1.5 transition-colors"
        >
          {streaming ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          Ask
        </button>
      </form>
    </div>
  );
}
