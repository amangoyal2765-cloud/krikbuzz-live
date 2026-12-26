
import { API_URL } from "../config/api";
import { useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import { Bot, Send, Sparkles, User, BrainCircuit } from "lucide-react";

function AskMatch() {
  const params = useParams();
  const id = params.matchId || params.id;

  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);

  const [messages, setMessages] = useState([
    {
      id: 1,
      type: "bot",
      text: "Hello! Ask me anything about this cricket match.",
    },
  ]);

  const handleAsk = async (e) => {
    e.preventDefault();

    if (!question.trim() || loading) return;

    const userQuestion = question.trim();

    const newUserMessage = {
      id: Date.now(),
      type: "user",
      text: userQuestion,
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
        text: response.data.answer,
      };

      setMessages((prev) => [...prev, botResponse]);
    } catch (error) {
      console.error("Ask Match error:", error);

      const errorMessage = {
        id: Date.now() + 1,
        type: "bot",
        text:
          error.response?.data?.message ||
          "Unable to get an answer. Please try again.",
      };

      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="overflow-hidden rounded-xl bg-[#101827]">
      {/* HEADER */}
      <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-purple-400/10 p-2.5 text-purple-400">
            <BrainCircuit size={20} />
          </div>

          <div>
            <h2 className="text-sm font-bold text-white">
              Ask the Match
            </h2>
            <p className="mt-1 text-[10px] font-semibold tracking-widest text-slate-500">
              AI MATCH ASSISTANT
            </p>
          </div>
        </div>

        <span className="flex items-center gap-1.5 rounded-full border border-purple-400/20 bg-purple-400/[0.07] px-2.5 py-1.5 text-[9px] font-bold tracking-widest text-purple-400">
          <Sparkles size={12} />
          AI POWERED
        </span>
      </div>

      <div className="p-4 md:p-5">
        {/* INTRO */}
        <div className="mb-5 rounded-xl border border-purple-400/10 bg-purple-400/[0.05] p-4">
          <div className="flex items-center gap-2 text-purple-400">
            <Bot size={17} />
            <span className="text-xs font-bold">
              Your Cricket Assistant
            </span>
          </div>

          <p className="mt-2 text-xs leading-6 text-slate-400">
            Ask questions about match statistics, scores, performances
            and results.
          </p>
        </div>

        {/* CONVERSATION */}
        <div className="mb-5 max-h-[360px] min-h-[220px] space-y-4 overflow-y-auto">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-2.5 ${
                msg.type === "user" ? "flex-row-reverse" : ""
              }`}
            >
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                  msg.type === "user"
                    ? "bg-green-400/10 text-green-400"
                    : "bg-purple-400/10 text-purple-400"
                }`}
              >
                {msg.type === "user" ? (
                  <User size={16} />
                ) : (
                  <Bot size={17} />
                )}
              </div>

              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                  msg.type === "user"
                    ? "rounded-tr-sm bg-green-400 text-[#07120c]"
                    : "rounded-tl-sm border border-white/[0.06] bg-[#080d18] text-slate-300"
                }`}
              >
                <p
                  className={`mb-1 text-[9px] font-extrabold tracking-widest ${
                    msg.type === "user"
                      ? "text-black/60"
                      : "text-purple-400"
                  }`}
                >
                  {msg.type === "user" ? "YOU" : "MATCH ASSISTANT"}
                </p>

                <p className="whitespace-pre-wrap break-words text-xs leading-6">
                  {msg.text}
                </p>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-purple-400/10 text-purple-400">
                <Bot size={17} />
              </div>

              <div className="rounded-2xl rounded-tl-sm border border-white/[0.06] bg-[#080d18] px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="flex gap-1">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-purple-400" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-purple-400 [animation-delay:150ms]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-purple-400 [animation-delay:300ms]" />
                  </span>
                  <span className="text-[10px] text-slate-500">
                    Checking match data...
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* INPUT */}
        <form onSubmit={handleAsk}>
          <div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#080d18] p-2 transition focus-within:border-purple-400/40">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask about the match..."
              aria-label="Ask a question about the match"
              className="min-w-0 flex-1 bg-transparent px-2 py-2 text-xs text-white outline-none placeholder:text-slate-600"
            />

            <button
              type="submit"
              disabled={!question.trim() || loading}
              aria-label="Send question"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-purple-400 text-[#10091a] transition hover:bg-purple-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send size={17} />
            </button>
          </div>
        </form>

        <p className="mt-3 text-center text-[10px] text-slate-600">
          AI answers are based on available match data.
        </p>
      </div>
    </div>
  );
}

export default AskMatch;
