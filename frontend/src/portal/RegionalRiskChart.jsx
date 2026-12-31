import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LabelList
} from "recharts";

import { MapPin } from "lucide-react";

import "./advanced-ml.css";

export default function RegionalRiskChart({
  hotspots = []
}) {
  const data = Array.isArray(hotspots)
    ? hotspots
        .filter(item =>
          item &&
          item.risk_rate != null &&
          Number.isFinite(Number(item.risk_rate)) &&
          Number(item.risk_rate) >= 0 &&
          Number(item.risk_rate) <= 1
        )
        .map(item => ({
          region: item.region,

          risk: Number(
            (Number(item.risk_rate) * 100).toFixed(2)
          )
        }))
        .sort((a, b) => b.risk - a.risk)
    : [];

  if (data.length === 0) return null;

  const highestRisk = data[0];

  const averageRisk =
    data.reduce(
      (total, item) => total + item.risk,
      0
    ) / data.length;

  const axisMaximum = Math.min(
    100,
    Math.max(
      25,
      Math.ceil(
        (highestRisk.risk + 5) / 5
      ) * 5
    )
  );

  return (
    <section className="advanced-ml-card">

      <div className="advanced-ml-header">

        <div className="advanced-ml-icon">
          <MapPin size={22} />
        </div>

        <div>
          <h3>Regional Wastage Risk</h3>

          <p>
            Comparative synthetic regional analytics
          </p>
        </div>

      </div>

      <div className="advanced-stat-grid">

        <div className="advanced-stat">
          <span>Highest observed risk rate</span>

          <strong>
            {highestRisk.risk.toFixed(2)}%
          </strong>

          <small>{highestRisk.region}</small>
        </div>

        <div className="advanced-stat">
          <span>Mean regional risk rate</span>

          <strong>
            {averageRisk.toFixed(2)}%
          </strong>

          <small>
            Unweighted regional average
          </small>
        </div>

        <div className="advanced-stat">
          <span>Regions analysed</span>

          <strong>{data.length}</strong>

          <small>Synthetic dataset</small>
        </div>

      </div>

      <div className="advanced-regional-chart">

        <ResponsiveContainer
          width="100%"
          height="100%"
        >

          <BarChart
            data={data}
            layout="vertical"
            margin={{
              top: 10,
              right: 50,
              bottom: 10,
              left: 15
            }}
          >

            <CartesianGrid
              strokeDasharray="3 3"
              horizontal={false}
              stroke="#e2e8f0"
            />

            <XAxis
              type="number"
              domain={[0, axisMaximum]}
              tickFormatter={value => `${value}%`}
              fontSize={12}
            />

            <YAxis
              type="category"
              dataKey="region"
              width={85}
              fontSize={12}
            />

            <Tooltip
              formatter={value => [
                `${value}%`,
                "Observed risk rate"
              ]}
            />

            <Bar
              dataKey="risk"
              name="Risk rate"
              fill="#16805d"
              radius={[0, 7, 7, 0]}
              barSize={25}
              animationDuration={900}
            >

              <LabelList
                dataKey="risk"
                position="right"
                formatter={value => `${value}%`}
                fontSize={11}
                fill="#475569"
              />

            </Bar>

          </BarChart>

        </ResponsiveContainer>

      </div>

      <div className="advanced-ml-notice">
        Risk rates are derived from synthetic regional
        records. They are not verified real-world
        medicine wastage rates.
      </div>

    </section>
  );
}