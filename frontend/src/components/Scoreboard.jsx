
import { Radio, Target, Gauge } from "lucide-react";

function Scoreboard({ match }) {
  if (!match) return null;

  const isSecondInnings = match.innings === 2;

  const currentOvers = `${Math.floor(match.legalBalls / 6)}.${match.legalBalls % 6}`;

  const firstTeam = match.teamA;
  const secondTeam = match.teamB;

  const firstTeamIsBattingFirst = match.battingTeam === firstTeam;

  const firstInningsScore =
    match.firstInningsRuns ??
    (match.target > 0 ? match.target - 1 : 0);

  const firstInningsWickets = match.firstInningsWickets ?? 10;

  const firstTeamScore = isSecondInnings
    ? firstTeamIsBattingFirst
      ? `${match.runs}/${match.wickets}`
      : `${firstInningsScore}/${firstInningsWickets}`
    : firstTeamIsBattingFirst
      ? `${match.runs}/${match.wickets}`
      : "--";

  const secondTeamScore = isSecondInnings
    ? firstTeamIsBattingFirst
      ? `${firstInningsScore}/${firstInningsWickets}`
      : `${match.runs}/${match.wickets}`
    : firstTeamIsBattingFirst
      ? "--"
      : `${match.runs}/${match.wickets}`;

  const firstTeamOvers = isSecondInnings
    ? firstTeamIsBattingFirst
      ? "20 overs or all out"
      : "Completed"
    : firstTeamIsBattingFirst
      ? currentOvers
      : "Yet to bat";

  const secondTeamOvers = isSecondInnings
    ? firstTeamIsBattingFirst
      ? "Completed"
      : currentOvers
    : firstTeamIsBattingFirst
      ? "Yet to bat"
      : currentOvers;

  const runRate =
    match.legalBalls > 0
      ? ((match.runs * 6) / match.legalBalls).toFixed(2)
      : "0.00";

  const TeamScore = ({ name, score, overs, isBatting }) => {
    const teamName = name || "TBD";

    return (
      <div
        className={`min-w-0 rounded-2xl border p-4 md:p-5 ${
          isBatting
            ? "border-green-400/25 bg-green-400/[0.06]"
            : "border-white/[0.07] bg-white/[0.02]"
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="display-font text-xl font-black tracking-wide text-white md:text-2xl">
            {String(teamName).slice(0, 3).toUpperCase()}
          </span>

          {isBatting && (
            <span className="rounded-full bg-green-400/10 px-2 py-1 text-[9px] font-extrabold tracking-widest text-green-400">
              BATTING
            </span>
          )}
        </div>

        <p className="mt-1 truncate text-xs font-medium text-slate-500">
          {teamName}
        </p>

        <p className="display-font mt-5 text-3xl font-black tracking-tight tabular-nums text-white md:text-4xl">
          {score}
        </p>

        <p className="mt-2 text-[11px] font-medium text-slate-500">
          {overs}
        </p>
      </div>
    );
  };

  return (
    <div className="overflow-hidden rounded-xl bg-[#101827]">
      {/* HEADER */}
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-4 md:px-6">
        <div className="min-w-0">
          <p className="text-[10px] font-extrabold tracking-[0.18em] text-slate-500">
            MATCH SCORECARD
          </p>
          <h2 className="mt-1 truncate text-sm font-bold text-slate-200">
            {match.matchName}
          </h2>
        </div>

        <span
          className={`flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-[10px] font-extrabold tracking-widest ${
            match.status === "live"
              ? "bg-green-400/10 text-green-400"
              : "bg-white/[0.06] text-slate-400"
          }`}
        >
          <Radio size={13} />
          {match.status?.toUpperCase() || "UNKNOWN"}
        </span>
      </div>

      {/* INNINGS */}
      <div className="p-5 md:p-6">
        <div className="mb-4 flex items-center justify-between">
          <span className="text-[10px] font-extrabold tracking-[0.16em] text-slate-500">
            {isSecondInnings ? "SECOND INNINGS" : "FIRST INNINGS"}
          </span>

          <span className="text-xs font-semibold text-slate-500">
            {currentOvers} overs
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <TeamScore
            name={firstTeam}
            score={firstTeamScore}
            overs={firstTeamOvers}
            isBatting={
              match.status === "live" &&
              match.battingTeam === firstTeam
            }
          />

          <TeamScore
            name={secondTeam}
            score={secondTeamScore}
            overs={secondTeamOvers}
            isBatting={
              match.status === "live" &&
              match.battingTeam === secondTeam
            }
          />
        </div>

        {/* MATCH METRICS */}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-white/[0.07] bg-[#080d18] p-4">
            <div className="flex items-center gap-2 text-slate-500">
              <Gauge size={15} className="text-green-400" />
              <span className="text-[10px] font-bold tracking-widest">
                RUN RATE
              </span>
            </div>

            <p className="display-font mt-2 text-2xl font-black tabular-nums text-green-400">
              {runRate}
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.07] bg-[#080d18] p-4">
            <div className="flex items-center gap-2 text-slate-500">
              <Target size={15} className="text-amber-400" />
              <span className="text-[10px] font-bold tracking-widest">
                {isSecondInnings ? "TARGET" : "OVERS"}
              </span>
            </div>

            <p className="display-font mt-2 text-2xl font-black tabular-nums text-white">
              {isSecondInnings && match.target > 0
                ? match.target
                : "20"}
            </p>
          </div>
        </div>

        {/* RESULT */}
        {match.result && (
          <div className="mt-5 rounded-xl border border-green-400/20 bg-green-400/[0.07] p-4">
            <p className="text-[10px] font-extrabold tracking-widest text-green-400">
              MATCH RESULT
            </p>
            <p className="mt-2 text-sm font-semibold leading-6 text-slate-200">
              {match.result}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default Scoreboard;
