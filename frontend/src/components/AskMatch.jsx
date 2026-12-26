import { API_URL } from "../config/api";
import { useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import { Bot, Send, Sparkles } from "lucide-react";



function AskMatch() {
  const { id } = useParams();

  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);

  const [messages, setMessages] = useState([
    {
      id: 1,
      type: "bot",
      text: "Hello! Ask me anything about this cricket match."
    }
  ]);

  const handleAsk = async (e) => {
    e.preventDefault();

    if (!question.trim() || loading) return;

    const userQuestion = question.trim();

    const newUserMessage = {
      id: Date.now(),
      type: "user",
      text: userQuestion
    };

    setMessages((prev) => [...prev, newUserMessage]);
    setQuestion("");
    setLoading(true);

    try {
      const response = await axios.post(
        `${API_URL}/api/matches/${id}/ask`,
        { question: userQuestion }
      );

      const botResponse = {
        id: Date.now() + 1,
        type: "bot",
        text: response.data.answer
      };

      setMessages((prev) => [...prev, botResponse]);

    } catch (error) {
      console.error("Ask Match error:", error);

      const errorMessage = {
        id: Date.now() + 1,
        type: "bot",
        text:
          error.response?.data?.message ||
          "Unable to get an answer. Please try again."
      };

      setMessages((prev) => [...prev, errorMessage]);

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900 p-5">

      {/* Heading */}
      <div className="mb-5 flex items-center gap-2">
        <Bot className="text-green-400" />

        <h2 className="text-xl font-bold">
          Ask the Match
        </h2>

        <Sparkles size={16} className="text-green-400" />
      </div>

      <p className="mb-4 text-sm text-slate-400">
        Your match assistant. Ask questions about match statistics and results.
      </p>

      {/* Chat Messages */}
      <div className="mb-5 max-h-80 space-y-3 overflow-y-auto">

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`max-w-[90%] rounded-lg p-3 text-sm ${
              msg.type === "user"
                ? "ml-auto bg-green-500 text-black"
                : "bg-slate-950 text-slate-300"
            }`}
          >
            <p className="mb-1 text-xs font-semibold">
              {msg.type === "user" ? "You" : "Match Assistant"}
            </p>

            {msg.text}
          </div>
        ))}

        {loading && (
          <div className="max-w-[90%] rounded-lg bg-slate-950 p-3 text-sm text-slate-400">
            Checking match data...
          </div>
        )}

      </div>

      {/* Question Input */}
      <form
        onSubmit={handleAsk}
        className="flex gap-2"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about the match..."
          aria-label="Ask a question about the match"
          className="min-w-0 flex-1 rounded-lg border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-green-400"
        />

        <button
          type="submit"
          disabled={!question.trim() || loading}
          aria-label="Send question"
          className="rounded-lg bg-green-500 px-4 text-black hover:bg-green-400 disabled:opacity-50"
        >
          <Send size={18} />
        </button>
      </form>

    </div>
  );
}

export default AskMatch;
