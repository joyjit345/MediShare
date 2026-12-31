
import { useState, useEffect } from "react";

import {
  BrainCircuit,
  TrendingUp,
  ShieldAlert,
  MapPin,
  Handshake,
  RefreshCw,
  Activity
} from "lucide-react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from "recharts";

import { useAuth } from "./AuthContext";
import { errorMessage } from "./api";

// Interactive map
import HotspotMap from "./HotspotMap";

// Advanced ML visualizations
import WastageGauge from "./WastageGauge";
import RegionalRiskChart from "./RegionalRiskChart";
import MatchingChart from "./MatchingChart";

// Stylesheets
import "./ml.css";
import "./advanced-ml.css";

// ==========================================
// CONSTANTS
// ==========================================

const REGIONS = [
  "Garia",
  "Jadavpur",
  "Tollygunge",
  "Behala",
  "Salt Lake",
  "Dum Dum"
];

const MONTHS = [
  "January", "February", "March",
  "April", "May", "June",
  "July", "August", "September",
  "October", "November", "December"
];

// ==========================================
// REUSABLE COMPONENTS
// ==========================================

function MLCard({ icon: Icon, title, subtitle, children }) {
  return (
    <section className="ml-card">

      <div className="ml-card-header">

        <div className="ml-icon">
          <Icon size={23} />
        </div>

        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>

      </div>

      {children}

    </section>
  );
}

function NumberField({
  label,
  value,
  onChange,
  min = 0
}) {
  return (
    <label>

      {label}

      <input
        type="number"
        required
        min={min}
        max={Number.MAX_SAFE_INTEGER}
        step="1"
        value={value}
        onChange={e => onChange(e.target.value)}
      />

    </label>
  );
}

// ==========================================
// MAIN ML DASHBOARD
// ==========================================

export default function MLPage({ revision = 0 }) {

  const { api, user } = useAuth();

  // ========================================
  // STATE MANAGEMENT
  // ========================================

  const [health, setHealth] = useState(null);
  const [hotspots, setHotspots] = useState([]);
  const [matches, setMatches] = useState(null);

  const [demandResult, setDemandResult] = useState(null);
  const [wastageResult, setWastageResult] = useState(null);

  const [busy, setBusy] = useState({});
  const [errors, setErrors] = useState({});

  const [demand, setDemand] = useState({
    region: "Garia",
    medicine_category: "Analgesic",
    month: 12,
    previous_month_demand: 150
  });

  const [wastage, setWastage] = useState({
    stock_quantity: 500,
    days_to_expiry: 30,
    previous_month_demand: 50
  });

  const [reload, setReload] = useState(0);

  // ========================================
  // FORM UPDATE FUNCTIONS
  // ========================================

  function updateDemand(key, value) {

    setDemand(old => ({
      ...old,
      [key]: value
    }));

    setDemandResult(null);
  }

  function updateWastage(key, value) {

    setWastage(old => ({
      ...old,
      [key]: value
    }));

    setWastageResult(null);
  }

  // ========================================
  // LOAD ML SERVICE DATA
  // ========================================

  useEffect(() => {

    if (!api) return;

    const controller = new AbortController();

    setHealth(null);
    setHotspots([]);
    setMatches(null);

    async function load(key, endpoint, setter) {

      setBusy(old => ({
        ...old,
        [key]: true
      }));

      setErrors(old => ({
        ...old,
        [key]: ""
      }));

      try {

        const { data } = await api.get(endpoint, {
          signal: controller.signal
        });

        if (!controller.signal.aborted) {
          setter(data);
        }

      } catch (error) {

        if (!controller.signal.aborted) {

          setErrors(old => ({
            ...old,
            [key]: errorMessage(error)
          }));

        }

      } finally {

        if (!controller.signal.aborted) {

          setBusy(old => ({
            ...old,
            [key]: false
          }));

        }

      }

    }

    // Check ML service availability

    load(
      "health",
      "/ml/health",
      setHealth
    );

    // Load regional analytics

    load(
      "hotspots",
      "/ml/hotspots",
      data => {

        setHotspots(
          Array.isArray(data.hotspots)
            ? data.hotspots
            : []
        );

      }
    );

    // Load matching recommendations for admins

    if (user?.role === "admin") {

      load(
        "matches",
        "/ml/matches",
        setMatches
      );

    }

    return () => controller.abort();

  }, [api, user?.role, reload, revision]);

  // ========================================
  // DEMAND PREDICTION
  // RANDOM FOREST REGRESSION
  // ========================================

  async function predictDemand(event) {

    event.preventDefault();

    setBusy(old => ({
      ...old,
      demand: true
    }));

    setErrors(old => ({
      ...old,
      demand: ""
    }));

    setDemandResult(null);

    try {

      const { data } = await api.post(
        "/ml/demand",
        {
          region: demand.region,

          medicine_category:
            demand.medicine_category.trim(),

          month:
            Number(demand.month),

          previous_month_demand:
            Number(demand.previous_month_demand)
        }
      );

      setDemandResult(data);

    } catch (error) {

      setErrors(old => ({
        ...old,
        demand: errorMessage(error)
      }));

    } finally {

      setBusy(old => ({
        ...old,
        demand: false
      }));

    }

  }

  // ========================================
  // WASTAGE RISK PREDICTION
  // DECISION TREE CLASSIFIER
  // ========================================

  async function predictWastage(event) {

    event.preventDefault();

    setBusy(old => ({
      ...old,
      wastage: true
    }));

    setErrors(old => ({
      ...old,
      wastage: ""
    }));

    setWastageResult(null);

    try {

      const { data } = await api.post(
        "/ml/wastage",
        {
          stock_quantity:
            Number(wastage.stock_quantity),

          days_to_expiry:
            Number(wastage.days_to_expiry),

          previous_month_demand:
            Number(wastage.previous_month_demand)
        }
      );

      setWastageResult(data);

    } catch (error) {

      setErrors(old => ({
        ...old,
        wastage: errorMessage(error)
      }));

    } finally {

      setBusy(old => ({
        ...old,
        wastage: false
      }));

    }

  }

  // ========================================
  // CHART DATA
  // ========================================

  const demandChart = demandResult
    ? [
        {
          name: "Previous month",

          units:
            demandResult.previous_month_demand
        },
        {
          name: "Predicted demand",

          units:
            demandResult.predicted_monthly_demand
        }
      ]
    : [];

  const regionalChart = hotspots.map(item => ({
    ...item,

    average_demand:
      Number(item.average_demand.toFixed(2)),

    average_stock:
      Number(item.average_stock.toFixed(2))
  }));

  // ========================================
  // ERROR COMPONENT
  // ========================================

  const renderError = key => errors[key] && (

    <div className="ml-error" role="alert">

      {errors[key]}

    </div>

  );

  // ========================================
  // DASHBOARD UI
  // ========================================

  return (

    <div className="ml-page">

      {/* ===================================
          PAGE HEADER
      =================================== */}

      <div className="ml-hero">

        <div>

          <span className="ml-kicker">

            <BrainCircuit size={18} />

            MEDISHARE INTELLIGENCE

          </span>

          <h1>AI &amp; ML Analytics</h1>

          <p>
            Demand forecasting, wastage analysis and
            intelligent redistribution recommendations.
          </p>

        </div>

        <button
          className="ml-button ml-secondary"
          onClick={() => setReload(old => old + 1)}
        >

          <RefreshCw size={17} />

          Refresh

        </button>

      </div>

      {/* ===================================
          ML SERVICE STATUS
      =================================== */}

      <div className="ml-service-status">

        <Activity size={20} />

        <div>

          <strong>
            Machine Learning Service
          </strong>

          <p>

            {busy.health
              ? "Checking service..."
              : health?.models_loaded
                ? "All three ML models are loaded."
                : "Service availability not confirmed."}

          </p>

        </div>

        <span
          className={
            "ml-status " +
            (
              health?.models_loaded
                ? "ml-online"
                : "ml-offline"
            )
          }
        >

          {health?.models_loaded
            ? "Online"
            : "Unavailable"}

        </span>

      </div>

      {renderError("health")}

      {/* SYNTHETIC DEMONSTRATION NOTICE */}

      <div className="ml-notice">

        Synthetic demonstration only. Predictions are
        advisory and do not establish medicine safety,
        eligibility or transfer approval.

      </div>

      {/* ===================================
          SUMMARY CARDS
      =================================== */}

      <div className="ml-summary-grid">

        {/* DEMAND SUMMARY */}

        <div className="ml-summary ml-mint">

          <TrendingUp size={23} />

          <span>Predicted demand</span>

          <strong>

            {demandResult?.predicted_monthly_demand ?? "—"}

          </strong>

          <small>
            Random Forest Regression
          </small>

        </div>

        {/* WASTAGE SUMMARY */}

        <div className="ml-summary ml-yellow">

          <ShieldAlert size={23} />

          <span>Wastage risk</span>

          <strong>

            {wastageResult?.risk ?? "—"}

          </strong>

          <small>
            Decision Tree Classifier
          </small>

        </div>

        {/* REGIONAL SUMMARY */}

        <div className="ml-summary ml-blue">

          <MapPin size={23} />

          <span>Regional analysis</span>

          <strong>

            {hotspots.length} regions

          </strong>

          <small>
            K-Means Clustering
          </small>

        </div>

        {/* ADMIN MATCHING SUMMARY */}

        {user?.role === "admin" && (

          <div className="ml-summary ml-purple">

            <Handshake size={23} />

            <span>Smart matches</span>

            <strong>

              {matches?.total_matches ?? "—"}

            </strong>

            <small>
              Quantity Fit + FIFO
            </small>

          </div>

        )}

      </div>

      {/* ===================================
          PREDICTION FORMS
      =================================== */}

      <div className="ml-prediction-grid">

        {/* =================================
            DEMAND PREDICTION
        ================================= */}

        <MLCard
          icon={TrendingUp}
          title="Demand Prediction"
          subtitle="Random Forest Regression"
        >

          <form
            className="ml-form"
            onSubmit={predictDemand}
          >

            {/* REGION */}

            <label>

              Region

              <select
                value={demand.region}
                onChange={e =>
                  updateDemand(
                    "region",
                    e.target.value
                  )
                }
              >

                {REGIONS.map(region => (

                  <option key={region}>

                    {region}

                  </option>

                ))}

              </select>

            </label>

            {/* MEDICINE CATEGORY */}

            <label>

              Medicine category

              <input
                required
                maxLength={100}
                value={demand.medicine_category}
                onChange={e =>
                  updateDemand(
                    "medicine_category",
                    e.target.value
                  )
                }
              />

            </label>

            {/* MONTH */}

            <label>

              Month

              <select
                value={demand.month}
                onChange={e =>
                  updateDemand(
                    "month",
                    e.target.value
                  )
                }
              >

                {MONTHS.map((month, index) => (

                  <option
                    key={month}
                    value={index + 1}
                  >

                    {month}

                  </option>

                ))}

              </select>

            </label>

            {/* PREVIOUS MONTH DEMAND */}

            <NumberField
              label="Previous month demand"
              value={demand.previous_month_demand}
              onChange={value =>
                updateDemand(
                  "previous_month_demand",
                  value
                )
              }
            />

            {/* PREDICT BUTTON */}

            <button
              className="ml-button"
              disabled={busy.demand}
            >

              <TrendingUp size={18} />

              {busy.demand
                ? "Predicting..."
                : "Predict Demand"}

            </button>

          </form>

          {renderError("demand")}

          {/* DEMAND RESULT */}

          {demandResult && (

            <div className="ml-result" role="status">

              <span>
                Predicted monthly demand
              </span>

              <h2>

                {demandResult.predicted_monthly_demand} units

              </h2>

              <p>

                {demandResult.region} ·
                {" "}{demandResult.medicine_category}

              </p>

              {/* DEMAND COMPARISON CHART */}

              <div className="ml-chart ml-small-chart">

                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >

                  <BarChart data={demandChart}>

                    <CartesianGrid
                      strokeDasharray="3 3"
                    />

                    <XAxis
                      dataKey="name"
                      fontSize={11}
                    />

                    <YAxis
                      allowDecimals={false}
                    />

                    <Tooltip />

                    <Bar
                      dataKey="units"
                      fill="#16805d"
                      radius={[6, 6, 0, 0]}
                    />

                  </BarChart>

                </ResponsiveContainer>

              </div>

            </div>

          )}

        </MLCard>

        {/* =================================
            WASTAGE RISK ANALYSIS
        ================================= */}

        <MLCard
          icon={ShieldAlert}
          title="Wastage Risk Analysis"
          subtitle="Decision Tree Classifier"
        >

          <form
            className="ml-form"
            onSubmit={predictWastage}
          >

            {/* STOCK QUANTITY */}

            <NumberField
              label="Stock quantity"
              value={wastage.stock_quantity}
              onChange={value =>
                updateWastage(
                  "stock_quantity",
                  value
                )
              }
            />

            {/* DAYS TO EXPIRY */}

            <NumberField
              label="Days to expiry"
              value={wastage.days_to_expiry}
              onChange={value =>
                updateWastage(
                  "days_to_expiry",
                  value
                )
              }
            />

            {/* PREVIOUS MONTH DEMAND */}

            <NumberField
              label="Previous month demand"
              value={wastage.previous_month_demand}
              onChange={value =>
                updateWastage(
                  "previous_month_demand",
                  value
                )
              }
            />

            {/* ANALYSE BUTTON */}

            <button
              className="ml-button"
              disabled={busy.wastage}
            >

              <ShieldAlert size={18} />

              {busy.wastage
                ? "Analysing..."
                : "Analyse Wastage Risk"}

            </button>

          </form>

          {renderError("wastage")}

          {/* WASTAGE RESULT */}

          {wastageResult && (

            <div className="ml-result" role="status">

              <span>
                Predicted wastage risk
              </span>

              <h2
                className={
                  wastageResult.risk === "HIGH"
                    ? "ml-risk-high"
                    : "ml-risk-other"
                }
              >

                {wastageResult.risk}

              </h2>

              <p>

                Model confidence:
                {" "}{wastageResult.confidence}%

              </p>

              {/* EXISTING CONFIDENCE BAR */}

              <div className="ml-progress">

                <div
                  style={{
                    width: `${Math.max(
                      0,
                      Math.min(
                        100,
                        Number(wastageResult.confidence) || 0
                      )
                    )}%`
                  }}
                />

              </div>

              <p>

                {wastageResult.recommendation}

              </p>

              <small>

                Model confidence is not a guarantee of
                real-world accuracy or medicine safety.

              </small>

            </div>

          )}

        </MLCard>

      </div>

      {/* ===================================
          NEW: ADVANCED WASTAGE RISK GAUGE
      =================================== */}

      {!busy.wastage &&
        !errors.wastage &&
        wastageResult && (

          <WastageGauge
            result={wastageResult}
          />

      )}

      {/* ===================================
          INTERACTIVE LEAFLET HOTSPOT MAP
      =================================== */}

      {!busy.hotspots &&
        !errors.hotspots &&
        hotspots.length > 0 && (

          <HotspotMap
            hotspots={hotspots}
          />

      )}

      {/* ===================================
          REGIONAL DEMAND AND STOCK CHART
      =================================== */}

      <MLCard
        icon={MapPin}
        title="Regional Demand Hotspots"
        subtitle="K-Means Clustering"
      >

        {renderError("hotspots")}

        {busy.hotspots ? (

          <p>
            Loading regional analysis...
          </p>

        ) : hotspots.length > 0 ? (

          <>

            {/* REGIONAL BAR CHART */}

            <div className="ml-chart">

              <ResponsiveContainer
                width="100%"
                height="100%"
              >

                <BarChart data={regionalChart}>

                  <CartesianGrid
                    strokeDasharray="3 3"
                  />

                  <XAxis
                    dataKey="region"
                    fontSize={11}
                  />

                  <YAxis />

                  <Tooltip />

                  <Legend />

                  <Bar
                    dataKey="average_demand"
                    name="Average demand"
                    fill="#16805d"
                    radius={[5, 5, 0, 0]}
                  />

                  <Bar
                    dataKey="average_stock"
                    name="Average stock"
                    fill="#9bcbb8"
                    radius={[5, 5, 0, 0]}
                  />

                </BarChart>

              </ResponsiveContainer>

            </div>

            {/* REGIONAL ANALYTICS TABLE */}

            <div className="ml-table-scroll">

              <table className="ml-table">

                <thead>

                  <tr>

                    <th>Region</th>

                    <th>Average demand</th>

                    <th>Average stock</th>

                    <th>Risk rate</th>

                    <th>Cluster</th>

                  </tr>

                </thead>

                <tbody>

                  {hotspots.map(item => (

                    <tr key={item.region}>

                      <td>

                        {item.region}

                      </td>

                      <td>

                        {item.average_demand.toFixed(2)}

                      </td>

                      <td>

                        {item.average_stock.toFixed(2)}

                      </td>

                      <td>

                        {(item.risk_rate * 100).toFixed(1)}%

                      </td>

                      <td>

                        <span className="ml-cluster">

                          Cluster {item.cluster}

                        </span>

                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          </>

        ) : (

          <p>
            No regional data available.
          </p>

        )}

      </MLCard>

      {/* ===================================
          NEW: REGIONAL WASTAGE RISK CHART
      =================================== */}

      {!busy.hotspots &&
        !errors.hotspots &&
        hotspots.length > 0 && (

          <RegionalRiskChart
            hotspots={hotspots}
          />

      )}

      {/* ===================================
          NEW: ADMIN MATCHING VISUALIZATION
      =================================== */}

      {user?.role === "admin" &&
        !busy.matches &&
        !errors.matches &&
        matches && (

          <MatchingChart
            matches={matches}
          />

      )}

      {/* ===================================
          EXISTING ADMIN MATCHING TABLE
      =================================== */}

      {user?.role === "admin" && (

        <MLCard
          icon={Handshake}
          title="Smart Medicine Matching"
          subtitle="Quantity Fit + FIFO"
        >

          {renderError("matches")}

          {busy.matches ? (

            <p>
              Loading recommendations...
            </p>

          ) : matches?.matches?.length > 0 ? (

            <>

              {/* MATCHING SUMMARY */}

              <div className="ml-match-summary">

                <strong>

                  {matches.total_matches} recommendations

                </strong>

                <span>

                  {matches.total_candidates} candidates

                </span>

              </div>

              {matches.has_more_requests && (

                <p className="ml-notice">

                  Additional requests exist beyond this scan.

                </p>

              )}

              {/* MATCHING TABLE */}

              <div className="ml-table-scroll">

                <table className="ml-table">

                  <thead>

                    <tr>

                      <th>Rank</th>

                      <th>Medicine</th>

                      <th>Donor</th>

                      <th>NGO</th>

                      <th>Requested</th>

                      <th>Available</th>

                      <th>Suggested</th>

                      <th>Match</th>

                    </tr>

                  </thead>

                  <tbody>

                    {matches.matches.map((item, index) => (

                      <tr
                        key={
                          `${item.request_id}-${item.medicine_id}-${index}`
                        }
                      >

                        <td>

                          {item.rank}

                        </td>

                        <td>

                          {
                            item.medicine_name ??
                            item.medicineName ??
                            "—"
                          }

                        </td>

                        <td>

                          {
                            item.donor_organization ??
                            item.donorOrganization ??
                            "—"
                          }

                        </td>

                        <td>

                          {
                            item.ngo_organization ??
                            item.ngoOrganization ??
                            "—"
                          }

                        </td>

                        <td>

                          {item.requested_quantity}

                        </td>

                        <td>

                          {item.available_quantity}

                        </td>

                        <td>

                          <strong>

                            {item.suggested_quantity}

                          </strong>

                        </td>

                        <td>

                          {item.quantity_match}

                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

            </>

          ) : (

            <div className="ml-empty">

              <Handshake size={36} />

              <h3>

                No matching recommendations

              </h3>

              <p>

                {
                  matches?.message ||
                  "No matching records are currently available."
                }

              </p>

            </div>

          )}

          {/* MATCHING DISCLAIMER */}

          <div className="ml-notice">

            Recommendation only. No inventory is reserved,
            approved or transferred by this algorithm.

          </div>

        </MLCard>

      )}

    </div>

  );

}
