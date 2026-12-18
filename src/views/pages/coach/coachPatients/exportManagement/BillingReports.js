import React, { useEffect, useState } from "react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import DataTable from "../../../../../Components/DataTable/DataTable";
import Sorticon from "../../../../../assets/icons/sort.png";
import { useDispatch, useSelector } from "react-redux";
import { setBillingSummary } from "../../../../../redux/reducers/billingReducer";
import { useGetBillingSummaryByPatientQuery } from "../../../../../redux/apis/billing_api";
import { generatePDF } from "./DownloadPDF";
import { formatDate } from "../../../../../utils/dateUtils";
import "./ExportManage.scss";

// Figma "Export Management_Billing report": From / Till dates, "Billed Last month" per CPT code,
// and Invoice No. / Status / Billing Date / Time / CPT Code / Download.
const CARD_CODES = ["98975", "98977", "98980", "98981"];
const isBilled = (r) => r?.status === "Billed" || r?.status === "Payment Received";
const billingDateOf = (r) => r?.billed_at ?? r?.updatedAt ?? null;
// "23:00:00" -> "23hr", "23:15:00" -> "23hr 15m", "00:40:00" -> "40m".
const hoursLabel = (hms) => {
  const m = /^(\d+):(\d{2}):(\d{2})$/.exec(String(hms || "").trim());
  if (!m) return hms || "--";
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (!h) return `${min}m`;
  return min ? `${h}hr ${min}m` : `${h}hr`;
};
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

const TABLE_STYLES = {
  headRow: { style: { backgroundColor: "#007E9E", minHeight: "42px", borderBottom: "none" } },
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
      minHeight: "54px",
      color: "#626262",
      fontFamily: "Montserrat, sans-serif",
      fontSize: "14px",
      fontWeight: 500,
      "&:not(:last-of-type)": { borderBottom: "1px solid #e4e4e4" },
    },
  },
  cells: { style: { paddingLeft: "16px", paddingRight: "12px" } },
};

const BillingReports = () => {
  const patientId = useSelector((state) => state.allPatients.patient.patientData._id);
  const patientData = useSelector((state) => state?.allPatients?.patient?.patientData);

  const billingSummary = useSelector((state) => state.allBilling.billingSummary);

  const [fromDate, setFromDate] = useState(null);
  const [tillDate, setTillDate] = useState(null);
  const dispatch = useDispatch();

  const { data, isLoading: billingSummaryLoading } = useGetBillingSummaryByPatientQuery({
    patient_id: patientId,
  }, { refetchOnMountOrArgChange: true });

  useEffect(() => {
    if (data?.data) {
      const transformedData = data.data.map(item => ({
        ...item,
        totalTimeSpentSeconds: item.totaloveralltime ? item.totaloveralltime : item.totalTimeSpentSeconds,
        patient: {
          ...item.patient,
          // Ensure all patient fields are properly mapped
          Email: item.patient?.email || item.patient?.Email,
          coach_email_count: item.patient?.coach_email_count || [],
          messageCount: item.patient?.messageCount || 0,
          customize_keys: item.patient?.customize_keys || []
        }
      }));
      dispatch(setBillingSummary(transformedData));
    }
  }, [data, dispatch]);

  const rows = Array.isArray(billingSummary) ? billingSummary : [];

  // "Billed Last month": billed records from last calendar month, counted per CPT code.
  const now = new Date();
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const cptCount = {};
  rows.forEach((r) => {
    const d = billingDateOf(r) ? new Date(billingDateOf(r)) : null;
    if (!isBilled(r) || !d || d.getMonth() !== lastMonth.getMonth() || d.getFullYear() !== lastMonth.getFullYear()) return;
    [...new Set(r?.cptCodes || [])].forEach((c) => (cptCount[c] = (cptCount[c] || 0) + 1));
  });
  const cardCodes = [...CARD_CODES, ...Object.keys(cptCount).filter((c) => !CARD_CODES.includes(c))];

  // From / Till filter on the billing date (both optional, inclusive).
  const shown = rows.filter((r) => {
    if (!fromDate && !tillDate) return true;
    const raw = billingDateOf(r);
    if (!raw) return false;
    const d = startOfDay(new Date(raw));
    return (!fromDate || d >= startOfDay(fromDate)) && (!tillDate || d <= startOfDay(tillDate));
  });

  const download = (row) => {
    const normalizedPatient = {
      ...patientData,
      providerName: patientData?.providerName || patientData?.provider,
      Email: patientData?.email || patientData?.Email || "[Patient Email]",
      coach_email_count: row.patient?.coach_email_count || [],
      messageCount: row.patient?.messageCount || 0,
      customize_keys: row.patient?.customize_keys || [],
      created_at: row.patient?.created_at || patientData?.createdAt,
      approved_at: row.patient?.approved_at || patientData?.approved_at,
    };
    generatePDF({
      selectedCPTs: row.cptCodes || [],
      patient: normalizedPatient,
      firstRecord: {
        ...row,
        totaloveralltime: row.totalTimeSpentSeconds,
        total_monitoring_time: row.totalmonitoringtime || "N/A",
        totalSyncCalls: row.totalSyncCalls || 0,
        video_duration_minutes: row.video_duration_minutes || 0,
        loginDaysCount: row.loginDaysCount || 0,
        taskDaysUsedFor98977: row.taskDaysUsedFor98977 || "N/A",
      },
    });
  };

  const columns = [
    { name: "Invoice No.", selector: (row) => row?.invoiceNumber || "--", sortable: true },
    {
      name: "Status",
      selector: (row) => (isBilled(row) ? "Billed" : "Not Billed"),
      cell: (row) => (
        <span style={{ color: isBilled(row) ? "#149819" : "#B91616", fontWeight: 600 }}>
          {isBilled(row) ? "Billed" : "Not Billed"}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Billing Date",
      selector: (row) => billingDateOf(row) || "",
      format: (row) => (billingDateOf(row) ? formatDate(billingDateOf(row), "MM/dd/yyyy") : "--"),
      sortable: true,
    },
    { name: "Time", selector: (row) => row?.totaloveralltime || "", format: (row) => hoursLabel(row?.totaloveralltime), sortable: true },
    {
      name: "CPT Code",
      selector: (row) => (row?.cptCodes?.length ? [...new Set(row.cptCodes)].join(", ") : "--"),
      sortable: true,
    },
    {
      name: "Action",
      cell: (row) => (
        <button
          type="button"
          className="em-link"
          disabled={!row?.cptCodes?.length}
          onClick={() => download(row)}
        >
          Download
        </button>
      ),
    },
  ];

  const datePicker = (label, value, onChange, extra) => (
    <DatePicker
      selected={value}
      onChange={onChange}
      dateFormat="MM/dd/yyyy"
      maxDate={new Date()}
      isClearable
      customInput={
        <div className="em-date">
          <span>{value ? formatDate(value, "MM/dd/yyyy") : label}</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="#04470C" aria-hidden="true">
            <path d="M7 2h2v2h6V2h2v2h3a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3V2Zm12 8H5v9h14v-9Z" />
          </svg>
        </div>
      }
      {...extra}
    />
  );

  return (
    <div className="em">
      <p className="em-label">Date Range</p>
      <div className="em-dates">
        {datePicker("From", fromDate, setFromDate, { selectsStart: true, startDate: fromDate, endDate: tillDate })}
        {datePicker("Till", tillDate, setTillDate, { selectsEnd: true, startDate: fromDate, endDate: tillDate, minDate: fromDate })}
      </div>

      <div className="em-cards">
        {cardCodes.map((code) => (
          <div key={code} className="em-card">
            <p>Billed Last month</p>
            <div>
              <strong>{cptCount[code] || 0}</strong>
              <span>CPT Code: {code}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="em-table">
        <DataTable
          columns={columns}
          progressPending={billingSummaryLoading}
          data={shown}
          customStyles={TABLE_STYLES}
          responsive
          sortIcon={<img loading="lazy" src={Sorticon} alt="" />}
        />
      </div>
    </div>
  );
};

export default BillingReports;
