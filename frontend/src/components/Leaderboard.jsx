import { API_URL } from "../config/api";
import { useEffect, useState } from "react";
import axios from "axios";
import { Trophy, Medal } from "lucide-react";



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

  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900 p-5">

      <div className="mb-5 flex items-center gap-2">
        <Trophy className="text-green-400" />

        <h2 className="text-xl font-bold">
          Prediction Leaderboard
        </h2>
      </div>

      {loading && (
        <p className="text-sm text-slate-400">
          Loading leaderboard...
        </p>
      )}

      {!loading && error && (
        <p className="text-sm text-red-400">
          {error}
        </p>
      )}

      {!loading && !error && players.length === 0 && (
        <p className="text-sm text-slate-400">
          No predictions have been submitted yet.
        </p>
      )}

      {!loading && !error && (
        <div className="space-y-3">

          {players.map((player) => (
            <div
              key={player.userId}
              className="flex items-center justify-between rounded-lg bg-slate-950 p-4"
            >

              <div className="flex items-center gap-3">

                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-green-500/10 text-sm font-bold text-green-400">
                  {player.rank}
                </div>

                <div>
                  <p className="font-semibold">
                    {player.name}
                  </p>

                  <p className="text-xs text-slate-500">
                    {player.predictions} predictions
                  </p>
                </div>

              </div>

              <div className="text-right">
                <p className="font-bold text-green-400">
                  {player.points} pts
                </p>

                {player.rank === 1 && (
                  <Medal
                    size={16}
                    className="ml-auto mt-1 text-yellow-400"
                  />
                )}
              </div>

            </div>
          ))}

        </div>
      )}

    </div>
  );
}

export default Leaderboard;
