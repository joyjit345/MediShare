import { useEffect, useState } from "react";

import {
  Link,
  NavLink,
  Navigate,
  useNavigate,
  useParams
} from "react-router-dom";

import {
  LayoutDashboard,
  Package,
  ClipboardList,
  ShieldCheck,
  ArrowLeftRight,
  FileClock,
  LogOut,
  Menu,
  X,
  Plus,
  RefreshCw,
  ArrowUpRight,
  Pill,
  Building2,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  BrainCircuit
} from "lucide-react";

import Brand from "./Brand";
import { useAuth } from "./AuthContext";
import { errorMessage } from "./api";
import MLPage from "./MLPage";

// ==========================================
// HELPER FUNCTIONS
// ==========================================

const date = (value) =>
  value ? String(value).slice(0, 10) : "—";

const prettyRole = (role) =>
  ({
    donor: "Donor",
    ngo: "NGO / clinic",
    admin: "Administrator"
  }[role]);

const col = (key, label, format) => ({
  key,
  label,
  format
});

// ==========================================
// TABLE COLUMNS
// ==========================================

const medColumns = [
  col("medicineName", "Medicine"),
  col("category", "Category"),
  col("batchNumber", "Batch"),
  col("quantity", "Available units"),
  col("expiryDate", "Expiry", date),
  col("verificationStatus", "Review status")
];

const requestColumns = [
  col("medicineName", "Medicine"),
  col("donorOrganization", "Donor"),
  col("ngoOrganization", "NGO"),
  col("requestedQuantity", "Units"),
  col("status", "Status"),
  col("createdAt", "Submitted", date)
];

const transferColumns = [
  col("medicineName", "Medicine"),
  col("donorOrganization", "Donor"),
  col("ngoOrganization", "NGO"),
  col("quantity", "Units"),
  col("status", "Status"),
  col("createdAt", "Created", date)
];

const verificationColumns = [
  col("organizationName", "Organisation"),
  col("organizationType", "Type"),
  col("registrationNumber", "Registration"),
  col("status", "Status"),
  col("createdAt", "Submitted", date)
];

const section = (
  title,
  icon,
  endpoint,
  key,
  total,
  columns,
  tone
) => ({
  title,
  icon,
  endpoint,
  key,
  total,
  columns,
  tone
});

const verification = section(
  "Organisation verification",
  ShieldCheck,
  "/verifications/my-status",
  "applications",
  "totalApplications",
  verificationColumns,
  "blue"
);

const transfers = section(
  "Transfer history",
  ArrowLeftRight,
  "/workflow/transfers",
  "transfers",
  "totalTransfers",
  transferColumns,
  "lavender"
);

// ==========================================
// ROLE-BASED DASHBOARD SECTIONS
// ==========================================

const sections = {
  donor: {
    inventory: section(
      "My inventory",
      Package,
      "/medicines/my-inventory",
      "medicines",
      "totalMedicines",
      [
        ...medColumns,
        col("withdrawnAt", "Withdrawn", date)
      ],
      "mint"
    ),

    requests: section(
      "Incoming requests",
      ClipboardList,
      "/requests/incoming",
      "requests",
      "totalRequests",
      requestColumns,
      "yellow"
    ),

    verification,
    transfers
  },

  ngo: {
    available: section(
      "Available medicines",
      Pill,
      "/medicines/available",
      "medicines",
      "totalMedicines",
      [
        ...medColumns.slice(0, 5),
        col("donorOrganization", "Donor")
      ],
      "mint"
    ),

    requests: section(
      "My requests",
      ClipboardList,
      "/requests/my-requests",
      "requests",
      "totalRequests",
      requestColumns,
      "yellow"
    ),

    verification,
    transfers
  },

  admin: {
    verification: section(
      "Organisation applications",
      Building2,
      "/verifications",
      "applications",
      "totalApplications",
      verificationColumns,
      "blue"
    ),

    inventory: section(
      "Medicine review",
      Package,
      "/medicines",
      "medicines",
      "totalMedicines",
      [
        ...medColumns,
        col("donorOrganization", "Donor"),
        col("withdrawnAt", "Withdrawn", date)
      ],
      "mint"
    ),

    requests: section(
      "Medicine requests",
      ClipboardList,
      "/requests",
      "requests",
      "totalRequests",
      requestColumns,
      "yellow"
    ),

    transfers,

    audits: section(
      "Workflow audit",
      FileClock,
      "/workflow/audits",
      "auditLogs",
      "totalLogs",
      [
        col("action", "Action"),
        col("previousStatus", "Previous"),
        col("newStatus", "New"),
        col("previousQuantity", "Previous stock"),
        col("newQuantity", "New stock"),
        col("createdAt", "Recorded", date)
      ],
      "lavender"
    )
  }
};

// ==========================================
// STATUS BADGE
// ==========================================

function Badge({ value }) {
  const tone = [
    "Approved",
    "Completed",
    "Verified"
  ].includes(value)
    ? "good"
    : [
        "Rejected",
        "Revoked",
        "Cancelled"
      ].includes(value)
    ? "bad"
    : [
        "Pending",
        "Reserved",
        "Unverified"
      ].includes(value)
    ? "wait"
    : "neutral";

  return (
    <span className={"ms-badge ms-" + tone}>
      {value || "—"}
    </span>
  );
}

// ==========================================
// API DATA FETCHING HOOK
// ==========================================

function useData(
  endpoint,
  page,
  revision,
  blocked = false,
  limit = 10
) {
  const { api } = useAuth();

  const [state, setState] = useState({
    busy: true,
    data: null,
    error: ""
  });

  useEffect(() => {
    if (blocked || !api || !endpoint) {
      setState({
        busy: false,
        data: null,
        error: ""
      });

      return;
    }

    const ctrl = new AbortController();

    setState({
      busy: true,
      data: null,
      error: ""
    });

    api
      .get(endpoint, {
        params: {
          page,
          limit
        },
        signal: ctrl.signal
      })
      .then(({ data }) => {
        if (!ctrl.signal.aborted) {
          setState({
            busy: false,
            data,
            error: ""
          });
        }
      })
      .catch((error) => {
        if (!ctrl.signal.aborted) {
          setState({
            busy: false,
            data: null,
            error: errorMessage(error)
          });
        }
      });

    return () => ctrl.abort();
  }, [
    api,
    endpoint,
    page,
    revision,
    blocked,
    limit
  ]);

  return state;
}

// ==========================================
// DASHBOARD STATISTICS CARD
// ==========================================

function StatCard({
  item,
  path,
  blocked,
  revision
}) {
  const state = useData(
    item.endpoint,
    1,
    revision,
    blocked,
    1
  );

  const Icon = item.icon;

  return (
    <Link
      className={"ms-stat ms-" + item.tone}
      to={path}
    >
      <div className="ms-stat-head">
        <span>{item.title}</span>
        <Icon size={19} />
      </div>

      <strong>
        {blocked
          ? "—"
          : state.busy
          ? "…"
          : state.error
          ? "—"
          : state.data?.pagination?.[item.total] ??
            state.data?.[item.key]?.length ??
            0}
      </strong>

      <span className="ms-stat-foot">
        {blocked
          ? "Verification required"
          : state.error
          ? "Data unavailable"
          : "View records"}

        <ArrowUpRight size={14} />
      </span>
    </Link>
  );
}

// ==========================================
// DASHBOARD OVERVIEW
// ==========================================

function Overview({
  role,
  user,
  revision
}) {
  const entries = Object.entries(
    sections[role]
  );

  return (
    <>
      <div className="ms-welcome">
        <div>
          <span className="ms-kicker">
            <ShieldCheck size={16} />
            MediShare workspace
          </span>

          <h1>Welcome, {user.name}.</h1>

          <p>
            {user.organizationName} ·{" "}
            {prettyRole(role)}
          </p>
        </div>

        <div className="ms-welcome-mark">
          <Pill
            size={62}
            strokeWidth={1.1}
          />
        </div>
      </div>

      {role !== "admin" &&
        !user.isVerified && (
          <div className="ms-alert">
            <ShieldCheck size={20} />

            <div>
              <strong>
                Organisation verification required
              </strong>

              <p>
                Submit your details to unlock
                inventory and request operations.
              </p>
            </div>

            <Link
              className="ms-btn ms-primary"
              to="/dashboard/verification"
            >
              View verification
            </Link>
          </div>
        )}

      <div className="ms-section-title">
        <h2>Workspace overview</h2>

        <span className="ms-muted">
          Live demo records
        </span>
      </div>

      <div className="ms-stat-grid">
        {entries.map(([key, item]) => (
          <StatCard
            key={key}
            item={item}
            path={"/dashboard/" + key}
            revision={revision}
            blocked={
              role === "ngo" &&
              key === "available" &&
              !user.isVerified
            }
          />
        ))}

        <Link
          className="ms-stat ms-mint"
          to="/dashboard/ml"
        >
          <div className="ms-stat-head">
            <span>AI & ML Analytics</span>

            <BrainCircuit size={19} />
          </div>

          <strong>AI</strong>

          <span className="ms-stat-foot">
            Explore predictions

            <ArrowUpRight size={14} />
          </span>
        </Link>
      </div>

      <div className="ms-guidance">
        <div className="ms-icon ms-mint">
          <ShieldCheck size={25} />
        </div>

        <div>
          <h3>
            Safety comes before every transfer.
          </h3>

          <p>
            Organisation verification, inventory
            review and allocation are separate
            steps. All records and decisions in
            this workspace are synthetic
            demonstrations.
          </p>
        </div>
      </div>

      <div className="ms-panel">
        <h2>Quick access</h2>

        <div className="ms-quick-grid">
          {entries.map(([key, item]) => (
            <Link
              className="ms-quick"
              to={"/dashboard/" + key}
              key={key}
            >
              <item.icon size={20} />

              <span>{item.title}</span>

              <ArrowUpRight size={15} />
            </Link>
          ))}

          <Link
            className="ms-quick"
            to="/dashboard/ml"
          >
            <BrainCircuit size={20} />

            <span>AI & ML Analytics</span>

            <ArrowUpRight size={15} />
          </Link>
        </div>
      </div>
    </>
  );
}

// ==========================================
// FORM FIELD CONFIGURATION
// ==========================================

const field = (
  key,
  label,
  type = "text",
  value = "",
  extra = {}
) => ({
  key,
  label,
  type,
  value,
  ...extra
});

const medicineFields = (row) => [
  field(
    "medicineName",
    "Medicine name",
    "text",
    row?.medicineName
  ),

  field(
    "category",
    "Category",
    "text",
    row?.category
  ),

  field(
    "quantity",
    "Available units",
    "number",
    row?.quantity,
    {
      min: 1,
      max: Number.MAX_SAFE_INTEGER
    }
  ),

  field(
    "expiryDate",
    "Expiry date",
    "date",
    row?.expiryDate
      ? date(row.expiryDate)
      : ""
  ),

  field(
    "storageLocation",
    "Storage location",
    "text",
    row?.storageLocation
  ),

  field(
    "batchNumber",
    "Batch number",
    "text",
    row?.batchNumber
  ),

  field(
    "manufacturer",
    "Manufacturer",
    "text",
    row?.manufacturer
  ),

  field(
    "storageConditions",
    "Storage conditions",
    "textarea",
    row?.storageConditions
  )
];

const reasonField = () =>
  field(
    "reason",
    "Reason",
    "textarea",
    "",
    {
      maxLength: 500
    }
  );

const verificationFields = (user) => [
  field(
    "organizationName",
    "Organisation name",
    "text",
    user.organizationName,
    {
      readOnly: true
    }
  ),

  field(
    "organizationType",
    "Organisation type",
    "select",
    user.role === "donor"
      ? "Pharmacy"
      : "NGO",
    {
      options: [
        "Pharmacy",
        "Hospital",
        "NGO",
        "Healthcare Foundation",
        "Other"
      ]
    }
  ),

  field(
    "registrationNumber",
    "Registration number"
  ),

  field(
    "officialEmail",
    "Official email",
    "email"
  ),

  field(
    "contactNumber",
    "Contact number",
    "tel"
  ),

  field(
    "address",
    "Organisation address",
    "textarea"
  )
];

// ==========================================
// ACTION DIALOG / MODAL
// ==========================================

function ActionDialog({
  spec,
  close,
  after
}) {
  const { api } = useAuth();

  const [values, setValues] = useState(
    () =>
      Object.fromEntries(
        (spec.fields || []).map((f) => [
          f.key,
          f.value ?? ""
        ])
      )
  );

  const [confirmed, setConfirmed] =
    useState(false);

  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();

    if (
      busy ||
      ((spec.demo || spec.confirmOnly) &&
        !confirmed)
    ) {
      return;
    }

    setBusy(true);
    setError("");

    try {
      const body = {
        ...(spec.payload || {})
      };

      for (const f of spec.fields || []) {
        body[f.key] =
          f.type === "number"
            ? Number(values[f.key])
            : values[f.key];
      }

      if (spec.demo) {
        body.demoAcknowledged = true;
      }

      const { data } = await api.request({
        method: spec.method,
        url: spec.url,
        data: body
      });

      setBusy(false);

      after(
        data.message ||
          "Saved successfully."
      );
    } catch (error) {
      setError(errorMessage(error));
      setBusy(false);
    }
  }

  function updateValue(key, value) {
    setValues((previous) => ({
      ...previous,
      [key]: value
    }));
  }

  return (
    <div
      className="ms-overlay"
      onClick={(event) => {
        if (
          event.target ===
            event.currentTarget &&
          !busy
        ) {
          close();
        }
      }}
    >
      <section
        className="ms-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={spec.title}
      >
        <div className="ms-dialog-head">
          <h2>{spec.title}</h2>

          <button
            className="ms-plain"
            aria-label="Close"
            onClick={close}
            disabled={busy}
          >
            <X size={22} />
          </button>
        </div>

        {spec.description && (
          <p className="ms-muted">
            {spec.description}
          </p>
        )}

        {spec.info && (
          <dl className="ms-details">
            {Object.entries(spec.info).map(
              ([key, value]) => (
                <div key={key}>
                  <dt>{key}</dt>
                  <dd>{value ?? "—"}</dd>
                </div>
              )
            )}
          </dl>
        )}

        {spec.readOnly ? (
          <button
            className="ms-btn ms-primary"
            onClick={close}
          >
            Close
          </button>
        ) : (
          <form onSubmit={submit}>
            {error && (
              <div
                className="ms-alert ms-error"
                role="alert"
              >
                {error}
              </div>
            )}

            {(spec.fields || []).map((f) => (
              <label key={f.key}>
                {f.label}

                {f.type === "textarea" ? (
                  <textarea
                    required
                    maxLength={
                      f.maxLength || 500
                    }
                    value={values[f.key]}
                    onChange={(event) =>
                      updateValue(
                        f.key,
                        event.target.value
                      )
                    }
                  />
                ) : f.type === "select" ? (
                  <select
                    value={values[f.key]}
                    onChange={(event) =>
                      updateValue(
                        f.key,
                        event.target.value
                      )
                    }
                  >
                    {f.options.map((option) => (
                      <option key={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    required
                    type={f.type}
                    value={values[f.key]}
                    readOnly={f.readOnly}
                    min={f.min}
                    max={f.max}
                    step={
                      f.type === "number"
                        ? 1
                        : undefined
                    }
                    onChange={(event) =>
                      updateValue(
                        f.key,
                        event.target.value
                      )
                    }
                  />
                )}
              </label>
            ))}

            {(spec.demo ||
              spec.confirmOnly) && (
              <label className="ms-check">
                <input
                  type="checkbox"
                  required
                  checked={confirmed}
                  onChange={(event) =>
                    setConfirmed(
                      event.target.checked
                    )
                  }
                />

                I confirm this is a synthetic
                demonstration, not a real
                medicine decision.
              </label>
            )}

            <div className="ms-dialog-actions">
              <button
                type="button"
                className="ms-btn ms-secondary"
                onClick={close}
                disabled={busy}
              >
                Cancel
              </button>

              <button
                type="submit"
                className={
                  "ms-btn " +
                  (spec.danger
                    ? "ms-danger"
                    : "ms-primary")
                }
                disabled={
                  busy ||
                  ((spec.demo ||
                    spec.confirmOnly) &&
                    !confirmed)
                }
              >
                {busy
                  ? "Saving…"
                  : spec.submit ||
                    "Confirm"}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

// ==========================================
// TABLE CELL
// ==========================================

function Cell({ column, row }) {
  const value = row[column.key];

  if (
    [
      "status",
      "verificationStatus"
    ].includes(column.key)
  ) {
    return <Badge value={value} />;
  }

  return column.format
    ? column.format(value)
    : value ?? "—";
}

// ==========================================
// TABLE PAGE
// ==========================================

function TablePage({
  name,
  role,
  user,
  revision,
  onChange
}) {
  const item = sections[role][name];

  const { api, refreshProfile } =
    useAuth();

  const [page, setPage] = useState(1);

  const [modal, setModal] =
    useState(null);

  const [notice, setNotice] =
    useState("");

  const [detailError, setDetailError] =
    useState("");

  const [detailBusy, setDetailBusy] =
    useState(false);

  const blocked =
    role === "ngo" &&
    name === "available" &&
    !user.isVerified;

  const state = useData(
    item.endpoint,
    page,
    revision,
    blocked
  );

  const records =
    state.data?.[item.key] || [];

  const pagination =
    state.data?.pagination;

  const workflow = "/workflow";

  function open(
    title,
    url,
    options = {}
  ) {
    setModal({
      title,
      url,
      method: "patch",
      ...options
    });
  }

  // ========================================
  // ORGANISATION APPLICATION DETAILS
  // ========================================

  async function detail(
    row,
    approve = false
  ) {
    setDetailBusy(true);
    setDetailError("");

    try {
      const { data } = await api.get(
        "/verifications/" + row._id
      );

      const a = data.application;

      const info = {
        Organisation: a.organizationName,
        Type: a.organizationType,
        Registration: a.registrationNumber,
        Email: a.officialEmail,
        Phone: a.contactNumber,
        Address: a.address,
        Status: a.status,

        Documents:
          (a.documents || [])
            .map((d) => d.fileName)
            .join(", ") ||
          "None supplied (demo)",

        "Rejection reason":
          a.rejectionReason,

        "Revocation reason":
          a.revocationReason
      };

      if (approve) {
        open(
          "Approve demo organisation",
          "/verifications/" +
            row._id +
            "/approve",
          {
            demo: true,
            info
          }
        );
      } else {
        setModal({
          title: "Application details",
          readOnly: true,
          info
        });
      }
    } catch (error) {
      setDetailError(
        errorMessage(error)
      );
    } finally {
      setDetailBusy(false);
    }
  }

  // ========================================
  // ROLE-BASED TABLE ACTIONS
  // ========================================

  function actions(row) {
    const btn = (
      label,
      fn,
      extra = {}
    ) => (
      <button
        key={label}
        className={
          "ms-btn ms-small " +
          (extra.danger
            ? "ms-danger-outline"
            : "ms-secondary")
        }
        onClick={fn}
        disabled={extra.disabled}
      >
        {label}
      </button>
    );

    const a = [];

    // Donor inventory management

    if (
      role === "donor" &&
      name === "inventory" &&
      user.isVerified &&
      row.verificationStatus ===
        "Pending" &&
      !row.withdrawnAt
    ) {
      a.push(
        btn("Edit", () =>
          open(
            "Edit medicine",
            "/medicines/" + row._id,
            {
              fields:
                medicineFields(row),

              submit: "Save changes"
            }
          )
        )
      );

      a.push(
        btn(
          "Withdraw",
          () =>
            open(
              "Withdraw medicine",
              "/medicines/" + row._id,
              {
                method: "delete",

                danger: true,

                description:
                  "Remove this pending record from active inventory. History is preserved.",

                submit: "Withdraw"
              }
            ),
          {
            danger: true
          }
        )
      );
    }

    // NGO medicine requests

    if (
      role === "ngo" &&
      name === "available" &&
      user.isVerified
    ) {
      a.push(
        btn("Request", () =>
          open(
            "Request " +
              row.medicineName,
            "/requests",
            {
              method: "post",

              payload: {
                medicineId: row._id
              },

              fields: [
                field(
                  "requestedQuantity",
                  "Requested units",
                  "number",
                  1,
                  {
                    min: 1,
                    max: row.quantity
                  }
                ),

                field(
                  "purpose",
                  "Demo purpose",
                  "textarea",
                  "",
                  {
                    maxLength: 500
                  }
                )
              ],

              description:
                "Submitting a request does not reserve stock.",

              submit: "Submit request"
            }
          )
        )
      );
    }

    // NGO request cancellation

    if (
      role === "ngo" &&
      name === "requests" &&
      row.status === "Pending"
    ) {
      a.push(
        btn(
          "Cancel",
          () =>
            open(
              "Cancel request",
              "/requests/" +
                row._id +
                "/cancel",
              {
                fields: [
                  reasonField()
                ],

                danger: true,

                submit: "Cancel request"
              }
            ),
          {
            danger: true
          }
        )
      );
    }

    // Administrator organisation verification

    if (
      role === "admin" &&
      name === "verification"
    ) {
      a.push(
        btn(
          "Details",
          () => detail(row),
          {
            disabled: detailBusy
          }
        )
      );

      if (row.status === "Pending") {
        a.push(
          btn(
            "Approve",
            () => detail(row, true),
            {
              disabled: detailBusy
            }
          )
        );

        a.push(
          btn(
            "Reject",
            () =>
              open(
                "Reject organisation",
                "/verifications/" +
                  row._id +
                  "/reject",
                {
                  confirmOnly: true,

                  fields: [
                    reasonField()
                  ],

                  danger: true
                }
              ),
            {
              danger: true
            }
          )
        );
      }

      if (row.status === "Approved") {
        a.push(
          btn(
            "Revoke",
            () =>
              open(
                "Revoke organisation verification",
                "/verifications/" +
                  row._id +
                  "/revoke",
                {
                  confirmOnly: true,

                  fields: [
                    reasonField()
                  ],

                  danger: true
                }
              ),
            {
              danger: true
            }
          )
        );
      }
    }

    // Administrator synthetic medicine review

    if (
      role === "admin" &&
      name === "inventory" &&
      row.verificationStatus ===
        "Pending" &&
      !row.withdrawnAt &&
      row.demoOnly === true
    ) {
      const info = {
        Medicine: row.medicineName,
        Batch: row.batchNumber,
        Manufacturer: row.manufacturer,
        Expiry: date(row.expiryDate),
        Storage: row.storageConditions,
        Location: row.storageLocation,
        Units: row.quantity
      };

      a.push(
        btn("Review", () =>
          setModal({
            title: "Inventory details",
            readOnly: true,
            info
          })
        )
      );

      a.push(
        btn("Approve", () =>
          open(
            "Approve synthetic inventory",
            workflow +
              "/medicines/" +
              row._id +
              "/approve",
            {
              demo: true,
              info
            }
          )
        )
      );

      a.push(
        btn(
          "Reject",
          () =>
            open(
              "Reject inventory",
              workflow +
                "/medicines/" +
                row._id +
                "/reject",
              {
                demo: true,

                fields: [
                  reasonField()
                ],

                danger: true,

                info
              }
            ),
          {
            danger: true
          }
        )
      );
    }

    // Administrator request management

    if (
      role === "admin" &&
      name === "requests" &&
      row.status === "Pending"
    ) {
      const info = {
        Medicine: row.medicineName,
        Donor: row.donorOrganization,
        NGO: row.ngoOrganization,
        Units: row.requestedQuantity,
        Purpose: row.purpose
      };

      a.push(
        btn("Approve", () =>
          open(
            "Approve simulated allocation",
            workflow +
              "/requests/" +
              row._id +
              "/approve",
            {
              demo: true,

              info,

              description:
                "Approval reserves available units transactionally."
            }
          )
        )
      );

      a.push(
        btn(
          "Reject",
          () =>
            open(
              "Reject demo request",
              workflow +
                "/requests/" +
                row._id +
                "/reject",
              {
                demo: true,

                fields: [
                  reasonField()
                ],

                danger: true,

                info
              }
            ),
          {
            danger: true
          }
        )
      );
    }

    // Administrator transfer management

    if (
      role === "admin" &&
      name === "transfers" &&
      row.status === "Reserved"
    ) {
      a.push(
        btn("Complete", () =>
          open(
            "Complete simulated transfer",
            workflow +
              "/transfers/" +
              row._id +
              "/complete",
            {
              demo: true,

              info: {
                Medicine:
                  row.medicineName,

                Units: row.quantity
              }
            }
          )
        )
      );

      a.push(
        btn(
          "Cancel",
          () =>
            open(
              "Cancel simulated transfer",
              workflow +
                "/transfers/" +
                row._id +
                "/cancel",
              {
                demo: true,

                fields: [
                  reasonField()
                ],

                danger: true,

                description:
                  "Cancellation restores reserved stock."
              }
            ),
          {
            danger: true
          }
        )
      );
    }

    // Workflow audit details

    if (
      role === "admin" &&
      name === "audits"
    ) {
      a.push(
        btn("Details", () =>
          setModal({
            title: "Audit record",

            readOnly: true,

            info: {
              Action: row.action,

              "Actor ID": row.actorId,

              "Medicine ID":
                row.medicineId,

              "Request ID":
                row.requestId,

              "Transfer ID":
                row.transferId,

              Reason: row.reason,

              Recorded: row.createdAt
            }
          })
        )
      );
    }

    return a.length ? (
      <div className="ms-row-actions">
        {a}
      </div>
    ) : (
      <span className="ms-muted">
        —
      </span>
    );
  }

  // ========================================
  // PAGE PERMISSIONS
  // ========================================

  const canApply =
    (role === "donor" ||
      role === "ngo") &&
    name === "verification" &&
    state.data &&
    !state.data.isVerified &&
    !["Pending", "Approved"].includes(
      state.data.currentStatus
    );

  const canAdd =
    role === "donor" &&
    name === "inventory" &&
    user.isVerified;

  const showActions =
    name === "audits" ||
    role === "admin" ||
    (role === "ngo" &&
      ["available", "requests"].includes(
        name
      )) ||
    (role === "donor" &&
      name === "inventory");

  async function after(message) {
    setModal(null);
    setNotice(message);
    onChange();

    try {
      await refreshProfile();
    } catch (error) {
      setDetailError(
        errorMessage(error)
      );
    }
  }

  // ========================================
  // TABLE PAGE UI
  // ========================================

  return (
    <>
      <div className="ms-page-head">
        <div>
          <span className="ms-kicker">
            MediShare workspace
          </span>

          <h1>{item.title}</h1>
        </div>

        <div className="ms-row-actions">
          <button
            className="ms-btn ms-secondary"
            onClick={() => {
              onChange();

              refreshProfile().catch(
                (error) =>
                  setDetailError(
                    errorMessage(error)
                  )
              );
            }}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          {canAdd && (
            <button
              className="ms-btn ms-primary"
              onClick={() =>
                open(
                  "Add demo medicine",
                  "/medicines",
                  {
                    method: "post",

                    fields:
                      medicineFields(),

                    submit:
                      "Add medicine"
                  }
                )
              }
            >
              <Plus size={17} />
              Add medicine
            </button>
          )}

          {canApply && (
            <button
              className="ms-btn ms-primary"
              onClick={() =>
                open(
                  "Apply for verification",
                  "/verifications/apply",
                  {
                    method: "post",

                    fields:
                      verificationFields(
                        user
                      ),

                    submit:
                      "Submit application"
                  }
                )
              }
            >
              <Plus size={17} />
              Apply for verification
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div
          className="ms-alert"
          role="status"
        >
          {notice}

          <button
            className="ms-plain"
            aria-label="Dismiss"
            onClick={() => setNotice("")}
          >
            <X size={18} />
          </button>
        </div>
      )}

      {detailError && (
        <div
          className="ms-alert ms-error"
          role="alert"
        >
          {detailError}
        </div>
      )}

      {name === "verification" &&
        role !== "admin" &&
        state.data && (
          <div className="ms-guidance">
            <div className="ms-icon ms-blue">
              <ShieldCheck size={23} />
            </div>

            <div>
              <h3>
                Current verification status:{" "}
                <Badge
                  value={
                    state.data.currentStatus
                  }
                />
              </h3>

              <p>
                {state.data
                  .latestApplication
                  ?.rejectionReason ||
                  state.data
                    .latestApplication
                    ?.revocationReason ||
                  "Review your application history below."}
              </p>
            </div>
          </div>
        )}

      {blocked ? (
        <div className="ms-panel ms-empty">
          <ShieldCheck size={30} />

          <h2>Verification required</h2>

          <p>
            Complete organisation
            verification to browse inventory.
          </p>

          <Link
            className="ms-btn ms-primary"
            to="/dashboard/verification"
          >
            Go to verification
          </Link>
        </div>
      ) : (
        <div className="ms-panel ms-table-panel">
          <div className="ms-table-head">
            <h2>{item.title}</h2>

            <span className="ms-muted">
              {pagination?.[item.total] ??
                records.length}{" "}
              records
            </span>
          </div>

          {state.busy ? (
            <div
              className="ms-empty"
              role="status"
            >
              Loading records…
            </div>
          ) : state.error ? (
            <div
              className="ms-empty"
              role="alert"
            >
              <AlertCircle size={25} />

              <p>{state.error}</p>

              <button
                className="ms-btn ms-secondary"
                onClick={onChange}
              >
                Retry
              </button>
            </div>
          ) : records.length === 0 ? (
            <div className="ms-empty">
              <item.icon size={30} />

              <h3>No records found</h3>

              <p>
                {name === "available"
                  ? "No approved demo inventory is available yet."
                  : "Records will appear here when created."}
              </p>
            </div>
          ) : (
            <div className="ms-table-scroll">
              <table>
                <thead>
                  <tr>
                    {item.columns.map(
                      (column) => (
                        <th key={column.key}>
                          {column.label}
                        </th>
                      )
                    )}

                    {showActions && (
                      <th>Actions</th>
                    )}
                  </tr>
                </thead>

                <tbody>
                  {records.map((row) => (
                    <tr key={row._id}>
                      {item.columns.map(
                        (column) => (
                          <td
                            key={column.key}
                          >
                            <Cell
                              column={column}
                              row={row}
                            />
                          </td>
                        )
                      )}

                      {showActions && (
                        <td>
                          {actions(row)}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {pagination && (
            <div className="ms-pagination">
              <span>
                Page {page} of{" "}
                {Math.max(
                  1,
                  pagination.totalPages
                )}
              </span>

              <div className="ms-row-actions">
                <button
                  className="ms-btn ms-secondary ms-small"
                  disabled={
                    page <= 1 ||
                    state.busy
                  }
                  onClick={() =>
                    setPage(
                      (previous) =>
                        previous - 1
                    )
                  }
                >
                  <ChevronLeft size={16} />
                  Previous
                </button>

                <button
                  className="ms-btn ms-secondary ms-small"
                  disabled={
                    page >=
                      pagination.totalPages ||
                    state.busy
                  }
                  onClick={() =>
                    setPage(
                      (previous) =>
                        previous + 1
                    )
                  }
                >
                  Next
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {modal && (
        <ActionDialog
          spec={modal}
          close={() => setModal(null)}
          after={after}
        />
      )}
    </>
  );
}

// ==========================================
// MAIN DASHBOARD COMPONENT
// ==========================================

export default function Dashboard() {
  const {
    user,
    logout,
    refreshProfile
  } = useAuth();

  const {
    section: name = "overview"
  } = useParams();

  const nav = useNavigate();

  const [menu, setMenu] =
    useState(false);

  const [revision, setRevision] =
    useState(0);

  const [refreshError, setRefreshError] =
    useState("");

  // Authentication check

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
      />
    );
  }

  const role = user.role;

  // Role check

  if (
    !["donor", "ngo", "admin"].includes(
      role
    )
  ) {
    return (
      <Navigate
        to="/"
        replace
      />
    );
  }

  // Dashboard section check

  if (
    name !== "overview" &&
    name !== "ml" &&
    !Object.hasOwn(
      sections[role],
      name
    )
  ) {
    return (
      <Navigate
        to="/dashboard"
        replace
      />
    );
  }

  // Refresh dashboard

  const refresh = () => {
    setRevision(
      (previous) => previous + 1
    );

    setRefreshError("");

    refreshProfile().catch((error) =>
      setRefreshError(
        errorMessage(error)
      )
    );
  };

  // Logout

  const signOut = () => {
    logout();

    nav("/login", {
      replace: true
    });
  };

  // Breadcrumb

  const pageTitle =
    name === "overview"
      ? "Overview"
      : name === "ml"
      ? "AI & ML Analytics"
      : sections[role][name].title;

  const initial =
    user.name
      ?.slice(0, 1)
      .toUpperCase() || "M";

  // ========================================
  // DASHBOARD LAYOUT
  // ========================================

  return (
    <div className="ms-portal ms-shell">

      {/* Mobile sidebar overlay */}

      {menu && (
        <button
          className="ms-scrim"
          aria-label="Close menu"
          onClick={() => setMenu(false)}
        />
      )}

      {/* Sidebar */}

      <aside
        className={
          "ms-sidebar " +
          (menu ? "ms-open" : "")
        }
      >
        <div className="ms-sidebar-top">
          <Brand to="/dashboard" />

          <button
            className="ms-plain ms-mobile"
            aria-label="Close menu"
            onClick={() => setMenu(false)}
          >
            <X size={21} />
          </button>
        </div>

        {/* User information */}

        <div className="ms-role">
          <span className="ms-avatar">
            {initial}
          </span>

          <div>
            <strong>
              {prettyRole(role)}
            </strong>

            <small>
              {user.organizationName}
            </small>
          </div>
        </div>

        {/* Navigation */}

        <nav aria-label="Dashboard navigation">
          <NavLink
            end
            to="/dashboard"
            onClick={() => setMenu(false)}
          >
            <LayoutDashboard size={19} />
            Overview
          </NavLink>

          {Object.entries(
            sections[role]
          ).map(([key, item]) => (
            <NavLink
              key={key}
              to={"/dashboard/" + key}
              onClick={() =>
                setMenu(false)
              }
            >
              <item.icon size={19} />

              {item.title}
            </NavLink>
          ))}

          {/* AI & ML Analytics */}

          <NavLink
            to="/dashboard/ml"
            onClick={() =>
              setMenu(false)
            }
          >
            <BrainCircuit size={19} />

            AI &amp; ML Analytics
          </NavLink>
        </nav>

        {/* Sidebar bottom */}

        <div className="ms-sidebar-bottom">
          <Link to="/">
            Public homepage
          </Link>

          <button
            className="ms-btn ms-secondary ms-full"
            onClick={signOut}
          >
            <LogOut size={17} />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main content */}

      <div className="ms-main">

        {/* Top navigation bar */}

        <header className="ms-topbar">
          <div className="ms-top-left">
            <button
              className="ms-plain ms-mobile"
              aria-label="Open menu"
              onClick={() =>
                setMenu(true)
              }
            >
              <Menu size={24} />
            </button>

            <span className="ms-muted">
              MediShare / {pageTitle}
            </span>
          </div>

          <div className="ms-top-right">
            <span className="ms-demo">
              Demo data
            </span>

            {role !== "admin" && (
              <Badge
                value={
                  user.isVerified
                    ? "Verified"
                    : "Unverified"
                }
              />
            )}

            <button
              aria-label="Refresh dashboard"
              className="ms-plain"
              onClick={refresh}
            >
              <RefreshCw size={18} />
            </button>

            <span className="ms-avatar">
              {initial}
            </span>
          </div>
        </header>

        {/* Dynamic page content */}

        <main className="ms-content">
          {refreshError && (
            <div
              className="ms-alert ms-error"
              role="alert"
            >
              {refreshError}
            </div>
          )}

          {name === "overview" ? (
            <Overview
              role={role}
              user={user}
              revision={revision}
            />
          ) : name === "ml" ? (
            <MLPage
              key={role}
              revision={revision}
            />
          ) : (
            <TablePage
              key={role + ":" + name}
              name={name}
              role={role}
              user={user}
              revision={revision}
              onChange={() =>
                setRevision(
                  (previous) =>
                    previous + 1
                )
              }
            />
          )}

          {/* Footer */}

          <footer className="ms-footer">
            MediShare · Synthetic
            demonstration only · Not
            authorised for real medicine
            transfers.
          </footer>
        </main>
      </div>
    </div>
  );
}