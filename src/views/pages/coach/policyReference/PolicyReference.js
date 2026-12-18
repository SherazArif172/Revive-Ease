import React, { useState } from "react";
import RTM from "./RTM";
import PatientUseful from "./PatientUseful";
import "./PolicyReference.scss";

// Figma: white card with two underline tabs (RTM / Patient Useful Resources).
const TABS = ["RTM", "Patient Useful Resources"];

const PolicyReference = () => {
  const [currentTab, setCurrentTab] = useState("RTM");

  return (
    <div className="pr">
      <div className="pr-tabs" role="tablist">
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
      {currentTab === "RTM" ? <RTM /> : <PatientUseful />}
    </div>
  );
};

export default PolicyReference;
