import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer
} from "recharts";

import { ShieldAlert } from "lucide-react";

import "./advanced-ml.css";

export default function WastageGauge({ result }) {
  if (!result) return null;

  const rawConfidence = Number(result.confidence);

  const hasConfidence =
    result.confidence != null &&
    Number.isFinite(rawConfidence);

  const confidence = hasConfidence
    ? Math.max(0, Math.min(100, rawConfidence))
    : 0;

  const risk = String(
    result.risk || "UNKNOWN"
  ).toUpperCase();

  const riskColors = {
    HIGH: "#dc2626",
    MEDIUM: "#f59e0b",
    LOW: "#16a34a"
  };

  const color = riskColors[risk] || "#64748b";

  const chartData = [
    {
      name: "Confidence",
      value: confidence
    },
    {
      name: "Remaining",
      value: 100 - confidence
    }
  ];

  return (
    <section className="advanced-ml-card">

      <div className="advanced-ml-header">
        <div className="advanced-ml-icon">
          <ShieldAlert size={22} />
        </div>

        <div>
          <h3>Wastage Risk Intelligence</h3>
          <p>Decision Tree Classifier</p>
        </div>
      </div>

      <div className="wastage-gauge-container">

        <ResponsiveContainer
          width="100%"
          height={230}
        >
          <PieChart>
            <Pie
              data={chartData}
              dataKey="value"
              startAngle={180}
              endAngle={0}
              cx="50%"
              cy="75%"
              innerRadius="65%"
              outerRadius="90%"
              stroke="none"
              isAnimationActive={true}
              animationDuration={900}
            >
              <Cell fill={color} />
              <Cell fill="#e8efeb" />
            </Pie>
          </PieChart>
        </ResponsiveContainer>

        <div className="wastage-gauge-value">

          <strong style={{ color }}>
            {hasConfidence
              ? `${confidence.toFixed(1)}%`
              : "N/A"}
          </strong>

          <span>Model confidence</span>

        </div>

      </div>

      <div className="wastage-gauge-scale">
        <span>0%</span>
        <span>100%</span>
      </div>

      <div
        className="wastage-risk-badge"
        style={{
          color,
          backgroundColor: `${color}15`,
          borderColor: `${color}40`
        }}
      >
        {risk} RISK
      </div>

      <div className="advanced-ml-recommendation">
        <strong>Model recommendation</strong>

        <p>
          {result.recommendation ||
            "Administrative review recommended."}
        </p>
      </div>

      <div className="advanced-ml-notice">
        Synthetic prediction only. Model confidence
        does not represent real-world accuracy,
        medicine safety or transfer eligibility.
      </div>

    </section>
  );
}