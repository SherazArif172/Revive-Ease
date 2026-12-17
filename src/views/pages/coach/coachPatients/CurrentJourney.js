// Coach > Patient > Journey tab — layout per Figma "Journey" frame.
// Figma shows one row per assigned task (not per day):
//   Category Name | Task Name | Assigned On | Time Line (first – last day) | Status (% of days done)
// The API returns one entry per day, so the days of a task are grouped here.
import { TablePagination, Tooltip } from "@mui/material";
import React, { useMemo, useState } from "react";
import DataTable from "../../../../Components/DataTable/DataTable";
import Sorticon from "../../../../assets/icons/figma/sort.svg";
import { useGetPatientByIdQuery } from "../../../../redux/apis/allPatient_api";
import { formatDate } from "../../../../utils/dateUtils";
import { useSelector } from "react-redux";

// Figma: 50px rows, 14px Montserrat medium #626262, #e4e4e4 row lines, white header text.
const journeyStyles = {
  table: { style: { backgroundColor: "#fff" } },
  headRow: { style: { minHeight: "58px", paddingLeft: "16px", paddingRight: "16px", borderBottom: "none" } },
  headCells: {
    style: {
      padding: "14px 16px",
      color: "#fff",
      fontSize: "14px",
      fontWeight: 500,
      lineHeight: 1.5,
      borderRight: "0.5px solid #fff",
    },
  },
  rows: {
    style: {
      minHeight: "50px",
      paddingLeft: "16px",
      paddingRight: "16px",
      fontSize: "14px",
      fontWeight: 500,
      backgroundColor: "#fff",
      "&:not(:last-of-type)": { borderBottom: "1px solid #e4e4e4" },
    },
  },
  cells: { style: { padding: "10px 16px", color: "#626262" } },
};

const fmt = (d) => {
  if (!d) return "NA";
  try {
    return formatDate(d, "MM/dd/yyyy");
  } catch {
    return "NA";
  }
};

// Backend: `value` is the only completion flag.
const isDone = (r) => !!r?.value;
const capitalize = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "NA");

const groupTasks = (rows = []) => {
  const groups = new Map();
  rows.forEach((r) => {
    const assigned = r?.assigned_on || r?.assigned_date || "";
    // Days of one assignment share category, video and assign time (to the minute).
    const key = [r?.category_name, r?.video_url || r?.title, String(assigned).slice(0, 16)].join("|");
    const g = groups.get(key) || {
      id: key,
      category_name: r?.category_name,
      title: r?.title,
      assigned_on: assigned,
      start: r?.date,
      end: r?.date,
      total: 0,
      done: 0,
    };
    if (r?.date && (!g.start || new Date(r.date) < new Date(g.start))) g.start = r.date;
    if (r?.date && (!g.end || new Date(r.date) > new Date(g.end))) g.end = r.date;
    g.title = g.title || r?.title;
    g.total += 1;
    if (isDone(r)) g.done += 1;
    groups.set(key, g);
  });
  return [...groups.values()]
    .map((g) => ({ ...g, percent: g.total ? Math.round((g.done / g.total) * 100) : 0 }))
    .sort((a, b) => new Date(b.assigned_on) - new Date(a.assigned_on) || new Date(a.start) - new Date(b.start));
};

const columns = [
  { name: "Category Name", selector: (r) => capitalize(r.category_name), sortable: true },
  {
    name: "Task Name",
    selector: (r) => r.title || "NA",
    cell: (r) => (
      <Tooltip title={r.title || ""} placement="top" arrow disableInteractive>
        <span className="cj-clamp">{r.title || "NA"}</span>
      </Tooltip>
    ),
    sortable: true,
    grow: 1.4,
  },
  {
    name: "Assigned On",
    selector: (r) => new Date(r.assigned_on).getTime() || 0,
    format: (r) => fmt(r.assigned_on),
    sortable: true,
    grow: 1.4,
  },
  {
    name: "Time Line",
    selector: (r) => new Date(r.start).getTime() || 0,
    format: (r) => `${fmt(r.start)} -${fmt(r.end)}`,
    sortable: true,
    minWidth: "230px",
    grow: 1.1,
  },
  {
    name: "Status",
    selector: (r) => r.percent,
    cell: (r) => (
      <span className={`cj-status ${r.percent < 25 ? "cj-status--low" : ""}`}>{r.percent}%</span>
    ),
    sortable: true,
    grow: 0.7,
  },
];

const CurrentJourney = ({ patientData }) => {
  const actorId = useSelector((s) => s?.user?.id);
  const actorType = useSelector((s) => s?.user?.userType);
  const patientId = patientData?._id;
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Backend groups the days (journeyGrouped=true): one row per assignment, paged on the server.
  const { data, isFetching } = useGetPatientByIdQuery(
    {
      id: patientId,
      currentTab: "Current Journey",
      actorId,
      actorType,
      patientInfoTab: "patientInfo",
      journeyGrouped: true,
      journeyGroupedPage: page + 1,
      journeyGroupedLimit: rowsPerPage,
    },
    { skip: !patientId, refetchOnMountOrArgChange: true }
  );
  const grouped = data?.patientData?.assignedTaskJourneyGrouped;
  const hasGrouped = Array.isArray(grouped);

  // Fallback while the grouped list isn't live: load all days and group them here.
  const { data: allDays, isFetching: allDaysFetching } = useGetPatientByIdQuery(
    { id: patientId, currentTab: "Current Journey", page: 1, rowsPerPage: 1000, actorId, actorType, patientInfoTab: "patientInfo" },
    { skip: !patientId || !data || hasGrouped }
  );
  const localTasks = useMemo(
    () => (hasGrouped ? [] : groupTasks(allDays?.patientData?.assignedTaskJourney || [])),
    [hasGrouped, allDays]
  );

  const pageRows = hasGrouped
    ? grouped.map((g, i) => ({
        id: g.assignment_id || (g.task_ids || []).join("-") || `${page}-${i}`,
        category_name: g.category_name,
        title: g.title,
        assigned_on: g.assigned_on,
        start: g.start_date,
        end: g.end_date,
        percent: Math.round(Number(g.percent) || 0),
      }))
    : localTasks.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);
  const total = hasGrouped
    ? data?.pagination?.assignedTaskJourneyGrouped?.totalRecords ??
      data?.pagination?.assignedTaskJourneyGrouped?.totalRecord ??
      grouped.length
    : localTasks.length;
  const loading = (isFetching || allDaysFetching) && !pageRows.length;

  return (
    <div className="default-container mt-3 bg-white current-journey">
      <p className="cj-title">Current Journey</p>

      <div className="cj-table">
        <DataTable
          columns={columns}
          data={pageRows}
          customStyles={journeyStyles}
          progressPending={loading}
          responsive
          sortIcon={<img loading="lazy" src={Sorticon} alt="" />}
        />
      </div>

      {total > 0 && (
        <div className="d-flex justify-content-end mt-3 mb-4">
          <TablePagination
            component="div"
            count={total}
            page={page}
            onPageChange={(e, p) => setPage(p)}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(e) => {
              setRowsPerPage(parseInt(e.target.value, 10));
              setPage(0);
            }}
            rowsPerPageOptions={[5, 10, 15, 20, 50]}
          />
        </div>
      )}
    </div>
  );
};

export default CurrentJourney;
