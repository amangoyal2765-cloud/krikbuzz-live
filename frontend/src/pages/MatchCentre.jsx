
import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";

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

          // Handle missed deliveries after reconnecting.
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

          // Handle AI-generated commentary updates.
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

          // Handle new deliveries.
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

          // Handle innings transition.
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

          // Handle prediction settlement.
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

          // Handle match completion.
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

          // Handle incoming chat messages.
          if (data.type === "chat") {
            setChatMessages((previous) => {
              const exists = previous.some(
                (msg) => msg._id === data.message._id
              );

              if (exists) return previous;

              return [...previous, data.message];
            });
          }

          // Handle chat history.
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

          reconnectTimer = setTimeout(
            connectWebSocket,
            2000
          );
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

  return (
    <div className="min-h-screen bg-slate-950 p-6 text-white">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">
          Live Match Centre
        </h1>

        <span
          className={`rounded-full px-4 py-2 text-sm font-semibold ${
            connectionStatus === "Connected"
              ? "bg-green-500/10 text-green-400"
              : "bg-yellow-500/10 text-yellow-400"
          }`}
        >
          {connectionStatus}
        </span>
      </div>

      {match ? (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <Scoreboard match={match} />
            <BallFeed deliveries={deliveries} />
          </div>

          <div className="mt-6">
            <Prediction match={match} />
          </div>

          <div className="mt-6">
            <Leaderboard />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <Chat
              matchId={MATCH_ID}
              messages={chatMessages}
              setMessages={setChatMessages}
            />

            <AskMatch />
          </div>
        </>
      ) : (
        <p className="text-slate-400">
          {connectionStatus === "Match not found"
            ? "Match not found."
            : "Loading match data..."}
        </p>
      )}
    </div>
  );
}

export default MatchCentre;
