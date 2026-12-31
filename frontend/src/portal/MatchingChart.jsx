import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer
} from "recharts";

import { Handshake } from "lucide-react";

import "./advanced-ml.css";

export default function MatchingChart({ matches }) {
  if (!matches) return null;

  const records = Array.isArray(matches.matches)
    ? matches.matches
    : [];

  const fullMatches = records.filter(item =>
    String(item.quantity_match).toUpperCase() === "FULL"
  ).length;

  const partialMatches = records.filter(item =>
    String(item.quantity_match).toUpperCase() === "PARTIAL"
  ).length;

  const otherMatches =
    records.length - fullMatches - partialMatches;

  const chartData = [
    {
      name: "Full matches",
      value: fullMatches,
      color: "#16805d"
    },
    {
      name: "Partial matches",
      value: partialMatches,
      color: "#f59e0b"
    },
    {
      name: "Other matches",
      value: otherMatches,
      color: "#94a3b8"
    }
  ].filter(item => item.value > 0);

  const totalSuggested = records.reduce(
    (total, item) => {
      const quantity = Number(item.suggested_quantity);

      return total + (
        Number.isFinite(quantity) && quantity >= 0
          ? quantity
          : 0
      );
    },
    0
  );

  return (
    <section className="advanced-ml-card">

      <div className="advanced-ml-header">

        <div className="advanced-ml-icon">
          <Handshake size={22} />
        </div>

        <div>
          <h3>Smart Matching Intelligence</h3>
          <p>Quantity Fit + FIFO algorithm</p>
        </div>

      </div>

      <div className="advanced-stat-grid">

        <div className="advanced-stat">

          <span>Total candidates</span>

          <strong>
            {matches.total_candidates ?? 0}
          </strong>

          <small>Scanned candidates</small>

        </div>

        <div className="advanced-stat">

          <span>Recommendations shown</span>

          <strong>{records.length}</strong>

          <small>Advisory matches</small>

        </div>

        <div className="advanced-stat">

          <span>Suggested quantity sum</span>

          <strong>{totalSuggested}</strong>

          <small>Not reserved stock</small>

        </div>

      </div>

      {records.length > 0 ? (

        <div className="matching-chart-layout">

          <div className="matching-donut-container">

            <ResponsiveContainer
              width="100%"
              height={260}
            >

              <PieChart>

                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={95}
                  paddingAngle={
                    chartData.length > 1 ? 4 : 0
                  }
                  stroke="none"
                  animationDuration={900}
                >

                  {chartData.map(item => (

                    <Cell
                      key={item.name}
                      fill={item.color}
                    />

                  ))}

                </Pie>

                <Tooltip />

              </PieChart>

            </ResponsiveContainer>

            <div className="matching-donut-center">

              <strong>{records.length}</strong>

              <span>Matches</span>

            </div>

          </div>

          <div className="matching-chart-legend">

            {chartData.map(item => (

              <div
                className="matching-legend-row"
                key={item.name}
              >

                <span
                  className="matching-legend-dot"
                  style={{
                    backgroundColor: item.color
                  }}
                />

                <span>{item.name}</span>

                <strong>{item.value}</strong>

              </div>

            ))}

          </div>

        </div>

      ) : (

        <div className="advanced-ml-empty">

          <Handshake size={42} />

          <h3>No matching recommendations</h3>

          <p>
            {matches.message ||
              "No matching records are currently available."}
          </p>

        </div>

      )}

      {matches.has_more_requests && (
        <div className="advanced-ml-notice">
          Additional requests exist beyond the
          current scan.
        </div>
      )}

      <div className="advanced-ml-notice">
        Recommendations only. Suggested quantities
        may overlap across recommendations and do not
        represent reserved or transferable inventory.
        Professional review and approval are required.
      </div>

    </section>
  );
}