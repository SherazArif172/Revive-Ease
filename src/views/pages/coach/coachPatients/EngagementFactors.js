import React from "react";
import DataTable from "../../../../Components/DataTable/DataTable";
import { CoachMigrainePatternColumns, EngagemenetFactorsColumns } from "../../../../Components/DataTable/commonColumn";
import customStyles from "../../../../Components/DataTable/CustomStyle";
import Sorticon from "../../../../assets/icons/sort.png";

// variant="coach" = "Migraine Patterns" tab of the Coach > Patient Engagement Figma.
const EngagemenetFactors = ({ patientData, variant }) => {
  const isCoach = variant === "coach";
  const columns = isCoach ? CoachMigrainePatternColumns() : EngagemenetFactorsColumns();
  // painFactors rows: created_at, factor, type, influence_by, note.
  const rows = patientData?.painFactors;

  return (
    <div className={isCoach ? "" : "mt-3"}>
      <DataTable
        columns={columns}
        data={rows}
        customStyles={customStyles}
        sortIcon={<img loading="lazy" src={Sorticon} alt="" />}
      />
    </div>
  );
};

export default EngagemenetFactors;
