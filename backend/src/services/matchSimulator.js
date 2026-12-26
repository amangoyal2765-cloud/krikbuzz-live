
const mongoose = require("mongoose");

const { generateBallCommentary } = require("./aiCommentary");
const Match = require("../models/Match");
const Ball = require("../models/Ball");
const { settlePredictions } = require("./predictionSettlement");

const activeSimulators = new Map();

const TICK_INTERVAL = 3000;
const MAX_RETRIES = 5;
const BASE_RETRY_DELAY = 500;
const MAX_RETRY_DELAY = 8000;

class SimulatorConflictError extends Error {
  constructor(message) {
    super(message);
    this.name = "SimulatorConflictError";
  }
}

const sleep = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

// Detect retryable MongoDB errors.
const isRetryableMongoError = (error, visited = new Set()) => {
  if (!error || typeof error !== "object") {
    return false;
  }

  if (visited.has(error)) {
    return false;
  }

  visited.add(error);

  const retryableCodes = [
    "EAI_AGAIN",
    "ECONNRESET",
    "ECONNREFUSED",
    "ETIMEDOUT",
    "ENOTFOUND",
    "ESOCKET",
  ];

  if (retryableCodes.includes(error.code)) {
    return true;
  }

  const name = error.name || "";

  if (
    name === "MongoNetworkError" ||
    name === "MongoServerSelectionError" ||
    name === "MongoPoolClearedError"
  ) {
    return true;
  }

  // Unknown commit results must not cause a blind new transaction.
  if (error.hasErrorLabel?.("UnknownTransactionCommitResult")) {
    return false;
  }

  if (error.hasErrorLabel?.("TransientTransactionError")) {
    return true;
  }

  const message = error.message || "";

  if (
    /connection.*interrupted/i.test(message) ||
    /server monitor timeout/i.test(message) ||
    /server selection timed out/i.test(message) ||
    /connection reset/i.test(message) ||
    /socket.*closed/i.test(message)
  ) {
    return true;
  }

  return (
    isRetryableMongoError(error.cause, visited) ||
    isRetryableMongoError(error.error, visited)
  );
};

// Generate the outcome once so transaction callback retries
// do not generate a different ball.
const generateBallOutcome = () => {
  const outcomes = [0, 0, 1, 1, 1, 2, 2, 3, 4, 4, 6];

  const isWicket = Math.random() < 0.06;

  const runs = isWicket
    ? 0
    : outcomes[Math.floor(Math.random() * outcomes.length)];

  return { runs, isWicket };
};

// Execute one atomic ball transaction with bounded retries.
const runBallTransaction = async (matchId) => {
  let lastError;

  const outcome = generateBallOutcome();

  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    let session;

    try {
      session = await mongoose.startSession();

      let transactionResult;

      await session.withTransaction(
        async () => {
          const match = await Match.findById(matchId).session(session);

          if (!match || match.status !== "live") {
            throw new SimulatorConflictError(
              "Match is no longer live."
            );
          }

          const { runs, isWicket } = outcome;

          const seq = match.currentSequence + 1;
          const legalBalls = match.legalBalls + 1;
          const over = Math.floor(match.legalBalls / 6);
          const ballInOver = (match.legalBalls % 6) + 1;

          const [ball] = await Ball.create(
            [
              {
                match: matchId,
                innings: match.innings,
                seq,
                over,
                ballInOver,
                batsman: "Demo Batter",
                bowler: "Demo Bowler",
                runs,
                extras: 0,
                isWicket,
                wicketType: isWicket ? "caught" : "",
                isLegal: true,
                commentary: isWicket
                  ? "OUT! The batter has been dismissed!"
                  : `${runs} run${runs === 1 ? "" : "s"} scored.`,
              },
            ],
            { session }
          );

          const updatedMatch = await Match.findOneAndUpdate(
            {
              _id: matchId,
              currentSequence: match.currentSequence,
              innings: match.innings,
              status: "live",
            },
            {
              $inc: {
                runs,
                wickets: isWicket ? 1 : 0,
              },
              $set: {
                legalBalls,
                currentSequence: seq,
              },
            },
            {
              returnDocument: "after",
              session,
            }
          );

          if (!updatedMatch) {
            throw new SimulatorConflictError(
              "Match changed during ball generation."
            );
          }

          transactionResult = {
            ball,
            updatedMatch,
            seq,
            over,
            ballInOver,
          };
        },
        {
          readConcern: { level: "snapshot" },
          writeConcern: { w: "majority" },
          readPreference: "primary",
        }
      );

      return transactionResult;
    } catch (error) {
      lastError = error;

      console.error("MongoDB transaction error details:", {
        name: error.name,
        code: error.code,
        message: error.message,
        labels: error.errorLabels,
        causeName: error.cause?.name,
        causeCode: error.cause?.code,
      });

      if (error instanceof SimulatorConflictError) {
        throw error;
      }

      if (!isRetryableMongoError(error)) {
        throw error;
      }

      if (attempt === MAX_RETRIES - 1) {
        console.error(
          `MongoDB transaction failed after ${MAX_RETRIES} attempts.`
        );
        break;
      }

      const delay = Math.min(
        BASE_RETRY_DELAY * Math.pow(2, attempt),
        MAX_RETRY_DELAY
      );

      console.warn(
        `MongoDB retry ${attempt + 1}/${MAX_RETRIES} ` +
        `for match ${matchId} in ${delay}ms: ${error.message}`
      );

      await sleep(delay);
    } finally {
      if (session) {
        try {
          await session.endSession();
        } catch (sessionError) {
          console.error(
            "Failed to close MongoDB session:",
            sessionError.message
          );
        }
      }
    }
  }

  throw lastError || new Error("Ball transaction failed.");
};

const stopSimulator = (matchId) => {
  const simulator = activeSimulators.get(matchId);

  if (simulator) {
    clearInterval(simulator.interval);
    activeSimulators.delete(matchId);

    console.log("Simulator stopped for:", matchId);
  }
};

// Optional callback runs when this match is completed.
const startMatchSimulator = (
  matchId,
  broadcast,
  onMatchCompleted = null
) => {
  if (activeSimulators.has(matchId)) {
    console.log("Simulator already running for:", matchId);
    return;
  }

  if (typeof broadcast !== "function") {
    throw new Error("Simulator requires a valid broadcast function");
  }

  console.log("Starting ball simulator for:", matchId);

  const simulator = {
    interval: null,
    isTickRunning: false,
  };

  const tick = async () => {
    if (simulator.isTickRunning) {
      return;
    }

    simulator.isTickRunning = true;

    try {
      const result = await runBallTransaction(matchId);

      const {
        ball,
        updatedMatch,
        over,
        ballInOver,
        seq,
      } = result;

      const event = {
        type: "ball",
        matchId: matchId.toString(),
        seq,
        innings: updatedMatch.innings,
        ball,
        score: {
          runs: updatedMatch.runs,
          wickets: updatedMatch.wickets,
          legalBalls: updatedMatch.legalBalls,
          overs:
            `${Math.floor(updatedMatch.legalBalls / 6)}.` +
            `${updatedMatch.legalBalls % 6}`,
          battingTeam: updatedMatch.battingTeam,
          bowlingTeam: updatedMatch.bowlingTeam,
          target: updatedMatch.target,
        },
      };

      // Broadcast only after the transaction commits.
      broadcast(event);

      // AI commentary must not block ball generation.
      generateBallCommentary(ball, updatedMatch, broadcast)
        .catch((error) => {
          console.error("AI commentary error:", error.message);
        });

      console.log(
        `Innings ${updatedMatch.innings} | Ball ${seq}: ` +
        `${updatedMatch.battingTeam} ` +
        `${updatedMatch.runs}/${updatedMatch.wickets}`
      );

      const inningsOver =
        updatedMatch.wickets >= 10 ||
        updatedMatch.legalBalls >= 120;

      const targetReached =
        updatedMatch.innings === 2 &&
        updatedMatch.runs >= updatedMatch.target;

      // Settle predictions after an over or innings finishes.
      if (ballInOver === 6 || inningsOver || targetReached) {
        try {
          const settlement = await settlePredictions(
            matchId,
            updatedMatch.innings,
            over
          );

          if (settlement.success) {
            broadcast({
              type: "prediction_settled",
              matchId: matchId.toString(),
              innings: updatedMatch.innings,
              over,
            });

            console.log(
              `Prediction settlement notification sent | ` +
              `Innings ${updatedMatch.innings} | Over ${over} | ` +
              `Updated: ${settlement.updated}`
            );
          }
        } catch (error) {
          console.error(
            "Prediction settlement error:",
            error.message
          );
        }
      }

      // First innings ends: switch teams and set the target.
      if (updatedMatch.innings === 1 && inningsOver) {
        const target = updatedMatch.runs + 1;

        const secondInnings = await Match.findOneAndUpdate(
          {
            _id: matchId,
            innings: 1,
            status: "live",
          },
          {
            $set: {
              firstInningsRuns: updatedMatch.runs,
              firstInningsWickets: updatedMatch.wickets,
              innings: 2,
              battingTeam: updatedMatch.bowlingTeam,
              bowlingTeam: updatedMatch.battingTeam,
              runs: 0,
              wickets: 0,
              legalBalls: 0,
              target,
            },
          },
          { returnDocument: "after" }
        );

        if (!secondInnings) {
          throw new Error("Failed to start second innings.");
        }

        broadcast({
          type: "innings",
          matchId: matchId.toString(),
          innings: 2,
          battingTeam: secondInnings.battingTeam,
          bowlingTeam: secondInnings.bowlingTeam,
          firstInningsRuns: secondInnings.firstInningsRuns,
          firstInningsWickets: secondInnings.firstInningsWickets,
          target,
          message: `Second innings started. Target: ${target}`,
        });

        console.log(
          `First innings complete. Target: ${target}. ` +
          `${secondInnings.battingTeam} batting now.`
        );

        return;
      }

      // Second innings completion.
      if (updatedMatch.innings === 2) {
        if (targetReached || inningsOver) {
          let result;

          if (targetReached) {
            const wicketsRemaining = 10 - updatedMatch.wickets;

            result =
              `${updatedMatch.battingTeam} won by ` +
              `${wicketsRemaining} wickets`;
          } else if (
            updatedMatch.runs === updatedMatch.firstInningsRuns
          ) {
            result = "Match tied";
          } else {
            const runsDifference =
              updatedMatch.firstInningsRuns - updatedMatch.runs;

            result =
              `${updatedMatch.bowlingTeam} won by ` +
              `${runsDifference} runs`;
          }

          const completedMatch = await Match.findOneAndUpdate(
            {
              _id: matchId,
              innings: 2,
              status: "live",
            },
            {
              $set: {
                status: "completed",
                result,
              },
            },
            { returnDocument: "after" }
          );

          if (completedMatch) {
            broadcast({
              type: "match_completed",
              matchId: matchId.toString(),
              result,
            });

            stopSimulator(matchId);
            console.log("Match completed:", result);

            // Start the next demo only after successful completion.
            if (typeof onMatchCompleted === "function") {
              Promise.resolve()
                .then(() => onMatchCompleted(completedMatch))
                .catch((error) => {
                  console.error(
                    "Could not start the next demo match:",
                    error.message
                  );
                });
            }
          }
        }
      }

      if (updatedMatch.status !== "live") {
        stopSimulator(matchId);
      }
    } catch (error) {
      if (error instanceof SimulatorConflictError) {
        console.warn(
          "Simulator skipped a conflicting tick:",
          error.message
        );
      } else {
        console.error("Simulator error:", error.message);

        if (
          error.name === "CastError" ||
          error.name === "ValidationError"
        ) {
          stopSimulator(matchId);
        }
      }
    } finally {
      simulator.isTickRunning = false;
    }
  };

  simulator.interval = setInterval(tick, TICK_INTERVAL);
  activeSimulators.set(matchId, simulator);

  // Generate the first ball immediately.
  tick();
};

module.exports = {
  startMatchSimulator,
  stopSimulator,
};
