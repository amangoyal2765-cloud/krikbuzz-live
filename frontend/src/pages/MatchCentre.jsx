
import { useEffect, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import axios from "axios";
import {
  Activity,
  ArrowLeft,
  Radio,
  Wifi,
  WifiOff,
} from "lucide-react";

import Navbar from "../components/Navbar";
import Scoreboard from "../components/Scoreboard";
import BallFeed from "../components/BallFeed";
import Prediction from "../components/Prediction";
import Leaderboard from "../components/Leaderboard";
import Chat from "../components/Chat";
import AskMatch from "../components/AskMatch";

import { API_URL, WS_URL } from "../config/api";

function MatchCentre() {
  const params = useParams();
  const MATCH_ID = params.matchId || params.id;

  const [match, setMatch] = useState(null);
  const [deliveries, setDeliveries] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [connectionStatus, setConnectionStatus] = useState("Connecting...");

  const lastSequence = useRef(0);

  useEffect(() => {
    if (!MATCH_ID) {
      setConnectionStatus("Invalid match ID");
      return;
    }

    let socket;
    let reconnectTimer;
    let cancelled = false;

    lastSequence.current = 0;
    setMatch(null);
    setDeliveries([]);
    setChatMessages([]);

    const connectWebSocket = () => {
      if (cancelled) return;

      setConnectionStatus("Connecting...");

      socket = new WebSocket(
        `${WS_URL}/ws?matchId=${MATCH_ID}&since=${lastSequence.current}`
      );

      socket.onopen = () => {
        setConnectionStatus("Connected");
      };

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          if (data.type === "replay") {
            setDeliveries((previous) => {
              const existingSequences = new Set(
                previous.map((ball) => ball.seq)
              );

              const newBalls = data.balls.filter(
                (ball) => !existingSequences.has(ball.seq)
              );

              return [...previous, ...newBalls].sort(
                (a, b) => a.seq - b.seq
              );
            });

            if (data.balls.length > 0) {
              lastSequence.current = Math.max(
                lastSequence.current,
                ...data.balls.map((ball) => ball.seq)
              );
            }

            return;
          }

          if (data.type === "commentary_update") {
            setDeliveries((previous) =>
              previous.map((ball) =>
                ball.seq === data.seq
                  ? { ...ball, commentary: data.commentary }
                  : ball
              )
            );

            return;
          }

          if (data.type === "ball") {
            if (data.seq <= lastSequence.current) return;

            lastSequence.current = data.seq;

            setDeliveries((previous) => {
              if (previous.some((ball) => ball.seq === data.seq)) {
                return previous;
              }

              return [...previous, data.ball].sort(
                (a, b) => a.seq - b.seq
              );
            });

            setMatch((previous) => {
              if (!previous) return previous;

              return {
                ...previous,
                innings: data.innings ?? previous.innings,
                battingTeam:
                  data.score.battingTeam ?? previous.battingTeam,
                bowlingTeam:
                  data.score.bowlingTeam ?? previous.bowlingTeam,
                runs: data.score.runs,
                wickets: data.score.wickets,
                legalBalls: data.score.legalBalls,
                target: data.score.target ?? previous.target,
                currentSequence: data.seq,
              };
            });
          }

          if (data.type === "innings") {
            setMatch((previous) => {
              if (!previous) return previous;

              return {
                ...previous,
                innings: data.innings,
                battingTeam: data.battingTeam,
                bowlingTeam: data.bowlingTeam,
                firstInningsRuns:
                  data.firstInningsRuns ?? previous.firstInningsRuns,
                firstInningsWickets:
                  data.firstInningsWickets ?? previous.firstInningsWickets,
                target: data.target,
                runs: 0,
                wickets: 0,
                legalBalls: 0,
              };
            });
          }

          if (data.type === "prediction_settled") {
            window.dispatchEvent(
              new CustomEvent("predictionSettled", {
                detail: {
                  innings: data.innings,
                  over: data.over,
                },
              })
            );
          }

          if (data.type === "match_completed") {
            setMatch((previous) => {
              if (!previous) return previous;

              return {
                ...previous,
                status: "completed",
                result: data.result,
              };
            });
          }

          if (data.type === "chat") {
            setChatMessages((previous) => {
              const exists = previous.some(
                (msg) => msg._id === data.message._id
              );

              if (exists) return previous;

              return [...previous, data.message];
            });
          }

          if (data.type === "chat_history") {
            setChatMessages((previous) => {
              const existingIds = new Set(
                previous.map((msg) => msg._id)
              );

              const newMessages = data.messages.filter(
                (msg) => !existingIds.has(msg._id)
              );

              return [...newMessages, ...previous].sort(
                (a, b) =>
                  new Date(a.createdAt) - new Date(b.createdAt)
              );
            });
          }
        } catch (error) {
          console.error("WebSocket message error:", error);
        }
      };

      socket.onclose = () => {
        if (!cancelled) {
          setConnectionStatus("Reconnecting...");
          reconnectTimer = setTimeout(connectWebSocket, 2000);
        }
      };

      socket.onerror = () => {
        socket.close();
      };
    };

    const loadMatch = async () => {
      try {
        const matchResponse = await axios.get(
          `${API_URL}/api/matches`
        );

        const currentMatch = matchResponse.data.matches.find(
          (item) => item._id === MATCH_ID
        );

        if (!currentMatch) {
          setConnectionStatus("Match not found");
          return;
        }

        if (cancelled) return;

        setMatch(currentMatch);

        const ballsResponse = await axios.get(
          `${API_URL}/api/matches/${MATCH_ID}/balls?since=0`
        );

        if (cancelled) return;

        const previousBalls = ballsResponse.data.balls || [];

        setDeliveries(previousBalls);

        lastSequence.current = previousBalls.reduce(
          (maximum, ball) => Math.max(maximum, ball.seq),
          0
        );

        connectWebSocket();
      } catch (error) {
        console.error("Match loading error:", error);
        setConnectionStatus("Connection failed");
      }
    };

    loadMatch();

    return () => {
      cancelled = true;
      clearTimeout(reconnectTimer);

      if (socket) {
        socket.onclose = null;
        socket.close();
      }
    };
  }, [MATCH_ID]);

  const isConnected = connectionStatus === "Connected";
  const isCompleted = match?.status === "completed";

  return (
    <div className="min-h-screen bg-[#080d18] text-white">
      <Navbar />

      <main className="mx-auto max-w-[1440px] px-5 py-7 md:px-8 md:py-10">

        {/* PAGE HEADER */}
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to="/dashboard"
              className="mb-4 inline-flex items-center gap-2 text-xs font-semibold text-slate-500 transition hover:text-green-400"
            >
              <ArrowLeft size={15} />
              Back to Dashboard
            </Link>

            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-green-400/20 bg-green-400/10 text-green-400">
                <Activity size={21} />
              </div>

              <div>
                <h1 className="display-font text-2xl font-black tracking-tight md:text-3xl">
                  MATCH CENTRE
                </h1>
                <p className="mt-1 text-[10px] font-bold tracking-[0.2em] text-slate-500">
                  KRIKBUZZ LIVE BROADCAST
                </p>
              </div>
            </div>
          </div>

          <div
            className={`flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold ${
              isConnected
                ? "border-green-400/20 bg-green-400/[0.08] text-green-400"
                : "border-amber-400/20 bg-amber-400/[0.08] text-amber-400"
            }`}
          >
            {isConnected ? <Wifi size={15} /> : <WifiOff size={15} />}
            {connectionStatus}
          </div>
        </div>

        {!match ? (
          <div className="rounded-2xl border border-white/[0.07] bg-[#101827] px-6 py-16 text-center">
            {connectionStatus === "Match not found" ||
            connectionStatus === "Invalid match ID" ? (
              <>
                <p className="text-lg font-bold text-white">
                  Match unavailable
                </p>
                <p className="mt-2 text-sm text-slate-500">
                  {connectionStatus === "Invalid match ID"
                    ? "The match URL is invalid."
                    : "This match could not be found."}
                </p>
                <Link
                  to="/dashboard"
                  className="mt-6 inline-flex items-center gap-2 rounded-lg bg-green-400 px-5 py-3 text-sm font-bold text-black"
                >
                  Return to Dashboard
                  <ArrowLeft size={16} />
                </Link>
              </>
            ) : (
              <>
                <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-green-400/20 border-t-green-400" />
                <p className="text-sm text-slate-400">
                  Loading match data...
                </p>
              </>
            )}
          </div>
        ) : (
          <>
            {/* MATCH STATUS STRIP */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-[#101827] px-5 py-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
                <Radio size={15} className="text-green-400" />
                {match.matchName}
              </div>

              <div
                className={`rounded-full px-3 py-1 text-[10px] font-extrabold tracking-widest ${
                  isCompleted
                    ? "bg-slate-500/10 text-slate-400"
                    : "bg-green-400/10 text-green-400"
                }`}
              >
                {isCompleted ? "COMPLETED" : "LIVE MATCH"}
              </div>
            </div>

            {/* SCOREBOARD + BALL FEED */}
            <section className="grid min-w-0 gap-5 xl:grid-cols-[1.5fr_1fr]">
              <div className="min-w-0 overflow-hidden rounded-2xl border border-white/[0.07] bg-[#101827] p-1">
                <Scoreboard match={match} />
              </div>

              <div className="min-w-0 overflow-hidden rounded-2xl border border-white/[0.07] bg-[#101827] p-1">
                <BallFeed deliveries={deliveries} />
              </div>
            </section>

            {/* PREDICTIONS */}
            <section className="mt-6 overflow-hidden rounded-2xl border border-white/[0.07] bg-[#101827] p-1">
              <div className="border-b border-white/[0.06] px-5 py-4">
                <p className="text-[10px] font-extrabold tracking-[0.2em] text-green-400">
                  FAN ENGAGEMENT
                </p>
                <h2 className="mt-1 text-lg font-bold">
                  Match Predictions
                </h2>
              </div>
              <Prediction match={match} />
            </section>

            {/* LEADERBOARD */}
            <section className="mt-6 overflow-hidden rounded-2xl border border-white/[0.07] bg-[#101827] p-1">
              <div className="border-b border-white/[0.06] px-5 py-4">
                <p className="text-[10px] font-extrabold tracking-[0.2em] text-amber-400">
                  COMPETITION
                </p>
                <h2 className="mt-1 text-lg font-bold">
                  Fan Leaderboard
                </h2>
              </div>
              <Leaderboard />
            </section>

            {/* CHAT + ASK MATCH */}
            <section className="mt-6 grid min-w-0 gap-5 xl:grid-cols-2">
              <div className="min-w-0 overflow-hidden rounded-2xl border border-white/[0.07] bg-[#101827] p-1">
                <div className="border-b border-white/[0.06] px-5 py-4">
                  <p className="text-[10px] font-extrabold tracking-[0.2em] text-blue-400">
                    COMMUNITY
                  </p>
                  <h2 className="mt-1 text-lg font-bold">
                    Fan Chat
                  </h2>
                </div>
                <Chat
                  matchId={MATCH_ID}
                  messages={chatMessages}
                  setMessages={setChatMessages}
                />
              </div>

              <div className="min-w-0 overflow-hidden rounded-2xl border border-white/[0.07] bg-[#101827] p-1">
                <div className="border-b border-white/[0.06] px-5 py-4">
                  <p className="text-[10px] font-extrabold tracking-[0.2em] text-purple-400">
                    AI ASSISTANT
                  </p>
                  <h2 className="mt-1 text-lg font-bold">
                    Ask the Match
                  </h2>
                </div>
                <AskMatch />
              </div>
            </section>
          </>
        )}

        <footer className="mt-14 border-t border-white/[0.07] py-6 text-center text-[11px] tracking-wide text-slate-600">
          KRIKBUZZ LIVE · EVERY BALL. EVERY MOMENT.
        </footer>
      </main>
    </div>
  );
}

export default MatchCentre;
