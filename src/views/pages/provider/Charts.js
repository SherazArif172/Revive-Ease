import React, { useState } from "react";
import { createPortal } from "react-dom";
import { Doughnut } from "react-chartjs-2";
import { Chart, ArcElement } from "chart.js";
import Statsup from "../../../assets/icons/statsUp.png";
import Statsdown from "../../../assets/icons/statsDown.png";

Chart.register(ArcElement);

// Tooltip text shown on the orange info icon (from Figma).
const SCORE_INFO = {
  "Pain Function Score": "Score from 1 to 10, where 0 (no-pain) to 10 (really bad pain)",
  Pain: "Score from 1 to 10, where 0 (no-pain) to 10 (really bad pain)",
  Sleep: "Score from 1 to 10, where 0 (excellent) to 10 (really bad)",
  Mood: "Score from 1 to 10, where 1 (worst) and 10 (best).",
  "Work/Activity": "Score from 1 to 10, where 1 (excellent) to 10 (worst).",
  "Work/Life": "Score from 1 to 10, where 1 (excellent) to 10 (worst).",
  Medication: "Score from 1 to 10, where 1 is worst and 10 is best.",
  "Migraine Score": "Score from 1 to 10, where 0 (no migraine) to 10 (really bad migraine)",
  "Migraine days this month": "Number of days with a migraine this month.",
};

// Info icon with a tooltip rendered in a portal (fixed position), so card
// overflow never clips it.
const InfoIcon = ({ text }) => {
  const [pos, setPos] = useState(null);
  if (!text) return null;
  const show = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    setPos({ left: r.left + r.width / 2, top: r.top });
  };
  return (
    <span
      style={{ display: "inline-flex", marginLeft: 6, cursor: "pointer", flexShrink: 0 }}
      onMouseEnter={show}
      onMouseLeave={() => setPos(null)}
      onFocus={show}
      onBlur={() => setPos(null)}
      tabIndex={0}
      aria-label={text}
    >
      <span
        style={{
          width: 16, height: 16, borderRadius: "50%", background: "#F88200", color: "#fff",
          fontSize: 11, fontWeight: 700, fontStyle: "italic", fontFamily: "serif",
          display: "inline-flex", alignItems: "center", justifyContent: "center",
        }}
      >
        i
      </span>
      {pos &&
        createPortal(
          <span
            role="tooltip"
            style={{
              position: "fixed", left: pos.left, top: pos.top - 8, transform: "translate(-50%, -100%)",
              background: "#D9D9D9", color: "#000", fontSize: 11, fontWeight: 400, lineHeight: "14px",
              padding: "6px 8px", borderRadius: 4, width: 180, textAlign: "left", zIndex: 2000,
              boxShadow: "0 2px 6px rgba(0,0,0,0.15)", whiteSpace: "normal", pointerEvents: "none",
            }}
          >
            {text}
          </span>,
          document.body
        )}
    </span>
  );
};

// info: tooltip text overriding SCORE_INFO (e.g. per period); extra: controls under the title;
// footer: small buttons pinned to the card's bottom-right.
const Charts = ({ title, value, increaseBy, large, max, info, extra, footer }) => {
  // value null/undefined = the backend sent no score -> show "--", not a made-up 0.
  const hasValue = value !== null && value !== undefined && value !== "" && !Number.isNaN(Number(value));
  // Round long floats from the API (e.g. 50.300000000000004 -> 50.3)
  const scoreValue = hasValue ? Math.round(Number(value) * 10) / 10 : 0;
  const isLarge = large ?? title === "Pain Function Score";
  // Scores are 0–10, but total_pain_score can come back on a 0–100 scale (e.g. 50.3).
  const maxValue = max ?? (scoreValue > 10 ? 100 : 10);
  const filled = Math.min(Math.max(scoreValue, 0), maxValue);

  const data = {
    datasets: [
      {
        data: hasValue ? [filled, maxValue - filled] : [0, 1],
        backgroundColor: increaseBy < 0 ? ["#EB854A", "#D9D9D9"] : ["#3E8816", "#D9D9D9"],
        borderRadius: (context) => (context.dataIndex === 0 ? 5 : 0),
        borderWidth: 0,
      },
    ],
  };

  // Half-doughnut box: width ~ 2x height so the arc fills it without overflowing the card.
  // Fixed height + capped width: Chart.js fits the half arc (radius = min(w/2, h)).
  const chartStyle = isLarge
    ? { width: "100%", maxWidth: 300, height: 156 }
    : { width: "100%", maxWidth: 144, height: 76 };
  const showChange = hasValue && increaseBy !== null && increaseBy !== undefined && !Number.isNaN(Number(increaseBy));

  return (
    <>
      <div className="d-flex justify-content-between align-items-start mx-3" style={{ gap: 8, minWidth: 0 }}>
        <div className="bold d-flex align-items-center" style={{ minWidth: 0 }}>
          <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }} title={title}>
            {title}
          </span>
          <InfoIcon text={info || SCORE_INFO[title]} />
        </div>
        <div className="stats d-flex align-items-center" style={{ whiteSpace: "nowrap" }}>
          {showChange && increaseBy > 0 && (
            <img loading="lazy" src={Statsup} height={14} width={21} alt="stats icon" />
          )}
          {showChange && increaseBy < 0 && (
            <img loading="lazy" src={Statsdown} height={14} width={21} alt="stats icon" />
          )}
          {showChange && <span className="stats-value ms-2">{`${Math.abs(increaseBy)}%`}</span>}
        </div>
      </div>
      {extra}
      <div style={{ position: "relative", ...chartStyle, margin: "auto auto 0" }}>
        <Doughnut
          data={data}
          options={{
            plugins: { legend: { display: false }, tooltip: { enabled: false } },
            rotation: -90,
            circumference: 180,
            cutout: "62%",
            maintainAspectRatio: false,
            responsive: true,
            layout: { padding: 0 },
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: "50%",
            transform: "translateX(-50%)",
            textAlign: "center",
            fontSize: isLarge ? 22 : 18,
            fontWeight: 600,
            color: "#1F2A37",
          }}
        >
          {hasValue ? scoreValue : "--"}
        </div>
      </div>
      {footer}
    </>
  );
};

export default Charts;
