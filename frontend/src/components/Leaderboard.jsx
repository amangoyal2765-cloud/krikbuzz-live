
import { API_URL } from "../config/api";
import { useEffect, useState } from "react";
import axios from "axios";
import { Trophy, Medal, Crown, Users } from "lucide-react";

function Leaderboard() {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const response = await axios.get(
          `${API_URL}/api/predictions/leaderboard`
        );

        setPlayers(response.data.leaderboard || []);
      } catch (err) {
        console.error("Leaderboard fetch error:", err);
        setError("Unable to load leaderboard.");
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();
  }, []);

  const topPlayer = players.find((player) => player.rank === 1);

  return (
    <div className="overflow-hidden rounded-xl bg-[#101827]">
      {/* HEADER */}
      <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-amber-400/10 p-2.5 text-amber-400">
            <Trophy size={20} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white">
              Prediction Leaderboard
            </h2>
            <p className="mt-1 text-[10px] font-semibold tracking-widest text-slate-500">
              TOP CRICKET MINDS
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
          <Users size={14} />
          {players.length}
        </div>
      </div>

      <div className="p-5 md:p-6">
        {loading && (
          <div className="py-10 text-center">
            <div className="mx-auto mb-3 h-7 w-7 animate-spin rounded-full border-2 border-amber-400/20 border-t-amber-400" />
            <p className="text-xs text-slate-500">
              Loading rankings...
            </p>
          </div>
        )}

        {!loading && error && (
          <div className="rounded-xl border border-red-400/20 bg-red-400/[0.06] p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        {!loading && !error && players.length === 0 && (
          <div className="rounded-xl border border-dashed border-white/10 bg-[#080d18] py-10 text-center">
            <Trophy size={25} className="mx-auto mb-3 text-slate-600" />
            <p className="text-sm font-semibold text-slate-300">
              No rankings yet
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Submit predictions to appear on the leaderboard.
            </p>
          </div>
        )}

        {!loading && !error && players.length > 0 && (
          <>
            {/* FIRST PLACE */}
            {topPlayer && (
              <div className="relative mb-5 overflow-hidden rounded-2xl border border-amber-400/20 bg-gradient-to-br from-amber-400/[0.12] to-[#080d18] p-5">
                <div className="absolute -right-5 -top-8 text-amber-400/[0.07]">
                  <Trophy size={130} />
                </div>

                <div className="relative flex items-center justify-between gap-3">
                  <div>
                    <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-amber-400/10 px-2.5 py-1 text-[9px] font-extrabold tracking-widest text-amber-400">
                      <Crown size={12} />
                      TOP PREDICTOR
                    </div>

                    <p className="text-xl font-black text-white">
                      {topPlayer.name}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      {topPlayer.predictions} predictions submitted
                    </p>
                  </div>

                  <div className="relative shrink-0 text-right">
                    <Medal
                      size={28}
                      className="ml-auto mb-2 text-amber-400"
                    />
                    <p className="display-font text-3xl font-black tabular-nums text-amber-400">
                      {topPlayer.points}
                    </p>
                    <p className="text-[9px] font-bold tracking-widest text-slate-500">
                      POINTS
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* OTHER RANKINGS */}
            <div className="mb-3 flex items-center justify-between">
              <p className="text-[10px] font-extrabold tracking-[0.16em] text-slate-500">
                FULL RANKINGS
              </p>
              <p className="text-[10px] font-semibold text-slate-600">
                RANK · POINTS
              </p>
            </div>

            <div className="space-y-2">
              {players
                .filter((player) => player.rank !== 1)
                .map((player) => (
                  <div
                    key={player.userId}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#080d18] px-4 py-3 transition hover:border-white/15"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-black ${
                          player.rank === 2
                            ? "bg-slate-300/10 text-slate-300"
                            : player.rank === 3
                              ? "bg-orange-400/10 text-orange-400"
                              : "bg-white/[0.05] text-slate-400"
                        }`}
                      >
                        {player.rank}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-200">
                          {player.name}
                        </p>
                        <p className="mt-1 text-[10px] text-slate-500">
                          {player.predictions} predictions
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="display-font text-base font-black tabular-nums text-green-400">
                        {player.points}
                      </p>
                      <p className="text-[9px] font-bold tracking-widest text-slate-600">
                        POINTS
                      </p>
                    </div>
                  </div>
                ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default Leaderboard;
