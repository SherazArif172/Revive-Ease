import React, { useState } from "react";
import { useSelector } from "react-redux";
import BillingReports from "./BillingReports";
import MDReports from "./MDReports";
import CoachReports from "./CoachReports";
import "./ExportManage.scss";

// Coach > Export Management: MD Reports / Billing Reports / Coach Report (Figma tabs).
const ExportManage = () => {
  const userType = useSelector((state) => state?.user?.userType);
  const hideBillingReports = userType === "sub admin";
  const tabs = ["MD Reports", ...(hideBillingReports ? [] : ["Billing Reports"]), "Coach Report"];
  const [currentTab, setCurrentTab] = useState("MD Reports");

  return (
    <div className="default-container mt-3 bg-white em-wrap">
      <div className="em-tabs" role="tablist">
        {tabs.map((t) => (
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
      {currentTab === "MD Reports" && <MDReports />}
      {currentTab === "Billing Reports" && !hideBillingReports && <BillingReports />}
      {currentTab === "Coach Report" && <CoachReports />}
    </div>
  );
};

export default ExportManage;
