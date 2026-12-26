
import { API_URL } from "../config/api";
import { useEffect, useState } from "react";
import axios from "axios";
import { Send, MessageCircle, ShieldCheck } from "lucide-react";

function Chat({ matchId, messages, setMessages }) {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("accessToken");

    if (!matchId || !token) {
      setLoading(false);
      setError("Please log in to access chat.");
      return;
    }

    const fetchMessages = async () => {
      try {
        const response = await axios.get(
          `${API_URL}/api/chat/${matchId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        setMessages(response.data.messages || []);
      } catch (err) {
        console.error("Chat fetch error:", err);
        setError(
          err.response?.data?.message || "Unable to load messages."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchMessages();
  }, [matchId, setMessages]);

  const handleSend = async (e) => {
    e.preventDefault();

    const text = message.trim();

    if (!text || sending) return;

    const token = localStorage.getItem("accessToken");

    if (!token) {
      setError("Please log in to send messages.");
      return;
    }

    setSending(true);
    setError("");

    try {
      const response = await axios.post(
        `${API_URL}/api/chat/${matchId}`,
        { text },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const newMessage = response.data.chatMessage;

      setMessages((previous) => {
        const exists = previous.some(
          (msg) => msg._id === newMessage._id
        );

        if (exists) return previous;

        return [...previous, newMessage];
      });

      setMessage("");
    } catch (err) {
      const status = err.response?.status;

      if (status === 422) {
        setError("Your message was rejected by moderation.");
      } else if (status === 429) {
        setError("Message limit reached. Wait a few seconds.");
      } else if (status === 503) {
        setError("Moderation is temporarily unavailable.");
      } else if (status === 401) {
        setError("Session expired. Please log in again.");
      } else {
        setError(
          err.response?.data?.message || "Failed to send message."
        );
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="overflow-hidden rounded-xl bg-[#101827]">
      {/* HEADER */}
      <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-blue-400/10 p-2.5 text-blue-400">
            <MessageCircle size={19} />
          </div>

          <div>
            <h2 className="text-sm font-bold text-white">
              Fan Community
            </h2>
            <p className="mt-1 text-[10px] font-semibold tracking-widest text-slate-500">
              MATCH DISCUSSION
            </p>
          </div>
        </div>

        <span className="flex items-center gap-1.5 rounded-full border border-green-400/20 bg-green-400/[0.07] px-2.5 py-1.5 text-[9px] font-bold tracking-widest text-green-400">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-400" />
          CHAT
        </span>
      </div>

      <div className="p-4 md:p-5">
        {/* MESSAGES */}
        <div className="mb-5 max-h-[360px] min-h-[180px] space-y-3 overflow-y-auto">
          {loading && (
            <div className="py-10 text-center">
              <div className="mx-auto mb-3 h-6 w-6 animate-spin rounded-full border-2 border-blue-400/20 border-t-blue-400" />
              <p className="text-xs text-slate-500">
                Loading conversations...
              </p>
            </div>
          )}

          {!loading && messages.length === 0 && (
            <div className="py-10 text-center">
              <MessageCircle
                size={25}
                className="mx-auto mb-3 text-slate-600"
              />
              <p className="text-sm font-semibold text-slate-300">
                Start the conversation
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Share your thoughts about the match.
              </p>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg._id}
              className="rounded-xl border border-white/[0.06] bg-[#080d18] p-3.5 transition hover:border-white/[0.12]"
            >
              <div className="mb-2 flex items-center gap-2">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-400/10 text-[10px] font-black text-blue-400">
                  {(msg.name || msg.user?.name || "F")
                    .charAt(0)
                    .toUpperCase()}
                </div>

                <p className="text-xs font-bold text-blue-300">
                  {msg.name || msg.user?.name || "Fan"}
                </p>
              </div>

              <p className="break-words pl-9 text-xs leading-6 text-slate-300">
                {msg.text}
              </p>
            </div>
          ))}
        </div>

        {/* ERROR */}
        {error && (
          <div className="mb-4 rounded-xl border border-red-400/20 bg-red-400/[0.07] p-3 text-xs leading-5 text-red-300">
            {error}
          </div>
        )}

        {/* MESSAGE INPUT */}
        <form onSubmit={handleSend}>
          <div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#080d18] p-2 transition focus-within:border-green-400/40">
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Share your thoughts..."
              aria-label="Chat message"
              maxLength={500}
              className="min-w-0 flex-1 bg-transparent px-2 py-2 text-xs text-white outline-none placeholder:text-slate-600"
            />

            <button
              type="submit"
              disabled={!message.trim() || sending}
              aria-label="Send message"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-green-400 text-[#07120c] transition hover:bg-green-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send size={17} />
            </button>
          </div>

          <div className="mt-3 flex items-center justify-between">
            <span className="text-[10px] text-slate-600">
              {message.length}/500 characters
            </span>

            <span className="flex items-center gap-1 text-[10px] text-slate-500">
              <ShieldCheck size={12} className="text-green-400" />
              Moderated community
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}

export default Chat;
