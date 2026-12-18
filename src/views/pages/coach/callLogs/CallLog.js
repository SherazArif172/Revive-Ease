import React, { useState } from "react";
import DataTable from "../../../../Components/DataTable/DataTable";
import Sorticon from "../../../../assets/icons/sort.png";
import FilterComponent from "../../../../utils/FilterComponent";
import customStyles from "../../../../Components/DataTable/CustomStyle";
import DatePicker from "react-datepicker";
import { format } from "date-fns";
import FilterIcon from "../../../../assets/icons/filter.png";
import "./CallLog.scss";
import { useGetCallLogsQuery } from "../../../../redux/apis/billing_api";
import { useSelector } from "react-redux";
import PaginationComponent from "../../../../utils/Pagination";
import { formatDate } from "../../../../utils/dateUtils";
import PatientCallCanvas from "../coachPatients/PatientCallCanva";

// Small grey cell icons from the Figma (document / user / calendar).
const ICON = { width: 12, height: 14, viewBox: "0 0 12 14", fill: "#D4D4D4", "aria-hidden": true, "data-tag": "allowRowEvents" };
const DocIcon = (
  <svg {...ICON}><path d="M1.5 0h6l4 4v8.5A1.5 1.5 0 0 1 10 14H1.5A1.5 1.5 0 0 1 0 12.5v-11A1.5 1.5 0 0 1 1.5 0Zm1.5 7v1h6V7H3Zm0 2.5v1h6v-1H3Zm0-5v1h3v-1H3Z" /></svg>
);
const UserIcon = (
  <svg {...ICON} viewBox="0 0 14 14" width={14}><circle cx="7" cy="4" r="3.2" /><path d="M0.5 13.5c0-3.3 2.9-5.2 6.5-5.2s6.5 1.9 6.5 5.2Z" /></svg>
);
const CalIcon = (
  <svg {...ICON} viewBox="0 0 14 14" width={14}><path d="M3.5 0h1.5v1.5h4V0h1.5v1.5H13a1 1 0 0 1 1 1V13a1 1 0 0 1-1 1H1a1 1 0 0 1-1-1V2.5a1 1 0 0 1 1-1h2.5V0ZM1.5 5v7.5h11V5h-11Z" /></svg>
);

// Figma table: teal header with sort arrows, 54px white rows, light dividers.
const callLogStyles = {
  ...customStyles,
  table: { style: { borderRadius: "8px" } },
  headRow: { style: { minHeight: "48px", backgroundColor: "#007E9E", borderRadius: "8px 8px 0 0" } },
  headCells: { style: { ...customStyles.headCells.style, fontSize: "14px", fontWeight: "500", paddingLeft: "26px" } },
  rows: { style: { minHeight: "54px", fontSize: "14px", fontWeight: "400", color: "#4A4A4A", borderBottom: "1px solid #E9E9E9" } },
  cells: { style: { paddingLeft: "28px", paddingRight: "8px" } },
};

const CallLog = () => {
  const [searchText, setSearchText] = useState("");
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [editCanvaVisible, setEditCanvaVisible] = useState(false);
  const [selectedCallLog, setSelectedCallLog] = useState(null);
  const [errors, setErrors] = useState({});
  const [formData, setFormData] = useState({
    called_on: new Date(),
    duration: "",
    chart_notes: "",
    personal_notes: "",
  });
  const callLogs = useSelector((state) => state?.allBilling?.allCallLogs);
  const coach_id = useSelector((state) => state?.user?.id);

  const handleEditClick = (row) => {
    setSelectedCallLog(row);
    setFormData({
      called_on: row?.called_on ? new Date(row.called_on) : new Date(),
      duration: row?.duration != null ? String(Math.floor(row.duration / 60)) : "",
      chart_notes: row?.chart_notes || "",
      personal_notes: row?.personal_notes || "",
    });
    setErrors({});
    setEditCanvaVisible(true);
  };

  const handleCloseEditCanva = () => {
    setEditCanvaVisible(false);
    setSelectedCallLog(null);
    setFormData({ called_on: new Date(), duration: "", chart_notes: "", personal_notes: "" });
    setErrors({});
  };

  // Filters popup: Called On date range (sent to the API as fromDate / toDate).
  const [filterOpen, setFilterOpen] = useState(false);
  const [tempRange, setTempRange] = useState({ from: null, to: null });
  const [range, setRange] = useState({ from: null, to: null });

  // eslint-disable-next-line no-unused-vars
  const { data, isLoading, error } = useGetCallLogsQuery({
    coach_id: coach_id,
    searchText: searchText,
    page: page,
    limit: rowsPerPage,
    fromDate: range.from ? format(range.from, "yyyy-MM-dd") : undefined,
    toDate: range.to ? format(range.to, "yyyy-MM-dd") : undefined,
  }, { refetchOnMountOrArgChange: true});

  // Figma: duration as "mm:ss" ("hh:mm:ss" past an hour). API sends seconds.
  const formatDuration = (timeInSeconds) => {
    const total = Math.max(0, Math.round(Number(timeInSeconds)) || 0);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const sec = total % 60;
    const pad = (n) => String(n).padStart(2, "0");
    return h ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
  };

  // Figma "12/08/2023, 01:30 Am"
  const calledOnLabel = (v) => {
    if (!v) return "--";
    const t = formatDate(v, "MM/dd/yyyy, hh:mm a");
    return typeof t === "string" ? t.replace(/(AM|PM)$/i, (x) => x.charAt(0).toUpperCase() + x.charAt(1).toLowerCase()) : t;
  };

  // Call logs still open for billing can be edited by clicking the row (no Action column in Figma).
  const canEdit = (row) => row?.session_status === "Ready to Bill" || row?.session_status === "Cancelled";

  const withIcon = (icon, text) => (
    <span className="cl-cell" data-tag="allowRowEvents" title={text || ""}>
      {icon}
      <span data-tag="allowRowEvents">{text || "--"}</span>
    </span>
  );

  const columns = [
    { name: "User ID", sortable: true, selector: (row) => row?.patient_custom_id, cell: (row) => withIcon(DocIcon, row?.patient_custom_id) },
    { name: "Client Name", sortable: true, selector: (row) => row?.patient_name, cell: (row) => withIcon(UserIcon, row?.patient_name) },
    { name: "Called On", sortable: true, grow: 1.3, selector: (row) => row?.called_on, cell: (row) => withIcon(CalIcon, calledOnLabel(row?.called_on)) },
    { name: "Duration", sortable: true, selector: (row) => Number(row?.duration) || 0, cell: (row) => formatDuration(row?.duration) },
    {
      name: "Remark",
      sortable: true,
      grow: 1.3,
      selector: (row) => row?.chart_notes,
      cell: (row) => (
        <span className="cl-remark" data-tag="allowRowEvents" title={row?.chart_notes || ""}>
          {row?.chart_notes || "--"}
        </span>
      ),
    },
  ];

  const handleChangePage = (event, newPage) => {
    setPage(newPage + 1);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(1);
  };

  const applyFilter = () => {
    setRange(tempRange);
    setPage(1);
    setFilterOpen(false);
  };
  const clearFilter = () => {
    setTempRange({ from: null, to: null });
    setRange({ from: null, to: null });
    setPage(1);
    setFilterOpen(false);
  };

  return (
    <div className="cl">
      <div className="cl-head">
        <h5 className="cl-title">Call Log</h5>
        <div className="cl-tools">
          <FilterComponent
            placeholder="Search"
            onFilter={(e) => {
              setSearchText(e.target.value);
              setPage(1);
            }}
            filterText={searchText}
          />
          <div className="cl-pop-wrap">
            <button type="button" className={`cl-filter${range.from || range.to ? " on" : ""}`} onClick={() => setFilterOpen((o) => !o)}>
              <img src={FilterIcon} alt="" width={12} height={14} /> Filters
            </button>
            {filterOpen && (
              <div className="cl-pop">
                <label>Called On</label>
                <DatePicker
                  selected={tempRange.from}
                  onChange={(d) => setTempRange((r) => ({ ...r, from: d }))}
                  placeholderText="From"
                  dateFormat="MM/dd/yyyy"
                  maxDate={tempRange.to || new Date()}
                  className="form-control"
                />
                <DatePicker
                  selected={tempRange.to}
                  onChange={(d) => setTempRange((r) => ({ ...r, to: d }))}
                  placeholderText="To"
                  dateFormat="MM/dd/yyyy"
                  minDate={tempRange.from}
                  maxDate={new Date()}
                  className="form-control"
                />
                <div className="cl-pop-actions">
                  <button type="button" className="outline" onClick={clearFilter}>Clear</button>
                  <button type="button" className="fill" onClick={applyFilter}>Apply</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      {error ? (
        <p className="noDataFound text-center py-4">Error fetching call logs.</p>
      ) : (
        <>
          <div className="cl-table">
            <DataTable
              columns={columns}
              data={callLogs?.data || []}
              customStyles={callLogStyles}
              progressPending={isLoading}
              responsive={true}
              pointerOnHover
              onRowClicked={(row) => canEdit(row) && handleEditClick(row)}
              sortIcon={<img loading="lazy" src={Sorticon} alt="Sort Icon" />}
            />
          </div>
          <PaginationComponent
            totalRecords={callLogs?.totalCount}
            page={page}
            rowsPerPage={rowsPerPage}
            handleChangePage={handleChangePage}
            handleChangeRowsPerPage={handleChangeRowsPerPage}
          />
        </>
      )}

      <PatientCallCanvas
        PatientCallCanva={editCanvaVisible}
        setPatientCallCanva={(v) => {
          if (!v) handleCloseEditCanva();
        }}
        billingId={selectedCallLog?.billing_id}
        patientId={selectedCallLog?.patient_id}
        onClose={handleCloseEditCanva}
        errors={errors}
        setErrors={setErrors}
        formData={formData}
        setFormData={setFormData}
        editCallLog={selectedCallLog}
      />
    </div>
  );
};

export default CallLog;
