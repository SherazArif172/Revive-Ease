import React from "react";
import { useSelector } from "react-redux";
import { Cell, Pie, PieChart } from "recharts";
import DataTable from "../../../../Components/DataTable/DataTable";
import Sorticon from "../../../../assets/icons/sort.png";
import { useGetClinicalLogQuery } from "../../../../redux/apis/allPatient_api";
import "./Log.scss";

// Coach > Log > Clinical Log (Figma "Log_Clinical Log"): RTM Time Spent pie,
// Room to Annotate review cards and the Medicine Management table.

const RTM_PARTS = [
  ["review_management", "Review Management", "#B15151"],
  ["chat_reviews", "Chat Reviews", "#ABA03B"],
  ["patient_analytic_review", "Patient Analytic Review", "#293C7F"],
  ["adherence", "Adherence", "#3D7E63"],
];

// White % label inside each slice.
const RADIAN = Math.PI / 180;
const sliceLabel = ({ cx, cy, midAngle, outerRadius, percent }) => {
  if (percent < 0.04) return null;
  const r = outerRadius * 0.6;
  return (
    <text
      x={cx + r * Math.cos(-midAngle * RADIAN)}
      y={cy + r * Math.sin(-midAngle * RADIAN)}
      fill="#fff"
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={14}
      fontWeight={600}
    >
      {`${Math.round(percent * 100)}%`}
    </text>
  );
};

// "Jane Marie" -> "JM"; "Kate Smart" -> "K.Smart".
const initials = (name = "") => name.split(/\s+/).filter(Boolean).map((w) => w[0].toUpperCase()).join("");
const shortName = (name = "") => {
  const parts = name.split(/\s+/).filter(Boolean);
  return parts.length > 1 ? `${parts[0][0].toUpperCase()}.${parts[parts.length - 1]}` : parts[0] || "";
};
const clock = (iso) => {
  const d = iso ? new Date(iso) : null;
  return d && !Number.isNaN(d.getTime()) ? `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")}` : "--";
};

const TABLE_STYLES = {
  headRow: { style: { backgroundColor: "#007E9E", minHeight: "48px", borderBottom: "none" } },
  headCells: {
    style: {
      color: "#fff",
      fontFamily: "Montserrat, sans-serif",
      fontSize: "14px",
      fontWeight: 500,
      paddingLeft: "16px",
      paddingRight: "12px",
      borderRight: "0.5px solid #fff",
    },
  },
  rows: {
    style: {
      minHeight: "41px",
      color: "#626262",
      fontFamily: "Montserrat, sans-serif",
      fontSize: "14px",
      fontWeight: 500,
      "&:not(:last-of-type)": { borderBottom: "1px solid #e4e4e4" },
    },
  },
  cells: { style: { paddingLeft: "16px", paddingRight: "12px" } },
};

const ClinicalLogs = ({ patientId, patientDetailLoading }) => {
  const medicalInfo = useSelector((state) => state?.allPatients?.patient?.patientData?.medicalInfo);
  const { data: logRes, isFetching: logLoading, isError: logError } = useGetClinicalLogQuery(patientId, { skip: !patientId });
  const log = logRes?.data ?? logRes;

  // RTM Time Spent: seconds per category -> pie slices (only non-zero ones are drawn).
  const rtm = RTM_PARTS.map(([key, name, fill]) => ({ name, fill, value: Number(log?.rtm_time?.[key]) || 0 }));
  const hasRtm = rtm.some((p) => p.value > 0);
  const annotations = Array.isArray(log?.annotations) ? log.annotations : [];

  // Medicine Management: each medicine row + how the meds make the patient feel.
  const medicineDetails =
    medicalInfo?.flatMap((entry) => entry?.diseases?.flatMap((d) => d?.medicine_details || []) || []) || [];
  const medicineFeel = medicalInfo?.flatMap((entry) => entry?.diseases?.flatMap((d) => d?.med_feel || []) || []) || [];
  const combinedFeel = Object.assign({}, ...medicineFeel.filter((f) => f != null));
  const medicines = medicineDetails.map((detail) => ({ ...detail, ...combinedFeel }));

  const columns = [
    {
      name: "Medicine Name",
      selector: (row) => (row?.dosage?.trim() ? `${row?.medicine_name} -${row.dosage}` : row?.medicine_name || "--"),
      cell: (row) => {
        const name = row?.dosage?.trim() ? `${row?.medicine_name} -${row.dosage}` : row?.medicine_name || "--";
        return <span title={name} className="lg-ellipsis">{name}</span>;
      },
      sortable: true,
    },
    { name: "Medicine Type", selector: (row) => row?.medicine_type || "--", sortable: true },
    { name: "Duration", selector: (row) => row?.duration_medicine_routine || "--", sortable: true },
    { name: "Medicine Goals", selector: (row) => row?.medication_goal || "--", sortable: true },
    { name: "Meds Make Me Feel?", selector: (row) => row?.feel_range || "--", sortable: true },
  ];

  return (
    <div className="lg">
      {/* RTM Time Spent */}
      <div className="lg-card">
        <p className="lg-title">RTM Time Spent</p>
        <div className="lg-rtm">
          <PieChart width={224} height={224}>
            <Pie
              data={hasRtm ? rtm.filter((p) => p.value > 0) : [{ name: "No Data", value: 1, fill: "#D3D3D3" }]}
              dataKey="value"
              cx="50%"
              cy="50%"
              outerRadius={111}
              labelLine={false}
              label={hasRtm ? sliceLabel : false}
              stroke="none"
              isAnimationActive={false}
            >
              {(hasRtm ? rtm.filter((p) => p.value > 0) : [{ fill: "#D3D3D3" }]).map((p, i) => (
                <Cell key={i} fill={p.fill} />
              ))}
            </Pie>
          </PieChart>
          <div className="lg-legend">
            {RTM_PARTS.map(([key, name, color]) => (
              <div key={key} className="lg-legend-item">
                <span style={{ background: color }} />
                {name}
              </div>
            ))}
          </div>
        </div>
        {!logLoading && !hasRtm && (
          <p className="lg-empty">{logError ? "Couldn't load RTM time." : "No RTM time logged yet."}</p>
        )}
      </div>

      {/* Room to Annotate */}
      <div className="lg-card">
        <p className="lg-title">Room to Annotate</p>
        {annotations.length ? (
          <div className="lg-notes">
            {annotations.map((a, i) => (
              <div key={a?._id || i} className="lg-note">
                <p>{`Coach ${initials(a?.coach_name)} reviewed ${shortName(a?.patient_name)}${a?.activity ? ` (${a.activity})` : ""}`}</p>
                <p>{`Time: ${clock(a?.start)} - ${clock(a?.end)}`}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="lg-empty">{logLoading ? "Loading…" : logError ? "Couldn't load reviews." : "No reviews yet."}</p>
        )}
      </div>

      {/* Medicine Management */}
      <p className="lg-heading">Medicine Management</p>
      <div className="lg-table">
        <DataTable
          columns={columns}
          data={medicines}
          customStyles={TABLE_STYLES}
          progressPending={patientDetailLoading}
          responsive
          sortIcon={<img loading="lazy" src={Sorticon} alt="" />}
        />
      </div>
    </div>
  );
};

export default ClinicalLogs;
