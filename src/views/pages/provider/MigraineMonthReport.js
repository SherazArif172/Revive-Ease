import React, { useEffect, useState } from "react";
import { CCloseButton, CModal, CModalBody } from "@coreui/react";
import { useGetMigraineMonthReportQuery } from "../../../redux/apis/allPatient_api";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// The last 2 full months before this one, oldest first (in December: Oct, Nov).
export const lastTwoMonths = (now = new Date()) =>
  [2, 1].map((back) => {
    const d = new Date(now.getFullYear(), now.getMonth() - back, 1);
    return {
      month: d.getMonth() + 1, // 1-12, as the API expects
      year: d.getFullYear(),
      short: d.toLocaleString("en-US", { month: "short" }),
      long: d.toLocaleString("en-US", { month: "long" }),
    };
  });

// Day-of-month numbers from the API's calendar dates ("2026-10-02", New York days) in month/year.
// Read the Y-M-D digits as-is: new Date("2026-10-02") is UTC midnight, which is Oct 1 in the US.
const daysOf = (list, month, year) =>
  new Set(
    (list?.dates || [])
      .map((d) => /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d)))
      .filter((m) => m && Number(m[1]) === year && Number(m[2]) === month)
      .map((m) => Number(m[3]))
  );

// Count from the API, else the number of dates; null = not sent -> "--".
const countOf = (list, days) => {
  if (!list) return null;
  const n = Number(list.count);
  return Number.isFinite(n) ? n : days.size;
};

// "Migraine report" popup (Figma): month tabs, Migraine / Limited / Med day totals and a calendar.
const MigraineMonthReport = ({ visible, onClose, patientId, months, initialIndex = 0 }) => {
  const [index, setIndex] = useState(initialIndex);
  useEffect(() => {
    if (visible) setIndex(initialIndex);
  }, [visible, initialIndex]);

  const sel = months[index] || months[0];
  const { data: res, isFetching, isError } = useGetMigraineMonthReportQuery(
    { patientId, month: sel?.month, year: sel?.year },
    { skip: !visible || !patientId || !sel }
  );
  const data = res?.data ?? res;

  const migraine = daysOf(data?.migraine_days, sel?.month, sel?.year);
  const limited = daysOf(data?.limited_days, sel?.month, sel?.year);
  const med = daysOf(data?.med_days, sel?.month, sel?.year);

  const stats = [
    { key: "migraine", label: "Migraine days", value: countOf(data?.migraine_days, migraine) },
    { key: "limited", label: "Limited days", value: countOf(data?.limited_days, limited) },
    { key: "med", label: "Med days", value: countOf(data?.med_days, med) },
  ];

  // Calendar cells: blanks before the 1st (weeks start on Monday), then each day.
  const cells = [];
  if (sel) {
    const firstWeekday = (new Date(sel.year, sel.month - 1, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(sel.year, sel.month, 0).getDate();
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  }

  return (
    <CModal alignment="center" size="lg" visible={visible} onClose={onClose} className="mr-modal">
      <CModalBody className="p-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="fw-semibold mb-0 text-black">Migraine report</h5>
          <CCloseButton className="text-reset modal-close-cross" onClick={onClose} />
        </div>

        <div className="mr-tabs mb-3" role="tablist">
          {months.map((m, i) => (
            <button
              key={`${m.year}-${m.month}`}
              type="button"
              role="tab"
              aria-selected={i === index}
              className={i === index ? "active" : ""}
              onClick={() => setIndex(i)}
            >
              {m.long}
            </button>
          ))}
        </div>

        <div className="mr-box">
          <div className="mr-stats">
            {stats.map((s) => (
              <div key={s.key} className={`mr-stat mr-stat--${s.key}`}>
                <strong>{isFetching ? "…" : s.value ?? "--"}</strong>
                <span>{s.label}</span>
              </div>
            ))}
          </div>

          {isError && !isFetching && (
            <div className="text-danger text-center mt-3" style={{ fontSize: 13 }}>
              Couldn't load this month's report.
            </div>
          )}

          <div className="mr-cal">
            {WEEKDAYS.map((w) => (
              <div key={w} className="mr-cal-head">{w}</div>
            ))}
            {cells.map((d, i) => {
              if (!d) return <div key={`b${i}`} />;
              const cls = [
                limited.has(d) ? "limited" : migraine.has(d) ? "migraine" : "",
                med.has(d) ? "med" : "",
              ].join(" ");
              return (
                <div key={d}>
                  <span className={`mr-day ${cls}`}>{d}</span>
                </div>
              );
            })}
          </div>

          <div className="mr-legend">
            <span><i style={{ background: "#D5EDE6" }} />Migraine</span>
            <span><i style={{ background: "#F88200" }} />Limited activity</span>
            <span><i style={{ border: "2px solid #6E56CF" }} />Took meds</span>
          </div>
        </div>
      </CModalBody>
    </CModal>
  );
};

export default MigraineMonthReport;
