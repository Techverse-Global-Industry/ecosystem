import { fmt } from "./fixtures.ts";

/** Income vs expenses by month. Grouped bars in pure SVG, with a hidden data table for screen readers. */
export function IncomeExpenseChart({
  data,
  labels = {
    aria: "Income and expenses by month, verified transactions",
    caption: "Income and expenses by month",
    month: "Month",
    income: "Income",
    expenses: "Expenses",
  },
  locale = "en-GB",
}: {
  data: { month: string; key?: string; income: number; expense: number }[];
  labels?: { aria: string; caption: string; month: string; income: string; expenses: string };
  /** BCP 47 locale for month names. */
  locale?: string;
}) {
  const monthName = (d: { month: string; key?: string }) =>
    d.key
      ? new Date(`${d.key}-01T00:00:00Z`).toLocaleDateString(locale, {
          month: "short",
          timeZone: "UTC",
        })
      : d.month;
  const max = Math.max(1, ...data.flatMap((d) => [d.income, d.expense]));
  const nice = Math.ceil(max / 50000) * 50000;
  const H = 180;
  const W = 560;
  const pad = { l: 44, r: 8, t: 8, b: 24 };
  const cw = (W - pad.l - pad.r) / data.length;
  const bw = Math.min(18, cw * 0.28);
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - v / nice);
  const ticks = [0, 0.5, 1].map((f) => f * nice);
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-52 w-full" role="img" aria-label={labels.aria}>
        {ticks.map((t) => (
          <g key={t}>
            <line
              x1={pad.l}
              x2={W - pad.r}
              y1={y(t)}
              y2={y(t)}
              stroke="var(--tv-border)"
              strokeDasharray={t ? "2 4" : undefined}
            />
            <text
              x={pad.l - 8}
              y={y(t)}
              dy="0.32em"
              textAnchor="end"
              className="fill-[var(--tv-text-subtle)] text-[10px] tabular"
            >
              {t >= 1000 ? `${t / 1000}k` : t}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const cx = pad.l + cw * i + cw / 2;
          return (
            <g key={d.month}>
              <rect
                x={cx - bw - 1.5}
                y={y(d.income)}
                width={bw}
                height={y(0) - y(d.income)}
                rx="3"
                fill="var(--tv-accent)"
              >
                <title>{`${monthName(d)} · ${labels.income} ${fmt(d.income)}`}</title>
              </rect>
              <rect
                x={cx + 1.5}
                y={y(d.expense)}
                width={bw}
                height={y(0) - y(d.expense)}
                rx="3"
                fill="var(--tv-text-subtle)"
                opacity="0.55"
              >
                <title>{`${monthName(d)} · ${labels.expenses} ${fmt(d.expense)}`}</title>
              </rect>
              <text
                x={cx}
                y={H - 6}
                textAnchor="middle"
                className="fill-[var(--tv-text-subtle)] text-[10px]"
              >
                {monthName(d)}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-2 flex gap-4 text-xs text-text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-accent" aria-hidden="true" />
          {labels.income}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-text-subtle opacity-55" aria-hidden="true" />
          {labels.expenses}
        </span>
      </figcaption>
      <table className="sr-only">
        <caption>{labels.caption}</caption>
        <thead>
          <tr>
            <th>{labels.month}</th>
            <th>{labels.income}</th>
            <th>{labels.expenses}</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.month}>
              <td>{monthName(d)}</td>
              <td>{fmt(d.income)}</td>
              <td>{fmt(d.expense)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
