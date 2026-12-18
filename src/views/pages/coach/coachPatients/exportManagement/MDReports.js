import React, { useState } from "react";
import { useSelector } from "react-redux";
import { CSpinner } from "@coreui/react/dist/esm";
import { useGetCptReportsQuery } from "../../../../../redux/apis/billing_api";
import { formatDate } from "../../../../../utils/dateUtils";
import DownloadCSV from "./DownloadCSV";
import "./ExportManage.scss";

// Coach > Export Management > MD Reports (Figma "Export Management_MD Report"):
// RTM documentation per billed CPT code, each with a checkbox, a Quick Summary for the
// physician, and Cancel / Download as CSV.

const APP_NAME = "Revive, a chronic pain management platform (mobile app)";
const fullName = (p) => [p?.first_name, p?.middle_name, p?.last_name].filter(Boolean).join(" ");
const date = (v) => (v ? formatDate(v, "MM/dd/yyyy") : null);
const minutes = (sec) => (sec || sec === 0 ? `${Math.floor(Number(sec) / 60)} minutes` : null);
// API times are "HH:MM:SS" strings: "00:40:00" -> "40 minutes", "01:05:00" -> "65 minutes".
const hmsMinutes = (hms) => {
  const m = /^(\d+):(\d{2}):(\d{2})$/.exec(String(hms ?? "").trim());
  if (!m) return hms ?? null;
  const total = Number(m[1]) * 60 + Number(m[2]);
  return `${total} ${total === 1 ? "minute" : "minutes"}`;
};
// Value or "--" when the API didn't send it.
const show = (v) => (v === null || v === undefined || v === "" ? "--" : v);

// "Label: value" row (label bold). No value = heading-style label only.
const Field = ({ label, value, children }) => (
  <p className="em-field">
    <b>{label}</b>
    {value !== undefined && <> {show(value)}</>}
    {children}
  </p>
);
const Lines = ({ items }) => items.map((t, i) => <p key={i} className="em-field">{t}</p>);

const MDReports = () => {
  const patientId = useSelector((state) => state?.allPatients?.patient?.patientData?._id);
  const { data, isLoading } = useGetCptReportsQuery({ patient_id: patientId });
  const [selectedCPTs, setSelectedCPTs] = useState([]);

  if (isLoading) {
    return (
      <div className="flex-items-center my-5">
        <CSpinner color="success" />
      </div>
    );
  }

  const records = data?.data || [];
  const r = records[records.length - 1] || {}; // latest billing record
  const existCPTS = r?.cptCodes || [];
  const patient = r?.patient || {};
  const provider = patient?.providerName || {};
  const month = r?.billing_month ? formatDate(`${r.billing_month}-01`, "MMMM") : null;
  const setupDate = date(r?.setupDate || patient?.created_at || patient?.createdAt);
  const endDate = date(r?.service_end_date);
  const responses = patient?.customize_keys?.length ? patient.customize_keys : ["No responses collected"];
  const calls = (r?.callDetails || []).flatMap((s) =>
    s?.call_logs?.length
      ? s.call_logs.map((l) => ({ id: l?._id, date: l?.called_on, sec: l?.duration, summary: l?.chart_notes }))
      : [{ id: s?.session_id, date: s?.session_date, sec: s?.call_time, summary: "No specific call remark available" }]
  );
  const cpt = (code) => r?.cptReport?.find((c) => c.code === code);

  if (!existCPTS.length) return <span className="flex-items-center mt-4">No Billed Session</span>;

  const toggle = (code) =>
    setSelectedCPTs((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]));
  const allSelected = selectedCPTs.length === existCPTS.length;

  const callList = calls.map((c, i) => (
    <React.Fragment key={c.id || i}>
      <Field label="Date:" value={date(c.date)} />
      <Field label="Duration:" value={minutes(c.sec)} />
      <Field label="Summary:" value={c.summary} />
    </React.Fragment>
  ));

  // Communication / monitoring summary shared by 98980, 98979 and the quick summary.
  const activityFields = (
    <>
      <Field label="Monitoring Time:" value={hmsMinutes(r?.totalmonitoringtime)} />
      <Field label="Email Communications:" value={r?.emailCount != null ? `${r.emailCount} emails` : null} />
      <Field label="Internal Messaging:" value={patient?.messageCount != null ? `${patient.messageCount} messages` : null} />
      <Field label="Education Guidance Provided:" value="Exercise routines and pain management techniques" />
      <Field label="Outcome Forms Reviewed:" value={r?.outcomeFormsReviewed} />
      <Field label="Synchronous Conversations:" value={r?.totalSyncCalls} />
      {callList}
    </>
  );

  const sections = [
    {
      code: "98975",
      title: "Initial Set-Up and Patient Education (CPT Code: 98975)",
      body: (
        <>
          <Field label="Patient:" value={fullName(patient)} />
          <Field label="Assigned Provider:" value={fullName(provider)} />
          <Field label="Set-Up Date:" value={setupDate} />
          <Field label="Patient Activation Date:" value={setupDate} />
          <Field label="Application Used:" value={APP_NAME} />
          <Field label="Education and Training Provided:" />
          <Field label="Patient Information:" />
          <Field label="Name:" value={fullName(patient)} />
          <Field label="Email:" value={patient?.email || patient?.Email} />
          <Field label="Instructions Provided:" />
          <Lines
            items={[
              "Specific instructions for login to the account via instant message and email.",
              "Detailed setup instructions included written education, verbal education, and automated messaging.",
              "Guidance on initial data input into the software.",
            ]}
          />
          <Field label="Device Set-Up:" />
          <Lines
            items={[
              "Application configuration and synchronization with patient’s health records.",
              "Initial test to ensure accurate data collection and transmission.",
              `Monitoring Period: At least 16 days following the first patient interaction on ${show(setupDate)}.`,
            ]}
          />
        </>
      ),
    },
    {
      code: "98977",
      title: "Cost of Musculoskeletal Monitoring Device (CPT Code: 98977)",
      body: (
        <>
          <Field label="Date of Service:" value={`${show(setupDate)} to ${show(endDate)}`} />
          <Field label="Monitoring Period:" value={r?.taskDaysUsedFor98977 != null ? `${r.taskDaysUsedFor98977} days` : null} />
          <Field label="Activity Summary:" />
          <Field label="Total Logins:" value={r?.loginDaysCount != null ? `${r.loginDaysCount} days` : null} />
          <Field label="Responses Collected:" />
          <Lines items={responses} />
          <Field label="Number of Activities Completed:" value={r?.activitiesCompleted} />
          <Field label="Device Provided:" />
          <Field label="Name:" value={APP_NAME} />
        </>
      ),
    },
    {
      code: "98980",
      title: "Monitoring and Interactive Communication (CPT Code: 98980)",
      body: (
        <>
          <Field label="Month of Service:" value={month} />
          <Field label="Total Monitoring Time:" value={hmsMinutes(r?.totaloveralltime)} />
          <Field label="Activity Summary:" />
          {activityFields}
        </>
      ),
    },
    {
      code: "98981",
      title: "Extra 20-Minutes Monitoring (CPT Code: 98981)",
      body: (
        <>
          <Field label="Month of Service:" value={month} />
          <Field label="Total Extra Time:" value={cpt("98981")?.criteria} />
          <Field label="Units Billed:" value={cpt("98981")?.units ?? 0} />
        </>
      ),
    },
    {
      code: "98979",
      title: "Monitoring 10-19 Min (CPT Code: 98979)",
      body: (
        <>
          <Field label="Month of Service:" value={month} />
          <Field label="Total Monitoring Time:" value={hmsMinutes(r?.totaloveralltime)} />
          <Field label="Activity Summary:" />
          {activityFields}
        </>
      ),
    },
    {
      code: "98985",
      title: "Data Transmission (2-15 days) (CPT Code: 98985)",
      body: (
        <>
          <Field label="Month of Service:" value={month} />
          <Field
            label="Task Days in Last 30 Days:"
            value={/:\s*(\d+)/.exec(cpt("98985")?.criteria || "")?.[1]}
          />
          <Field
            label="Monitoring Period:"
            value={cpt("98985")?.description || "2-15 days of data transmission out of 30 days"}
          />
          <Field label="Total Logins:" value={r?.loginDaysCount != null ? `${r.loginDaysCount} days` : null} />
          <Field label="Responses Collected:" />
          <Lines items={responses} />
          <Field label="Number of Activities Completed:" value={r?.activitiesCompleted} />
          <Field label="Device Provided:" />
          <Field label="Name:" value={APP_NAME} />
        </>
      ),
    },
  ].filter((s) => existCPTS.includes(s.code));

  return (
    <div className="em">
      <p className="em-title">Remote Therapeutic Monitoring (RTM) Documentation</p>
      <p className="em-sub">Select one or more Report to update.</p>

      <label className="em-check em-select-all">
        <input
          type="checkbox"
          checked={allSelected}
          onChange={() => setSelectedCPTs(allSelected ? [] : [...existCPTS])}
        />
        Select All
      </label>

      {sections.map((s) => (
        <div key={s.code} className="em-section">
          <label className="em-check">
            <input type="checkbox" checked={selectedCPTs.includes(s.code)} onChange={() => toggle(s.code)} />
            {s.title}
          </label>
          <div className="em-body">{s.body}</div>
        </div>
      ))}

      {/* Quick summary for the physician (always shown, no checkbox). */}
      <div className="em-section">
        <p className="em-summary-title">Quick Summary Report for Physician Patient Interaction Summary</p>
        <div className="em-body">
          <Field label="Patient:" value={fullName(patient)} />
          <Field label="Date Range:" value={`${show(setupDate)} to ${show(endDate)}`} />
          <Field label="Total System Interactions:" value={r?.loginDaysCount != null ? `${r.loginDaysCount} days` : null} />
          <Field label="Data Collected:" />
          <Lines items={responses} />
          <Field label="Total Activities Completed:" value={r?.activitiesCompleted} />
          <Field label="Total Additional Support Time:" value={minutes(r?.total_additional_time)} />
          <Field label="Detailed Actions Taken" />
          {activityFields}
        </div>
      </div>

      <div className="em-actions">
        <button type="button" className="em-btn outline" onClick={() => setSelectedCPTs([])}>
          Cancel
        </button>
        <DownloadCSV selectedCPTs={selectedCPTs} firstRecord={r} patient={patient} />
      </div>
    </div>
  );
};

export default MDReports;
