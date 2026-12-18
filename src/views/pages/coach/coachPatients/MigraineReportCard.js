import React, { useState } from "react";
import DatePicker from "react-datepicker";
import Vector from "../../../../assets/icons/arrow-down.png";
import chevronLeft from "../../../../assets/icons/chevron-left.png";
import chevronRight from "../../../../assets/icons/chevron-right.png";
import { useGetMigraineMonthReportQuery } from "../../../../redux/apis/allPatient_api";
import { formatDate } from "../../../../utils/dateUtils";

// Coach > Patient Engagement > "Migraine report" (Figma): Weekly / Monthly calendar of
// migraine, limited-activity and medication days, with the three day totals.
// Data: GET /provider/patients/:id/migraine/month-report?month=&year= (weekly = the
// week's month(s), cut down to its 7 days).

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const pad = (n) => String(n).padStart(2, "0");
const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
// Monday of d's week.
const weekStartOf = (d) => {
  const s = startOfDay(d);
  s.setDate(s.getDate() - ((s.getDay() + 6) % 7));
  return s;
};
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

// "YYYY-MM-DD" keys from the API's New York calendar dates (read as-is, no time zone shift).
const keysOf = (...lists) =>
  new Set(
    lists.flatMap((l) =>
      (l?.dates || []).map((d) => /^(\d{4}-\d{2}-\d{2})/.exec(String(d))?.[1]).filter(Boolean)
    )
  );

const MigraineReportCard = ({ patientId, minDate, maxDate }) => {
  const today = startOfDay(new Date());
  const [mode, setMode] = useState("Monthly");
  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [weekStart, setWeekStart] = useState(weekStartOf(today));
  const weekEnd = addDays(weekStart, 6);

  // Months to load: the picked month, or the 1–2 months the week touches.
  const first = mode === "Monthly" ? month : weekStart;
  const second = mode === "Weekly" && weekEnd.getMonth() !== weekStart.getMonth() ? weekEnd : null;
  const q1 = useGetMigraineMonthReportQuery(
    { patientId, month: first.getMonth() + 1, year: first.getFullYear() },
    { skip: !patientId }
  );
  const q2 = useGetMigraineMonthReportQuery(
    { patientId, month: second?.getMonth() + 1, year: second?.getFullYear() },
    { skip: !patientId || !second }
  );
  const d1 = q1.data?.data ?? q1.data;
  const d2 = second ? q2.data?.data ?? q2.data : null;
  const loading = q1.isFetching || (second && q2.isFetching);
  const failed = q1.isError || (second && q2.isError);

  const migraine = keysOf(d1?.migraine_days, d2?.migraine_days);
  const limited = keysOf(d1?.limited_days, d2?.limited_days);
  const med = keysOf(d1?.med_days, d2?.med_days);

  // Days on the calendar (null = blank before the 1st, weeks start on Monday).
  const cells = [];
  if (mode === "Monthly") {
    const lead = (month.getDay() + 6) % 7;
    const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    for (let i = 0; i < lead; i++) cells.push(null);
    for (let d = 1; d <= days; d++) cells.push(new Date(month.getFullYear(), month.getMonth(), d));
  } else {
    for (let i = 0; i < 7; i++) cells.push(addDays(weekStart, i));
  }
  const shownKeys = new Set(cells.filter(Boolean).map(keyOf));

  // Monthly: the API's counts (all dates are in that month). Weekly: count the week's dates.
  const total = (set, list) => {
    if (mode === "Monthly") {
      if (!list) return null;
      const n = Number(list.count);
      return Number.isFinite(n) ? n : set.size;
    }
    if (!d1) return null;
    return [...set].filter((k) => shownKeys.has(k)).length;
  };
  const stats = [
    { key: "migraine", label: "Migraine days", value: total(migraine, d1?.migraine_days) },
    { key: "limited", label: "Limited days", value: total(limited, d1?.limited_days) },
    { key: "med", label: "Med days", value: total(med, d1?.med_days) },
  ];

  const canPrevWeek = !minDate || addDays(weekStart, -1) >= startOfDay(minDate);
  const canNextWeek = addDays(weekStart, 7) <= today;

  return (
    <div className="pe-card pe-migraine">
      <div className="pe-row-between">
        <p className="pe-title">Migraine report</p>
        <div className="pe-segment">
          {["Weekly", "Monthly"].map((m) => (
            <button key={m} type="button" className={mode === m ? "active" : ""} onClick={() => setMode(m)}>
              {m}
            </button>
          ))}
        </div>
      </div>

      <div className="pe-row-between pe-migraine-bar">
        <div className="pe-migraine-legend">
          <span><i className="is-migraine" />Migraine</span>
          <span><i className="is-limited" />Limited activity</span>
          <span><i className="is-med" />Took meds</span>
        </div>
        {mode === "Monthly" ? (
          <DatePicker
            selected={month}
            onChange={(d) => d && setMonth(new Date(d.getFullYear(), d.getMonth(), 1))}
            showMonthYearPicker
            minDate={minDate}
            maxDate={maxDate}
            onKeyDown={(e) => e.preventDefault()}
            popperPlacement="bottom-end"
            customInput={
              <div className="pe-month-picker">
                <input value={formatDate(month, "MMMM")} readOnly />
                <img loading="lazy" src={Vector} alt="Select month" height={8} />
              </div>
            }
          />
        ) : (
          <div className="pe-migraine-week">
            <button type="button" disabled={!canPrevWeek} onClick={() => setWeekStart(addDays(weekStart, -7))}>
              <img src={chevronLeft} alt="Previous week" />
            </button>
            <span>{`${formatDate(weekStart, "MM/dd/yyyy")} - ${formatDate(weekEnd, "MM/dd/yyyy")}`}</span>
            <button type="button" disabled={!canNextWeek} onClick={() => setWeekStart(addDays(weekStart, 7))}>
              <img src={chevronRight} alt="Next week" />
            </button>
          </div>
        )}
      </div>

      <div className="pe-migraine-stats">
        {stats.map((s) => (
          <div key={s.key} className={`pe-migraine-stat is-${s.key}`}>
            <strong>{loading ? "…" : s.value ?? "--"}</strong>
            <span>{s.label}</span>
          </div>
        ))}
      </div>

      {failed && !loading && <p className="pe-migraine-error">Couldn't load the migraine report.</p>}

      <div className="pe-migraine-cal">
        {WEEKDAYS.map((w) => (
          <div key={w} className="pe-migraine-head">{w}</div>
        ))}
        {cells.map((d, i) => {
          if (!d) return <div key={`b${i}`} />;
          const k = keyOf(d);
          const cls = [
            limited.has(k) ? "is-limited" : migraine.has(k) ? "is-migraine" : "",
            med.has(k) ? "is-med" : "",
          ].join(" ");
          return (
            <div key={k}>
              <span className={`pe-migraine-day ${cls}`}>{d.getDate()}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default MigraineReportCard;
