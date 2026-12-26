
import { API_URL } from "../config/api";
import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import {
  Target,
  CheckCircle2,
  Clock3,
  Trophy,
  Sparkles,
} from "lucide-react";

function Prediction({ match }) {
  const [selectedBucket, setSelectedBucket] = useState("");
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const buckets = ["0-5", "6-10", "11+"];

  const expectedOver =
    Math.floor((match?.legalBalls || 0) / 6) +
    ((match?.legalBalls || 0) % 6 === 0 ? 0 : 1);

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
    return "text-amber-400";
  };

  const getStatusLabel = (status) => {
    if (status === "correct") return "CORRECT";
    if (status === "incorrect") return "INCORRECT";
    return "PENDING";
  };

  const matchPredictions = predictions.filter(
    (prediction) => prediction.match?._id === match?._id
  );

  return (
    <div className="overflow-hidden rounded-xl bg-[#101827]">
      {/* HEADER */}
      <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-green-400/10 p-2.5 text-green-400">
            <Target size={20} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white">
              Predict Next Over
            </h2>
            <p className="mt-1 text-[10px] font-semibold tracking-widest text-slate-500">
              MAKE YOUR CALL
            </p>
          </div>
        </div>

        <Sparkles size={18} className="text-amber-400" />
      </div>

      <div className="p-5 md:p-6">
        {/* OVER DETAILS */}
        <div className="mb-5 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-white/[0.07] bg-[#080d18] p-4">
            <p className="text-[10px] font-bold tracking-widest text-slate-500">
              INNINGS
            </p>
            <p className="display-font mt-2 text-xl font-black text-white">
              {match?.innings || "-"}
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.07] bg-[#080d18] p-4">
            <p className="text-[10px] font-bold tracking-widest text-slate-500">
              OVER
            </p>
            <p className="display-font mt-2 text-xl font-black text-green-400">
              {expectedOver + 1}
            </p>
          </div>
        </div>

        <div className="mb-5">
          <h3 className="text-base font-bold text-white">
            How many runs will be scored?
          </h3>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            Select the total runs scored in the upcoming over.
          </p>
        </div>

        {/* MESSAGES */}
        {error && (
          <div className="mb-4 rounded-xl border border-red-400/20 bg-red-400/[0.07] p-3 text-xs leading-5 text-red-300">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-green-400/20 bg-green-400/[0.07] p-3 text-xs text-green-300">
            <CheckCircle2 size={16} />
            {success}
          </div>
        )}

        {/* EXISTING PREDICTION */}
        {existingPrediction ? (
          <div className="rounded-xl border border-green-400/20 bg-green-400/[0.06] p-5">
            <div className="flex items-center gap-2 text-xs font-bold tracking-widest text-green-400">
              <CheckCircle2 size={15} />
              PREDICTION RECORDED
            </div>

            <p className="display-font mt-4 text-3xl font-black text-white">
              {existingPrediction.bucket}
              <span className="ml-2 text-sm font-semibold text-slate-400">
                runs
              </span>
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/[0.08] pt-4">
              <div>
                <p className="text-[10px] font-bold tracking-widest text-slate-500">
                  STATUS
                </p>
                <p className={`mt-2 text-sm font-bold ${getStatusColor(existingPrediction.status)}`}>
                  {getStatusLabel(existingPrediction.status)}
                </p>
              </div>

              <div>
                <p className="text-[10px] font-bold tracking-widest text-slate-500">
                  POINTS
                </p>
                <p className="display-font mt-2 text-lg font-black text-white">
                  {existingPrediction.points}
                </p>
              </div>
            </div>

            <p className="mt-3 text-xs text-slate-400">
              Actual runs: {existingPrediction.actualRuns ?? "Pending"}
            </p>
          </div>
        ) : (
          <>
            {/* PREDICTION OPTIONS */}
            <div className="grid grid-cols-3 gap-3">
              {buckets.map((bucket, index) => {
                const isSelected = selectedBucket === bucket;

                return (
                  <button
                    key={bucket}
                    onClick={() => {
                      setSelectedBucket(bucket);
                      setError("");
                      setSuccess("");
                    }}
                    disabled={loading || match?.status !== "live"}
                    className={`rounded-xl border px-2 py-5 transition duration-200 disabled:cursor-not-allowed disabled:opacity-40 ${
                      isSelected
                        ? "border-green-400 bg-green-400 text-[#07120c] shadow-lg shadow-green-400/10"
                        : "border-white/[0.08] bg-[#080d18] text-slate-200 hover:border-green-400/50 hover:bg-green-400/[0.05]"
                    }`}
                  >
                    <span className={`block text-[9px] font-bold tracking-widest ${
                      isSelected ? "text-black/60" : "text-slate-500"
                    }`}>
                      OPTION {index + 1}
                    </span>

                    <span className="display-font mt-2 block text-xl font-black">
                      {bucket}
                    </span>

                    <span className={`mt-1 block text-[10px] ${
                      isSelected ? "text-black/70" : "text-slate-500"
                    }`}>
                      runs
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              onClick={handlePrediction}
              disabled={
                loading ||
                fetching ||
                match?.status !== "live"
              }
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-green-400 py-3.5 text-sm font-extrabold text-[#07120c] transition hover:bg-green-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {loading
                ? "Submitting..."
                : fetching
                  ? "Loading predictions..."
                  : "Submit Prediction"}
              {!loading && <Target size={17} />}
            </button>
          </>
        )}

        {match?.status !== "live" && (
          <p className="mt-4 text-center text-xs text-red-400">
            Predictions are closed because this match is not live.
          </p>
        )}

        <p className="mt-4 text-center text-[10px] text-slate-600">
          One prediction allowed per over.
        </p>

        {/* HISTORY */}
        <div className="mt-7 border-t border-white/[0.07] pt-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy size={16} className="text-amber-400" />
              <h3 className="text-sm font-bold text-white">
                Prediction History
              </h3>
            </div>

            <span className="rounded-full bg-white/[0.05] px-2.5 py-1 text-[10px] font-bold text-slate-400">
              {matchPredictions.length} TOTAL
            </span>
          </div>

          {fetching ? (
            <p className="py-4 text-center text-xs text-slate-500">
              Loading your history...
            </p>
          ) : matchPredictions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 bg-[#080d18] py-8 text-center">
              <Clock3 size={22} className="mx-auto mb-2 text-slate-600" />
              <p className="text-xs text-slate-500">
                No predictions submitted for this match yet.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {matchPredictions.map((prediction) => (
                <div
                  key={prediction._id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#080d18] p-4"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-200">
                      Innings {prediction.innings} · Over {prediction.over + 1}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Predicted: {prediction.bucket} runs
                    </p>

                    <p className="mt-1 text-[10px] text-slate-500">
                      Actual: {prediction.actualRuns ?? "Pending"}
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className={`text-[10px] font-extrabold tracking-wider ${getStatusColor(prediction.status)}`}>
                      {getStatusLabel(prediction.status)}
                    </p>
                    <p className="display-font mt-1 text-sm font-bold text-white">
                      {prediction.points} pts
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Prediction;
