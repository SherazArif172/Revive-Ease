import React from "react";
import DataTable from "../../../../Components/DataTable/DataTable";
import { CoachWeeklyInsightColumns } from "../../../../Components/DataTable/commonColumn";
import customStyles from "../../../../Components/DataTable/CustomStyle";
import Sorticon from "../../../../assets/icons/sort.png";

// "Weekly Insights" tab of the Coach > Patient Engagement Figma.
// rows: [{ week_start, week_end, notes }] built from the progress endpoint's weekly_reports.
const EngagementWeeklyInsights = ({ rows }) => (
  <DataTable
    columns={CoachWeeklyInsightColumns()}
    data={rows || []}
    customStyles={customStyles}
    sortIcon={<img loading="lazy" src={Sorticon} alt="" />}
  />
);

export default EngagementWeeklyInsights;
