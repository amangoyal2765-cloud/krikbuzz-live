import { API_URL } from "../config/api";
import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { Target } from "lucide-react";


function Prediction({ match }) {
  const [selectedBucket, setSelectedBucket] = useState("");
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const buckets = ["0-5", "6-10", "11+"];

  const token = localStorage.getItem("accessToken");

  const expectedOver =
    Math.floor((match?.legalBalls || 0) / 6) +
    ((match?.legalBalls || 0) % 6 === 0 ? 0 : 1);

  // Fetch predictions belonging to the logged-in user.
  const fetchPredictions = useCallback(async () => {
    const currentToken = localStorage.getItem("accessToken");

    if (!currentToken) {
      setFetching(false);
      return;
    }

    try {
      const response = await axios.get(
        `${API_URL}/api/predictions/my`,
        {
          headers: {
            Authorization: `Bearer ${currentToken}`,
          },
        }
      );

      setPredictions(response.data.predictions || []);
      setError("");
    } catch (err) {
      console.error("Prediction fetch error:", err);
      setError("Unable to load your predictions.");
    } finally {
      setFetching(false);
    }
  }, []);

  // Initial fetch and automatic refresh after settlement.
  useEffect(() => {
    fetchPredictions();

    const handlePredictionSettled = () => {
      fetchPredictions();
    };

    window.addEventListener(
      "predictionSettled",
      handlePredictionSettled
    );

    return () => {
      window.removeEventListener(
        "predictionSettled",
        handlePredictionSettled
      );
    };
  }, [fetchPredictions, match?._id]);

  const existingPrediction = predictions.find(
    (prediction) =>
      prediction.match?._id === match?._id &&
      prediction.innings === match?.innings &&
      prediction.over === expectedOver
  );

  const handlePrediction = async () => {
    setError("");
    setSuccess("");

    const currentToken = localStorage.getItem("accessToken");

    if (!currentToken) {
      setError("Please log in to submit a prediction.");
      return;
    }

    if (!selectedBucket) {
      setError("Please select a prediction first.");
      return;
    }

    if (match?.status !== "live") {
      setError("Predictions are only available during a live match.");
      return;
    }

    if (existingPrediction) {
      setError("You have already predicted this over.");
      return;
    }

    try {
      setLoading(true);

      const response = await axios.post(
        `${API_URL}/api/predictions/${match._id}`,
        {
          innings: match.innings,
          over: expectedOver,
          bucket: selectedBucket,
        },
        {
          headers: {
            Authorization: `Bearer ${currentToken}`,
          },
        }
      );

      setSuccess("Prediction submitted successfully!");
      setSelectedBucket("");

      await fetchPredictions();

      console.log("Prediction submitted:", response.data.prediction);
    } catch (err) {
      console.error("Prediction submission error:", err);

      const status = err.response?.status;

      if (status === 409) {
        setError("You have already predicted this over.");
      } else if (status === 401) {
        setError("Your session has expired. Please log in again.");
      } else {
        setError(
          err.response?.data?.message ||
          "Failed to submit prediction."
        );
      }

      await fetchPredictions();
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    if (status === "correct") return "text-green-400";
    if (status === "incorrect") return "text-red-400";
    return "text-yellow-400";
  };

  const matchPredictions = predictions.filter(
    (prediction) => prediction.match?._id === match?._id
  );

  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900 p-5">
      <div className="mb-5 flex items-center gap-2">
        <Target className="text-green-400" />

        <h2 className="text-xl font-bold">
          Predict Next Over
        </h2>
      </div>

      <div className="mb-4 flex flex-wrap justify-between gap-2 text-sm text-slate-400">
        <span>Innings: {match?.innings}</span>
        <span>Over: {expectedOver + 1} (displayed over number)</span>
      </div>

      <p className="mb-4 text-sm text-slate-400">
        How many runs will be scored in the next over?
      </p>

      {error && (
        <p className="mb-4 rounded-lg bg-red-500/10 p-3 text-sm text-red-400">
          {error}
        </p>
      )}

      {success && (
        <p className="mb-4 rounded-lg bg-green-500/10 p-3 text-sm text-green-400">
          {success}
        </p>
      )}

      {existingPrediction ? (
        <div className="rounded-lg border border-green-500/20 bg-green-500/10 p-4">
          <p className="text-sm text-slate-300">
            Your prediction for this over:
          </p>

          <p className="mt-2 text-xl font-bold text-green-400">
            {existingPrediction.bucket} runs
          </p>

          <p
            className={`mt-2 text-sm font-semibold ${getStatusColor(
              existingPrediction.status
            )}`}
          >
            Status: {existingPrediction.status}
          </p>

          <p className="mt-1 text-sm text-slate-400">
            Actual runs: {existingPrediction.actualRuns ?? "Pending"}
          </p>

          <p className="mt-1 text-sm text-slate-400">
            Points: {existingPrediction.points}
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-3">
            {buckets.map((bucket) => (
              <button
                key={bucket}
                onClick={() => {
                  setSelectedBucket(bucket);
                  setError("");
                  setSuccess("");
                }}
                disabled={loading || match?.status !== "live"}
                className={`rounded-lg border px-3 py-4 font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  selectedBucket === bucket
                    ? "border-green-400 bg-green-500 text-black"
                    : "border-white/10 bg-slate-950 text-white hover:border-green-400"
                }`}
              >
                {bucket}
              </button>
            ))}
          </div>

          <button
            onClick={handlePrediction}
            disabled={
              loading ||
              fetching ||
              match?.status !== "live"
            }
            className="mt-5 w-full rounded-lg bg-green-500 py-3 font-semibold text-black hover:bg-green-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading
              ? "Submitting..."
              : fetching
                ? "Loading..."
                : "Submit Prediction"}
          </button>
        </>
      )}

      {match?.status !== "live" && (
        <p className="mt-3 text-center text-xs text-red-400">
          Predictions are closed because this match is not live.
        </p>
      )}

      <p className="mt-3 text-center text-xs text-slate-500">
        Only one prediction is allowed per over.
      </p>

      {/* Previous predictions */}
      <div className="mt-6 border-t border-white/10 pt-5">
        <h3 className="mb-3 font-semibold">
          Your Prediction History
        </h3>

        {matchPredictions.length === 0 ? (
          <p className="text-sm text-slate-500">
            No predictions submitted yet.
          </p>
        ) : (
          <div className="space-y-3">
            {matchPredictions.map((prediction) => (
              <div
                key={prediction._id}
                className="flex items-center justify-between gap-3 rounded-lg bg-slate-950 p-3"
              >
                <div>
                  <p className="text-sm font-semibold">
                    Innings {prediction.innings} · Over{" "}
                    {prediction.over + 1}
                  </p>

                  <p className="text-xs text-slate-400">
                    Predicted: {prediction.bucket} runs
                  </p>

                  <p className="text-xs text-slate-400">
                    Actual: {prediction.actualRuns ?? "Pending"}
                  </p>
                </div>

                <div className="text-right">
                  <p
                    className={`text-sm font-semibold ${getStatusColor(
                      prediction.status
                    )}`}
                  >
                    {prediction.status}
                  </p>

                  <p className="text-xs text-slate-400">
                    {prediction.points} points
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Prediction;
