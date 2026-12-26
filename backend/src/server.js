
require("dotenv").config();

const http = require("http");
const { WebSocketServer, WebSocket } = require("ws");

const app = require("./app");
const connectDB = require("./config/db");
const Match = require("./models/Match");
const Ball = require("./models/Ball");
const Chat = require("./models/Chat");
const { startMatchSimulator } = require("./services/matchSimulator");

const PORT = process.env.PORT || 8000;

const server = http.createServer(app);

const wss = new WebSocketServer({
  server,
  path: "/ws",
});

const sendEvent = (client, event) => {
  if (client.readyState === WebSocket.OPEN) {
    client.send(JSON.stringify(event));
  }
};

// Broadcast cricket events, buffering them during replay.
const broadcast = (event) => {
  wss.clients.forEach((client) => {
    if (
      client.readyState !== WebSocket.OPEN ||
      client.matchId !== event.matchId
    ) {
      return;
    }

    if (client.isReplaying) {
      client.pendingEvents.push(event);
      return;
    }

    sendEvent(client, event);
  });
};

// Broadcast chat messages.
const broadcastChat = (message) => {
  const event = {
    type: "chat",
    matchId: message.matchId,
    message,
  };

  wss.clients.forEach((client) => {
    if (
      client.readyState === WebSocket.OPEN &&
      client.matchId === message.matchId
    ) {
      sendEvent(client, event);
    }
  });
};

app.locals.broadcast = broadcast;
app.locals.broadcastChat = broadcastChat;

// WebSocket connection and sequence-based replay.
wss.on("connection", async (ws, req) => {
  try {
    const url = new URL(req.url, "http://localhost");

    const matchId = url.searchParams.get("matchId");
    const since = Number(url.searchParams.get("since") || 0);

    if (
      !matchId ||
      !Number.isSafeInteger(since) ||
      since < 0
    ) {
      ws.close(1008, "Invalid matchId or sequence");
      return;
    }

    if (!/^[a-f\d]{24}$/i.test(matchId)) {
      ws.close(1008, "Invalid match ID");
      return;
    }

    ws.matchId = matchId;
    ws.isReplaying = true;
    ws.pendingEvents = [];

    const match = await Match.findById(matchId).lean();

    if (!match) {
      ws.close(1008, "Match not found");
      return;
    }

    // Fetch missed balls in sequence order.
    const missedBalls = await Ball.find({
      match: matchId,
      seq: { $gt: since },
    })
      .sort({ seq: 1 })
      .lean();

    if (ws.readyState !== WebSocket.OPEN) return;

    const replaySequence = missedBalls.reduce(
      (maximum, ball) => Math.max(maximum, ball.seq),
      since
    );

    sendEvent(ws, {
      type: "replay",
      matchId,
      balls: missedBalls,
      currentSequence: match.currentSequence,
    });

    // Send recent chat history.
    const recentMessages = await Chat.find({
      match: matchId,
    })
      .sort({ createdAt: -1 })
      .limit(100)
      .populate("user", "name role")
      .lean();

    if (ws.readyState !== WebSocket.OPEN) return;

    sendEvent(ws, {
      type: "chat_history",
      matchId,
      messages: recentMessages.reverse(),
    });

    // Flush live events received while replay was loading.
    const pendingEvents = ws.pendingEvents;

    ws.pendingEvents = [];
    ws.isReplaying = false;

    pendingEvents
      .filter(
        (event) =>
          event.type !== "ball" ||
          event.seq > replaySequence
      )
      .sort((a, b) => {
        if (a.type === "ball" && b.type === "ball") {
          return a.seq - b.seq;
        }

        return 0;
      })
      .forEach((event) => sendEvent(ws, event));

    console.log(
      `WebSocket connected: ${matchId} | ` +
      `Replayed: ${missedBalls.length} | ` +
      `Pending events: ${pendingEvents.length}`
    );
  } catch (error) {
    console.error("WebSocket error:", error.message);

    if (ws.readyState === WebSocket.OPEN) {
      ws.close(1011, "Server error");
    }
  }
});

const startServer = async () => {
  try {
    await connectDB();

    server.listen(PORT, async () => {
      console.log(`Krikbuzz backend running on port ${PORT}`);
      console.log(`WebSocket server running at ws://localhost:${PORT}/ws`);

      // Resume all live matches after backend startup.
      try {
        const liveMatches = await Match.find({
          status: "live",
        }).select("_id");

        if (liveMatches.length === 0) {
          console.log("No live matches to resume.");
          return;
        }

        console.log(
          `Found ${liveMatches.length} live match(es). Resuming simulators...`
        );

        for (const match of liveMatches) {
          startMatchSimulator(match._id.toString(), broadcast);
        }
      } catch (error) {
        console.error(
          "Could not resume live match simulators:",
          error.message
        );
      }
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
