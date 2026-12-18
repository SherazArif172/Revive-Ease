import React, { useState } from "react";
import ClinicalLog from "./ClinicalLogs";
import AlertLog from "./AlertLog";
import "./Log.scss";

// Coach > Log: "Clinical Log" / "Alert Log" tabs (Figma "Log_Clinical Log" / "Log_Alert").
const TABS = ["Clinical Log", "Alert Log"];

const Log = ({ patientId, patientData, patientDetailLoading }) => {
  const [currentTab, setCurrentTab] = useState("Clinical Log");

  return (
    <div className="default-container mt-3 bg-white lg-wrap">
      <div className="lg-tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={currentTab === t}
            className={currentTab === t ? "active" : ""}
            onClick={() => setCurrentTab(t)}
          >
            {t}
          </button>
        ))}
      </div>
      {currentTab === "Clinical Log" ? (
        <ClinicalLog patientId={patientId} patientData={patientData} patientDetailLoading={patientDetailLoading} />
      ) : (
        <AlertLog patientData={patientData} />
      )}
    </div>
  );
};

export default Log;
