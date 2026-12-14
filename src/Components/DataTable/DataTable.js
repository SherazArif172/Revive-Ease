import React from "react";
import RDTDataTable from "react-data-table-component";
import { TableSkeleton } from "../Skeletons/Skeletons";

// App-wide DataTable: same API as react-data-table-component, but shows a skeleton
// (instead of the default "Loading..." text) while progressPending is true.
const DataTable = (props) => (
  <RDTDataTable
    progressComponent={<TableSkeleton columns={props?.columns?.length || 5} />}
    {...props}
  />
);

export * from "react-data-table-component";
export default DataTable;
