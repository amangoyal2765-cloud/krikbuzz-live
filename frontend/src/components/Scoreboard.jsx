
import { Radio } from "lucide-react";

function Scoreboard({ match }) {
  if (!match) return null;

  const isSecondInnings = match.innings === 2;

  const currentOvers = `${Math.floor(match.legalBalls / 6)}.${match.legalBalls % 6}`;

  const firstTeam = match.teamA;
  const secondTeam = match.teamB;

  const firstTeamIsBattingFirst = match.battingTeam === firstTeam;

  // Target is always first innings score + 1.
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

  const TeamScore = ({ name, score, overs }) => (
    <div>
      <h2 className="text-2xl font-bold">
        {name.slice(0, 3).toUpperCase()}
      </h2>
      <p className="text-sm text-slate-400">{name}</p>
      <p className="mt-4 text-4xl font-bold">{score}</p>
      <p className="mt-1 text-sm text-slate-400">{overs}</p>
    </div>
  );

  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900 p-6">
      <div className="mb-6 flex items-center justify-between">
        <span className="text-sm text-slate-400">
          {match.matchName}
        </span>

        <span
          className={`flex items-center gap-2 text-sm font-semibold ${
            match.status === "live"
              ? "text-green-400"
              : "text-slate-400"
          }`}
        >
          <Radio size={16} />
          {match.status.toUpperCase()}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-6">
        <TeamScore
          name={firstTeam}
          score={firstTeamScore}
          overs={firstTeamOvers}
        />

        <TeamScore
          name={secondTeam}
          score={secondTeamScore}
          overs={secondTeamOvers}
        />
      </div>

      <div className="mt-6 rounded-lg bg-slate-950 p-4">
        <p className="text-sm text-slate-400">
          Current Run Rate
        </p>

        <p className="mt-1 text-2xl font-bold text-green-400">
          {runRate}
        </p>

        {isSecondInnings && match.target > 0 && (
          <p className="mt-2 text-sm text-slate-400">
            Target: {match.target}
          </p>
        )}
      </div>

      {match.result && (
        <div className="mt-4 rounded-lg border border-green-500/30 bg-green-500/10 p-4">
          <p className="font-semibold text-green-400">
            {match.result}
          </p>
        </div>
      )}
    </div>
  );
}

export default Scoreboard;
