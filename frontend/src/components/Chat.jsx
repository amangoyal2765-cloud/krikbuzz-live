import { API_URL } from "../config/api";
import { useEffect, useState } from "react";
import axios from "axios";
import { Send, MessageCircle } from "lucide-react";



function Chat({ matchId, messages, setMessages }) {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  // Fetch existing messages from MongoDB.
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

  // Send a message to the backend.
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
    <div className="rounded-2xl border border-white/10 bg-slate-900 p-5">

      <div className="mb-5 flex items-center gap-2">
        <MessageCircle className="text-green-400" />

        <h2 className="text-xl font-bold">
          Fan Community Chat
        </h2>
      </div>

      <div className="mb-5 max-h-80 space-y-3 overflow-y-auto">

        {loading && (
          <p className="text-sm text-slate-400">
            Loading messages...
          </p>
        )}

        {!loading && messages.length === 0 && (
          <p className="text-sm text-slate-400">
            No messages yet. Start the conversation.
          </p>
        )}

        {messages.map((msg) => (
          <div
            key={msg._id}
            className="rounded-lg bg-slate-950 p-3"
          >
            <p className="mb-1 text-sm font-semibold text-green-400">
              {msg.name || msg.user?.name || "Fan"}
            </p>

            <p className="text-sm text-slate-300">
              {msg.text}
            </p>
          </div>
        ))}

      </div>

      {error && (
        <p className="mb-3 text-sm text-red-400">
          {error}
        </p>
      )}

      <form onSubmit={handleSend} className="flex gap-2">

        <input
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Share your thoughts..."
          aria-label="Chat message"
          maxLength={500}
          className="min-w-0 flex-1 rounded-lg border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-green-400"
        />

        <button
          type="submit"
          disabled={!message.trim() || sending}
          aria-label="Send message"
          className="rounded-lg bg-green-500 px-4 text-black hover:bg-green-400 disabled:opacity-50"
        >
          <Send size={18} />
        </button>

      </form>

    </div>
  );
}

export default Chat;
