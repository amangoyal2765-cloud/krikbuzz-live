import { API_URL } from "../config/api";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import Navbar from "../components/Navbar";
import {
  Activity,
  ArrowRight,
  Radio,
  Trophy,
  Users
} from "lucide-react";


function formatOvers(legalBalls = 0) {
  return `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
}

function Dashboard() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch matches initially and refresh every 5 seconds.
  useEffect(() => {
    const fetchMatches = async () => {
      try {
        const response = await axios.get(`${API_URL}/api/matches`);

        setMatches(response.data.matches || []);
        setError("");
      } catch (err) {
        console.error("Failed to fetch matches:", err);
        setError("Unable to load matches. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchMatches();

    const interval = setInterval(fetchMatches, 5000);

    return () => clearInterval(interval);
  }, []);

  const liveMatches = matches.filter(
    (match) => match.status === "live"
  );

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <Navbar />

      <main className="mx-auto max-w-7xl px-5 py-10">

        {/* Hero Section */}
        <section className="mb-12">
          <div className="mb-4 flex items-center gap-2 text-sm text-green-400">
            <Activity size={17} />
            YOUR HOME FOR LIVE CRICKET
          </div>

          <h1 className="max-w-3xl text-4xl font-bold leading-tight md:text-6xl">
            Every Ball.
            Every Moment.
            <span className="text-green-400"> Live.</span>
          </h1>

          <p className="mt-5 max-w-xl text-slate-400">
            Follow live cricket scores, ball-by-ball commentary,
            predictions and conversations with fans.
          </p>

          <a
            href="#matches"
            className="mt-7 inline-flex items-center gap-2 rounded-lg bg-green-500 px-6 py-3 font-semibold text-black hover:bg-green-400"
          >
            View Live Matches
            <ArrowRight size={18} />
          </a>
        </section>

        {/* Statistics */}
        <section className="mb-12 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-slate-900 p-5">
            <Radio className="mb-3 text-green-400" />

            <h2 className="text-2xl font-bold">
              {String(liveMatches.length).padStart(2, "0")}
            </h2>

            <p className="text-sm text-slate-400">
              Live Matches
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-slate-900 p-5">
            <Users className="mb-3 text-green-400" />

            <h2 className="text-2xl font-bold">Live</h2>

            <p className="text-sm text-slate-400">
              Fan Community
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-slate-900 p-5">
            <Trophy className="mb-3 text-green-400" />

            <h2 className="text-2xl font-bold">AI</h2>

            <p className="text-sm text-slate-400">
              Match Predictions
            </p>
          </div>
        </section>

        {/* All Live Matches */}
        <section id="matches">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold">
                Live Matches
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                Follow all ongoing matches.
              </p>
            </div>

            <span className="rounded-full bg-green-500/10 px-3 py-1 text-xs text-green-400">
              {liveMatches.length} LIVE
            </span>
          </div>

          {loading && (
            <p className="text-slate-400">
              Loading matches...
            </p>
          )}

          {error && (
            <p className="text-red-400">{error}</p>
          )}

          {!loading && !error && liveMatches.length === 0 && (
            <p className="rounded-xl border border-white/10 bg-slate-900 p-6 text-slate-400">
              No live matches available right now.
            </p>
          )}

          <div className="grid gap-5 md:grid-cols-2">
            {liveMatches.map((match) => {
              const firstTeamScore =
                match.innings === 1
                  ? match.runs
                  : match.firstInningsRuns;

              const firstTeamName =
                match.innings === 1
                  ? match.battingTeam
                  : match.bowlingTeam;

              const secondTeamName =
                match.innings === 1
                  ? match.bowlingTeam
                  : match.battingTeam;

              const currentScore =
                `${match.runs}/${match.wickets}`;

              return (
                <div
                  key={match._id}
                  className="rounded-2xl border border-white/10 bg-slate-900 p-6"
                >
                  <div className="mb-6 flex items-center justify-between">
                    <span className="text-sm text-slate-400">
                      {match.matchName}
                    </span>

                    <span className="flex items-center gap-2 text-xs font-semibold text-green-400">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-green-400"></span>
                      LIVE
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <h3 className="text-lg font-bold">
                        {firstTeamName || match.teamA}
                      </h3>

                      <p className="mt-3 text-3xl font-bold">
                        {firstTeamScore ?? "-"}
                        {match.innings === 1
                          ? `/${match.wickets}`
                          : ""}
                      </p>

                      <p className="text-xs text-slate-400">
                        {match.innings === 1
                          ? `${formatOvers(match.legalBalls)} overs`
                          : "First innings"}
                      </p>
                    </div>

                    <div>
                      <h3 className="text-lg font-bold">
                        {secondTeamName || match.teamB}
                      </h3>

                      <p className="mt-3 text-3xl font-bold">
                        {match.innings === 2
                          ? currentScore
                          : "-"}
                      </p>

                      <p className="text-xs text-slate-400">
                        {match.innings === 2
                          ? `${formatOvers(match.legalBalls)} overs`
                          : "Yet to bat"}
                      </p>
                    </div>
                  </div>

                  {match.target > 0 && (
                    <p className="mt-4 text-sm text-green-400">
                      Target: {match.target}
                    </p>
                  )}

                  <div className="my-5 border-t border-white/10"></div>

                  <p className="mb-5 text-sm text-slate-400">
                    Match in progress
                  </p>

                  <Link
                    to={`/match/${match._id}`}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-white/10 px-4 py-3 text-sm font-semibold hover:bg-green-500 hover:text-black"
                  >
                    View Match
                    <ArrowRight size={16} />
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}

export default Dashboard;
