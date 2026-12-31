import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  Tooltip
} from "react-leaflet";

import "leaflet/dist/leaflet.css";
import "./hotspot-map.css";

const REGION_COORDINATES = {
  Behala: [22.4975, 88.3104],
  "Dum Dum": [22.6200, 88.4200],
  Garia: [22.4667, 88.3833],
  Jadavpur: [22.4980, 88.3714],
  "Salt Lake": [22.5867, 88.4171],
  Tollygunge: [22.4960, 88.3450]
};

const CLUSTER_COLORS = {
  0: "#ef4444",
  1: "#16a34a",
  2: "#f59e0b"
};

function formatNumber(value) {
  const number = Number(value);
  return value != null && Number.isFinite(number)
    ? number.toFixed(2)
    : "N/A";
}

export default function HotspotMap({ hotspots = [] }) {
  const regions = Array.isArray(hotspots)
    ? hotspots.filter(
        (item) =>
          item && Object.hasOwn(
            REGION_COORDINATES,
            item.region
          )
      )
    : [];

  return (
    <section className="hotspot-map-card">

      <div className="hotspot-map-header">
        <div>
          <span className="hotspot-eyebrow">
            MEDISHARE INTELLIGENCE
          </span>

          <h2>Regional Demand Hotspots</h2>

          <p>
            Interactive regional analysis powered
            by K-Means Clustering.
          </p>
        </div>

        <span className="hotspot-region-count">
          {regions.length} Regions
        </span>
      </div>

      <div className="hotspot-legend">
        {[0, 1, 2].map((cluster) => (
          <div
            className="hotspot-legend-item"
            key={cluster}
          >
            <span
              className="hotspot-legend-dot"
              style={{
                background: CLUSTER_COLORS[cluster]
              }}
            />

            Cluster {cluster}
          </div>
        ))}
      </div>

      <MapContainer
        center={[22.5500, 88.3650]}
        zoom={11}
        scrollWheelZoom={false}
        className="medishare-hotspot-map"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {regions.map((item) => {
          const color =
            CLUSTER_COLORS[item.cluster] || "#64748b";

          const demand = Number(item.average_demand);

          const radius = Number.isFinite(demand)
            ? Math.max(10, Math.min(25, demand / 10))
            : 10;

          return (
            <CircleMarker
              key={item.region}
              center={REGION_COORDINATES[item.region]}
              radius={radius}
              pathOptions={{
                color,
                fillColor: color,
                fillOpacity: 0.65,
                weight: 3
              }}
            >
              <Tooltip direction="top">
                {item.region}
              </Tooltip>

              <Popup>
                <div className="hotspot-popup">

                  <h3>{item.region}</h3>

                  <p>
                    <strong>Average demand:</strong>{" "}
                    {formatNumber(item.average_demand)}
                  </p>

                  <p>
                    <strong>Average stock:</strong>{" "}
                    {formatNumber(item.average_stock)}
                  </p>

                  <p>
                    <strong>Wastage risk rate:</strong>{" "}
                    {item.risk_rate != null
                      ? `${formatNumber(
                          Number(item.risk_rate) * 100
                        )}%`
                      : "N/A"}
                  </p>

                  <p>
                    <strong>Cluster:</strong>{" "}
                    {item.cluster}
                  </p>

                  <span className="hotspot-demo-label">
                    Synthetic demo data
                  </span>

                </div>
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>

      {regions.length === 0 && (
        <p className="hotspot-empty">
          No regional analytics data available.
        </p>
      )}

      <div className="hotspot-map-footer">
        Marker sizes represent average demand.
        Colours represent K-Means cluster membership.
        Locations are approximate regional centres.
        All analytics are synthetic and advisory.
      </div>

    </section>
  );
}