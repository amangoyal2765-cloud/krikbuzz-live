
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
  Users,
  Zap,
  ChevronRight,
} from "lucide-react";

function formatOvers(legalBalls = 0) {
  return `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
}

function Dashboard() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
    <div className="min-h-screen bg-[#080d18] text-white">
      <Navbar />

      <main className="mx-auto max-w-[1440px] px-5 py-8 md:px-8 md:py-12">

        {/* HERO */}
        <section className="relative mb-12 overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#142b29] via-[#101d27] to-[#101525] px-6 py-12 md:px-12 md:py-16">
          <div className="pointer-events-none absolute -right-20 -top-28 h-96 w-96 rounded-full bg-green-400/[0.09] blur-3xl" />
          <div className="pointer-events-none absolute bottom-0 right-1/4 h-40 w-40 rounded-full bg-emerald-400/[0.06] blur-3xl" />

          <div className="relative z-10 max-w-3xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-green-400/20 bg-green-400/10 px-3 py-1.5 text-[11px] font-bold tracking-[0.18em] text-green-400">
              <span className="h-2 w-2 animate-pulse rounded-full bg-green-400" />
              YOUR HOME FOR LIVE CRICKET
            </div>

            <h1 className="display-font text-4xl font-black leading-[1.08] tracking-tight sm:text-5xl md:text-7xl">
              EVERY BALL.
              <br />
              EVERY MOMENT.
              <br />
              <span className="text-green-400">LIVE.</span>
            </h1>

            <p className="mt-6 max-w-xl text-sm leading-7 text-slate-400 md:text-base">
              The match doesn't stop. Neither should you.
              Follow live scores, ball-by-ball action, AI predictions
              and conversations with cricket fans.
            </p>

            <a
              href="#matches"
              className="mt-8 inline-flex items-center gap-3 rounded-xl bg-green-400 px-6 py-3.5 text-sm font-extrabold text-[#07120c] shadow-lg shadow-green-500/10 transition hover:-translate-y-0.5 hover:bg-green-300"
            >
              Explore Live Matches
              <ArrowRight size={18} />
            </a>
          </div>

          <div className="relative mt-10 flex items-center gap-3 border-t border-white/[0.08] pt-6 md:absolute md:bottom-10 md:right-10 md:mt-0 md:border-0 md:pt-0">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-green-400/20 bg-green-400/10 text-green-400">
              <Activity size={22} />
            </div>
            <div>
              <p className="text-xs font-bold tracking-widest text-slate-500">
                MATCH CENTRE
              </p>
              <p className="text-sm font-semibold text-slate-200">
                Real-time cricket experience
              </p>
            </div>
          </div>
        </section>

        {/* STATS */}
        <section className="mb-14 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="group rounded-2xl border border-white/[0.07] bg-[#101827] p-5 transition hover:border-green-400/30">
            <div className="mb-5 flex items-center justify-between">
              <div className="rounded-xl bg-green-400/10 p-3 text-green-400">
                <Radio size={20} />
              </div>
              <span className="text-[10px] font-bold tracking-[0.16em] text-slate-600">
                NOW
              </span>
            </div>
            <p className="display-font text-3xl font-black tabular-nums">
              {String(liveMatches.length).padStart(2, "0")}
            </p>
            <p className="mt-1 text-sm text-slate-400">Live Matches</p>
          </div>

          <div className="group rounded-2xl border border-white/[0.07] bg-[#101827] p-5 transition hover:border-green-400/30">
            <div className="mb-5 flex items-center justify-between">
              <div className="rounded-xl bg-blue-400/10 p-3 text-blue-400">
                <Users size={20} />
              </div>
              <span className="text-[10px] font-bold tracking-[0.16em] text-slate-600">
                CONNECT
              </span>
            </div>
            <p className="display-font text-3xl font-black">LIVE</p>
            <p className="mt-1 text-sm text-slate-400">Fan Community</p>
          </div>

          <div className="group rounded-2xl border border-white/[0.07] bg-[#101827] p-5 transition hover:border-green-400/30">
            <div className="mb-5 flex items-center justify-between">
              <div className="rounded-xl bg-amber-400/10 p-3 text-amber-400">
                <Trophy size={20} />
              </div>
              <span className="text-[10px] font-bold tracking-[0.16em] text-slate-600">
                INSIGHTS
              </span>
            </div>
            <p className="display-font text-3xl font-black">AI</p>
            <p className="mt-1 text-sm text-slate-400">Match Predictions</p>
          </div>
        </section>

        {/* MATCHES */}
        <section id="matches" className="scroll-mt-28">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="mb-2 flex items-center gap-2 text-[10px] font-extrabold tracking-[0.2em] text-green-400">
                <Zap size={13} />
                ON THE FIELD
              </div>
              <h2 className="display-font text-3xl font-black tracking-tight md:text-4xl">
                Live Matches
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Every run. Every wicket. Updated in real time.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-full border border-green-400/20 bg-green-400/[0.07] px-3 py-2 text-xs font-bold text-green-400">
              <span className="h-2 w-2 animate-pulse rounded-full bg-green-400" />
              {liveMatches.length} LIVE
            </div>
          </div>

          {loading && (
            <div className="rounded-2xl border border-white/[0.07] bg-[#101827] p-10 text-center">
              <div className="mx-auto mb-4 h-7 w-7 animate-spin rounded-full border-2 border-green-400/20 border-t-green-400" />
              <p className="text-sm text-slate-400">Loading live matches...</p>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-400/20 bg-red-400/[0.06] p-5 text-sm text-red-300">
              {error}
            </div>
          )}

          {!loading && !error && liveMatches.length === 0 && (
            <div className="rounded-2xl border border-dashed border-white/10 bg-[#101827] px-6 py-14 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.04] text-slate-500">
                <Radio size={25} />
              </div>
              <h3 className="text-lg font-bold text-white">
                No live matches right now
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                Check back when the next match begins.
              </p>
            </div>
          )}

          <div className="grid gap-5 lg:grid-cols-2">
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

              const currentScore = `${match.runs}/${match.wickets}`;

              return (
                <article
                  key={match._id}
                  className="group overflow-hidden rounded-2xl border border-white/[0.08] bg-[#101827] transition duration-300 hover:-translate-y-1 hover:border-green-400/30 hover:shadow-xl hover:shadow-black/20"
                >
                  <div className="flex items-center justify-between border-b border-white/[0.07] bg-white/[0.02] px-5 py-4 md:px-6">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold tracking-wide text-slate-300">
                        {match.matchName}
                      </p>
                      <p className="mt-1 text-[10px] font-semibold tracking-widest text-slate-600">
                        MATCH CENTRE
                      </p>
                    </div>

                    <span className="ml-3 flex shrink-0 items-center gap-2 rounded-full border border-green-400/20 bg-green-400/10 px-3 py-1.5 text-[10px] font-extrabold tracking-widest text-green-400">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-400" />
                      LIVE
                    </span>
                  </div>

                  <div className="p-5 md:p-6">
                    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-200 md:text-base">
                          {firstTeamName || match.teamA}
                        </p>
                        <p className="display-font mt-3 text-3xl font-black tracking-tight tabular-nums text-white md:text-4xl">
                          {firstTeamScore ?? "-"}
                          {match.innings === 1 ? `/${match.wickets}` : ""}
                        </p>
                        <p className="mt-1 text-[11px] font-medium text-slate-500">
                          {match.innings === 1
                            ? `${formatOvers(match.legalBalls)} overs`
                            : "First innings"}
                        </p>
                      </div>

                      <div className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-[10px] font-black text-slate-500">
                        VS
                      </div>

                      <div className="min-w-0 text-right">
                        <p className="truncate text-sm font-bold text-slate-200 md:text-base">
                          {secondTeamName || match.teamB}
                        </p>
                        <p className="display-font mt-3 text-3xl font-black tracking-tight tabular-nums text-white md:text-4xl">
                          {match.innings === 2 ? currentScore : "-"}
                        </p>
                        <p className="mt-1 text-[11px] font-medium text-slate-500">
                          {match.innings === 2
                            ? `${formatOvers(match.legalBalls)} overs`
                            : "Yet to bat"}
                        </p>
                      </div>
                    </div>

                    {match.target > 0 && (
                      <div className="mt-6 flex items-center justify-between rounded-xl border border-green-400/10 bg-green-400/[0.06] px-4 py-3">
                        <span className="text-xs font-semibold text-slate-400">
                          Target
                        </span>
                        <span className="display-font text-lg font-black text-green-400">
                          {match.target} runs
                        </span>
                      </div>
                    )}

                    <div className="my-5 border-t border-white/[0.07]" />

                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs text-slate-500">
                        Match in progress
                      </p>

                      <Link
                        to={`/match/${match._id}`}
                        className="inline-flex items-center gap-2 rounded-lg bg-green-400 px-4 py-2.5 text-xs font-extrabold text-[#07120c] transition hover:bg-green-300"
                      >
                        Match Centre
                        <ChevronRight size={15} />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <footer className="mt-16 border-t border-white/[0.07] py-6 text-center text-[11px] tracking-wide text-slate-600">
          KRIKBUZZ LIVE · EVERY BALL. EVERY MOMENT.
        </footer>
      </main>
    </div>
  );
}

export default Dashboard;
