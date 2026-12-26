
import { MessageSquare, CircleDot, Sparkles } from "lucide-react";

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

  const getBallStyle = (ball) => {
    if (ball.isWicket) {
      return "border-red-400/30 bg-red-400/10 text-red-400";
    }

    if (ball.runs + ball.extras === 6) {
      return "border-amber-400/30 bg-amber-400/10 text-amber-400";
    }

    if (ball.runs + ball.extras === 4) {
      return "border-green-400/30 bg-green-400/10 text-green-400";
    }

    return "border-white/10 bg-[#080d18] text-slate-200";
  };

  return (
    <div className="overflow-hidden rounded-xl bg-[#101827]">
      {/* HEADER */}
      <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-green-400/10 p-2.5 text-green-400">
            <MessageSquare size={19} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white">
              Ball-by-Ball
            </h2>
            <p className="mt-1 text-[10px] font-semibold tracking-widest text-slate-500">
              LIVE COMMENTARY
            </p>
          </div>
        </div>

        <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-[10px] font-bold text-slate-400">
          {deliveries.length} BALLS
        </span>
      </div>

      {/* DELIVERY LIST */}
      <div className="max-h-[540px] space-y-0 overflow-y-auto p-4 md:p-5">
        {sortedDeliveries.length === 0 ? (
          <div className="py-12 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-white/[0.04] text-slate-500">
              <CircleDot size={23} />
            </div>
            <p className="text-sm font-semibold text-slate-300">
              Waiting for deliveries
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Commentary will appear here as the match progresses.
            </p>
          </div>
        ) : (
          sortedDeliveries.map((delivery, index) => (
            <div
              key={delivery.seq}
              className={`relative flex gap-3 py-4 ${
                index !== sortedDeliveries.length - 1
                  ? "border-b border-white/[0.06]"
                  : ""
              }`}
            >
              {/* BALL RESULT */}
              <div className="flex w-12 shrink-0 flex-col items-center gap-2">
                <span className="text-[10px] font-bold tabular-nums text-slate-500">
                  {getBallLabel(delivery)}
                </span>

                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl border text-sm font-black ${getBallStyle(
                    delivery
                  )}`}
                >
                  {getBallType(delivery)}
                </div>
              </div>

              {/* COMMENTARY */}
              <div className="min-w-0 flex-1 pt-5">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-slate-200">
                    {delivery.batsman || "Batsman"}
                  </span>

                  {delivery.isWicket && (
                    <span className="rounded-full bg-red-400/10 px-2 py-0.5 text-[9px] font-extrabold tracking-widest text-red-400">
                      WICKET
                    </span>
                  )}

                  {!delivery.isWicket &&
                    delivery.runs + delivery.extras === 6 && (
                      <span className="rounded-full bg-amber-400/10 px-2 py-0.5 text-[9px] font-extrabold tracking-widest text-amber-400">
                        SIX
                      </span>
                    )}

                  {!delivery.isWicket &&
                    delivery.runs + delivery.extras === 4 && (
                      <span className="rounded-full bg-green-400/10 px-2 py-0.5 text-[9px] font-extrabold tracking-widest text-green-400">
                        FOUR
                      </span>
                    )}
                </div>

                <p className="text-xs leading-6 text-slate-300">
                  {delivery.commentary || "Delivery recorded."}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
                  <span>Bowler: {delivery.bowler || "Unknown"}</span>
                  {delivery.extras > 0 && (
                    <>
                      <span className="text-slate-700">•</span>
                      <span>Extras: {delivery.extras}</span>
                    </>
                  )}
                </div>

                {delivery.commentary && (
                  <div className="mt-2 inline-flex items-center gap-1.5 text-[9px] font-semibold tracking-wide text-purple-400/80">
                    <Sparkles size={11} />
                    MATCH COMMENTARY
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default BallFeed;
