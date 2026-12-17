import React from "react";
import DataTable from "../../../../Components/DataTable/DataTable";
import { CoachEngagementMedicineColumns, EngagemenetMedicineColumns } from "../../../../Components/DataTable/commonColumn";
import customStyles from "../../../../Components/DataTable/CustomStyle";
import Sorticon from "../../../../assets/icons/sort.png";

// variant="coach" = Coach > Patient Engagement Figma column set.
const EngagementMedicineReport = ({ patientData, variant }) => {
  const columns = variant === "coach" ? CoachEngagementMedicineColumns() : EngagemenetMedicineColumns();

  return (
    <div className={variant === "coach" ? "" : "mt-3"}>
      <DataTable
        columns={columns}
        data={patientData?.medicine_log_data}
        customStyles={customStyles}
        sortIcon={<img loading="lazy" src={Sorticon} alt="" />}
      />
    </div>
  );
};

export default EngagementMedicineReport;
