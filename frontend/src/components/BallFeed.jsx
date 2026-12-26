
import { MessageSquare } from "lucide-react";

function BallFeed({ deliveries = [] }) {
  const sortedDeliveries = [...deliveries].sort(
    (a, b) => b.seq - a.seq
  );

  const getBallLabel = (ball) => {
    return `${ball.over}.${ball.ballInOver}`;
  };

  const getBallType = (ball) => {
    if (ball.isWicket) return "W";
    if (ball.extras > 0) return `${ball.runs + ball.extras}`;
    return `${ball.runs}`;
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900 p-5">
      <div className="mb-5 flex items-center gap-2">
        <MessageSquare className="text-green-400" />

        <h2 className="text-xl font-bold">
          Ball-by-Ball Commentary
        </h2>
      </div>

      <div className="max-h-[500px] space-y-4 overflow-y-auto">
        {sortedDeliveries.length === 0 ? (
          <p className="text-sm text-slate-400">
            Waiting for deliveries...
          </p>
        ) : (
          sortedDeliveries.map((delivery) => (
            <div
              key={delivery.seq}
              className="flex gap-4 border-b border-white/10 pb-4 last:border-0"
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg font-bold ${
                  delivery.isWicket
                    ? "bg-red-500/20 text-red-400"
                    : "bg-slate-950 text-green-400"
                }`}
              >
                {getBallType(delivery)}
              </div>

              <div className="flex-1">
                <div className="mb-1 flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-semibold">
                    Over {getBallLabel(delivery)}
                  </span>

                  <span className="text-slate-500">
                    {delivery.batsman}
                  </span>
                </div>

                <p className="text-sm leading-relaxed text-slate-300">
                  {delivery.commentary}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Bowler: {delivery.bowler}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default BallFeed;
