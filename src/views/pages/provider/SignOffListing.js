import { COffcanvas, COffcanvasBody } from "@coreui/react";
import React, { useEffect, useState } from "react";
import DataTable from "../../../Components/DataTable/DataTable";
import DatePicker from "react-datepicker";
import { useNavigate, useLocation } from "react-router-dom";
import customStyles from "../../../Components/DataTable/CustomStyle";
import flag from "../../../assets/icons/Vector.png";
import statsDown from "../../../assets/icons/statsDown.png";
import statsUp from "../../../assets/icons/statsUp.png";
import { useAssignCoachProviderToPatientMutation, useGetSignOffPatientsQuery, useUpdatePatientSignOffMutation } from "../../../redux/apis/allPatient_api";
import { useSelector } from "react-redux";
import PaginationComponent from "../../../utils/Pagination";
import { toast } from "react-toastify";
import { useGetAllProvierListQuery } from "../../../redux/apis/provider_api";
import { useNotifications } from "../../../Components/header/Notifications";
import { useLazyGetPatientSignoffEscalationsQuery } from "../../../redux/apis/md_notes_api";

// Figma colours for the Engagement column.
const ENGAGEMENT_COLORS = { Good: "#3E792F", Average: "#9A8F1C", Poor: "#A61B1B" };

// Bottom-sheet header from the Figma: drag handle, title, round close button.
const SheetHeader = ({ title, onClose }) => (
  <div className="signoff-sheet-header">
    <span className="signoff-sheet-handle" />
    <h5 className="signoff-sheet-title">{title}</h5>
    <button type="button" className="signoff-sheet-close" onClick={onClose} aria-label="Close">
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="#4E4B66" strokeWidth="1.8" strokeLinecap="round">
        <path d="M1 1l12 12M13 1L1 13" />
      </svg>
    </button>
  </div>
);

// POST /patients/bulk-comments must keep the ORIGINAL requester (the coach who asked for sign-off)
// in requestedBy. It may come as an id string or a populated { _id } object.
const idOf = (v) => (v && typeof v === "object" ? v._id || v.id : v) || null;
// A coach escalation stores the coach as escalatedBy (coach "Escalate" form), not requestedBy.
const originalRequesterId = (patient) =>
  idOf(patient?.signOffRequests?.[0]?.requestedBy) ||
  idOf(patient?.latestEscalation?.requestedBy) ||
  idOf(patient?.latestEscalation?.escalatedBy);

// First non-empty list among the candidates (a single object counts as a list of one).
const firstArray = (...candidates) => {
  for (const c of candidates) {
    if (Array.isArray(c) && c.length) return c;
    if (c && typeof c === "object" && !Array.isArray(c)) return [c];
  }
  return [];
};

// From GET /patients/getpatientsignoffescalations/:id?month=MM-YYYY: the sign-off request to answer
// (this month's Pending one first, else the latest).
const pickSignOffRequest = (res, month) => {
  // Real backend nests them under data.patient; the mocks put them at data.signOffRequests.
  const list = firstArray(
    res?.data?.signOffRequests,
    res?.data?.patient?.signOffRequests,
    res?.signOffRequests
  );
  if (!Array.isArray(list) || !list.length) return null;
  const byDate = [...list].sort((a, b) => new Date(b?.createdAt || 0) - new Date(a?.createdAt || 0));
  return (
    byDate.find((r) => r?.month === month && /pending/i.test(r?.providerDecision || "")) ||
    byDate.find((r) => r?.month === month) ||
    byDate[0]
  );
};
const pickEscalation = (res) => {
  // Coach "Escalate" saves patient.isEscalation (object or array); some responses use escalations.
  const list = firstArray(
    res?.data?.escalations,
    res?.data?.patient?.escalations,
    res?.data?.patient?.isEscalation,
    res?.escalations
  );
  return Array.isArray(list) && list.length
    ? [...list].sort((a, b) => new Date(b?.createdAt || 0) - new Date(a?.createdAt || 0))[0]
    : null;
};

// Pain scores can arrive as long floats (50.300000000000004): show at most 1 decimal.
const fmtPain = (v) => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isNaN(n) ? v : Math.round(n * 10) / 10;
};

// Coach summary text as bullet points (one per line the coach wrote).
const summaryLines = (patient, details) => {
  // Escalations store the coach text as coachSummary (older data: comment_to_provider).
  const text =
    patient?.latestEscalation?.comment_to_provider ||
    patient?.latestEscalation?.coachSummary ||
    patient?.latestCoachReport?.description ||
    patient?.latestCoachReport?.report_name ||
    details?.escalation?.comment_to_provider ||
    details?.escalation?.coachSummary ||
    details?.request?.comment_to_provider ||
    details?.request?.comment;
  return String(text || "")
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*[-•*]\s*/, "").trim())
    .filter(Boolean);
};

const formatDate = (date) =>
  date
    ? `${String(date.getMonth() + 1).padStart(2, "0")}/${String(date.getDate()).padStart(2, "0")}/${date.getFullYear()}`
    : "";

const toApiDate = (date) =>
  date
    ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
    : undefined;

// Read-only box from the Figma: "MM/DD/YYYY -MM/DD/YYYY" with a calendar icon.
const DateRangeInput = React.forwardRef(({ value, onClick, startDate, endDate }, ref) => (
  <button type="button" className="signoff-date-input" onClick={onClick} ref={ref}>
    <span>{startDate ? `${formatDate(startDate)} -${formatDate(endDate)}` : value || "Select dates"}</span>
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M7 2a1 1 0 0 1 1 1v1h8V3a1 1 0 1 1 2 0v1h1a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h1V3a1 1 0 0 1 1-1zm13 8H4v9a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-9zM8 13h3v3H8v-3z" />
    </svg>
  </button>
));
DateRangeInput.displayName = "DateRangeInput";
const SignOffListing = () => {

  const [selectedRows, setSelectedRows] = useState([]);
  const [toggleCleared, setToggleCleared] = useState(false);
  const [showProviderCommentsCanvas, setShowProviderCommentsCanvas] = useState(false);
  const [showReviewCanvas, setShowReviewCanvas] = useState(false);
  const [providerComments, setProviderComments] = useState("");
  // Which bulk button opened the "Sign-off" sheet ("Continue RTM" / "Discontinue RTM").
  const [pendingDecision, setPendingDecision] = useState(null);
  // Current sign-off for the patient under review (GET /patients/getpatientsignoffescalations/:id).
  const [reviewDetails, setReviewDetails] = useState(null);
  const [fetchSignoffEscalations] = useLazyGetPatientSignoffEscalationsQuery();
  const [selectedPatientForReview, setSelectedPatientForReview] = useState(null);
  // Date range from the Figma; defaults to the 1st of this month through today.
  const [dateRange, setDateRange] = useState(() => {
    const today = new Date();
    return [new Date(today.getFullYear(), today.getMonth(), 1), today];
  });
  const [startDate, endDate] = dateRange;
  // The API filters by month, so the month comes from the range's start date.
  const selectedMonth = startDate;
  const [selectedProvider, setSelectedProvider] = useState("");
  const [isProviderLoading, setIsProviderLoading] = useState(false);
  const user = useSelector((state) => state?.user);
  const [page, setPage] = useState(1);
  // Product filter: Pain App / Migraine App patients, same table.
  const [productFilter, setProductFilter] = useState("pain");
  const isMigraineView = productFilter === "migraine";
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const clinic_id = user?.profileData?.clinic_id;

  const actorType = useSelector((state) => state?.user?.userType);

  const MAX_CHAR_LIMIT = 150;
  const { refetchEscalationNotifications } = useNotifications();

  // Add this handler function
  const handleProviderCommentsChange = (e) => {
    const value = e.target.value;
    if (value.length <= MAX_CHAR_LIMIT) {
      setProviderComments(value);
    }
  };
  // Format selectedMonth to MM-YYYY format
  const formatMonthForAPI = (date) => {
    if (!date) return "";
    const month = String(date.getMonth() + 1).padStart(2, '0'); // getMonth() is 0-indexed
    const year = date.getFullYear();
    return `${month}-${year}`;
  };

  // eslint-disable-next-line no-unused-vars
  const [signOffApi, { isSuccess: assignCoachProviderToPatientSuccess }] = useAssignCoachProviderToPatientMutation();

  // eslint-disable-next-line no-unused-vars
  const { data: getAllProvider, refetch: providerRefetch, isLoading: providerApiLoading } = useGetAllProvierListQuery(clinic_id ? clinic_id : undefined, {
    skip: !clinic_id, // Skip the query if clinic_id is not available
    refetchOnMountOrArgChange: true
  });

  const providerList = useSelector((state) => state?.allProvider?.provider?.data);

  // Effect to refetch provider data when clinic_id becomes available
  useEffect(() => {
    if (clinic_id && user?.userType === "clinic admin") {
      providerRefetch();
    }
  }, [clinic_id, user?.userType, providerRefetch]);

  // Create query params based on user type
  const queryParams = {
    month: formatMonthForAPI(selectedMonth),
    start_date: toApiDate(startDate),
    end_date: toApiDate(endDate),
    page,
    rowsPerPage,
    provider_name: selectedProvider,
    product: isMigraineView ? "Migraine App" : "Pain App",
  };

  // Add provider_id or clinic_id based on user type
  if (user?.userType === "provider") {
    queryParams.provider_id = user.id;
  } else if (user?.userType === "clinic admin") {
    queryParams.clinic_id = user?.profileData?.clinic_id;
  }

  // isFetching (not isLoading): also true when switching Pain/Migraine, date or page, so the skeleton shows.
  // eslint-disable-next-line no-unused-vars
  const { data: signOffPatients, isFetching: signOffListingLoading, refetch } = useGetSignOffPatientsQuery(queryParams, { refetchOnMountOrArgChange: true });

  const signOffList = useSelector(state => state?.allPatients?.signOffPatients?.data);

  // eslint-disable-next-line no-unused-vars
  const [updatePatientSignOff, { isSuccess: updatePatientSignOffSuccess, isLoading: savingSignOff, reset: resetUpdatePatientSignOff }] = useUpdatePatientSignOffMutation();

  const navigate = useNavigate();
  const location = useLocation();

  const handleBack = () => {
    navigate(-1);
  };

  useEffect(() => {
    if (selectedMonth) {
      refetch();
    }

  }, [selectedMonth]);

  useEffect(() => {
    if (selectedProvider !== undefined) {
      setIsProviderLoading(true);
      refetch().finally(() => {
        setIsProviderLoading(false);
      });
    }
  }, [selectedProvider]);

  useEffect(() => {
    if (updatePatientSignOffSuccess) {
      toast.success("Patient sign-off updated successfully!");
      setSelectedRows([]);
      setToggleCleared((v) => !v);
      refetch();
      refetchEscalationNotifications();
      resetUpdatePatientSignOff();
    }
  }, [updatePatientSignOffSuccess, refetch, refetchEscalationNotifications, resetUpdatePatientSignOff]);



  const sortedPatients = React.useMemo(() => {
    if (!signOffList?.patients) return [];
    const byProduct = signOffList.patients.filter((p) => {
      if (!p?.product) return true; // backend filters by ?product; rows without product pass through
      return isMigraineView ? /migraine/i.test(p.product) : !/migraine/i.test(p.product);
    });

    return [...byProduct].sort((a, b) => {
      const getEscalationDate = (patient) => {
        // All backend dates are UTC
        if (patient.latestEscalation?.createdAt) {
          return new Date(patient.latestEscalation.createdAt);
        }
        if (patient.signOffRequests?.[0]?.createdAt) {
          return new Date(patient.signOffRequests[0].createdAt);
        }
        return new Date(0);
      };

      const dateA = getEscalationDate(a);
      const dateB = getEscalationDate(b);

      // Compare UTC timestamps
      return dateB.getTime() - dateA.getTime();
    });
  }, [signOffList?.patients, isMigraineView]);


  useEffect(() => {
    const focusPatientId = location?.state?.focusPatientId;

    if (!focusPatientId || !signOffList?.patients) {
      console.error('No focus patient ID or patient data available');
      return;
    }


    console.log('Available patients:', signOffList.patients.map(p => ({
      _id: p._id,
      patient_id: p.patient_id,
      name: p.name
    })));

    const target = signOffList.patients.find(p =>
      p._id === focusPatientId ||
      p.patient_id === focusPatientId
    );

    if (target) {
      setSelectedPatientForReview(target);
      setShowReviewCanvas(true);

      navigate(location.pathname, {
        replace: true,
        state: { ...location.state, focusPatientId: undefined }
      });
    }
  }, [location?.state?.focusPatientId, signOffList?.patients, navigate, location.pathname, location.state]);
  const isClinicAdmin = user?.userType === "clinic admin";
  // Score column follows the product filter: migraine score for Migraine App patients.
  const scoreLabel = isMigraineView ? "Migraine Score" : "Pain Score";
  const scoreOf = (row) => (isMigraineView ? row?.latestMigraineScore?.value : row?.latestPainScore?.value);
  const cmpOf = (row) => (isMigraineView ? row?.migraineScoreComparison : row?.painScoreComparison);

  const columns = [
    {
      name: 'Patient Name',
      selector: row => row.name,
      sortable: true,
      minWidth: '230px',
      cell: row => (
        <div className="d-flex align-items-center gap-3">
          {isClinicAdmin ? (
            <span>{row.name}</span>
          ) : (
            <span
              className="signoff-patient-link"
              role="link"
              tabIndex={0}
              onClick={() => navigate("/mypatients/details", { state: { patient_id: row._id } })}
            >
              {row.name}
            </span>
          )}
          {row?.latestEscalation?.status === "In Review" && <img src={flag} alt="flag" width="16" height="16" />}
        </div>
      )
    },
    {
      name: scoreLabel,
      selector: row => scoreOf(row),
      width: '150px',
      sortable: true,
      cell: row => (
        <div className="d-flex align-items-center gap-3">
          <span className="signoff-pain-value">{fmtPain(scoreOf(row))}</span>
          {cmpOf(row) && (
            <div className="d-flex align-items-center gap-1">
              <img
                src={cmpOf(row).trend === "up" ? statsUp : statsDown}
                alt="trend"
                height={10}
                width={16}
              />
              <span className={`signoff-trend ${cmpOf(row).trend === "up" ? "up" : "down"}`}>
                {cmpOf(row).percentage}%
              </span>
            </div>
          )}
        </div>
      )
    },
    {
      name: 'Engagement',
      selector: row => row?.engagement,
      width: '150px',
      cell: row => (
        <span style={{ color: ENGAGEMENT_COLORS[row?.engagement] || "#6E7191", fontWeight: 600 }}>
          {row?.engagement || "-"}
        </span>
      )
    },
    // Clinic admins still see the decision and sign-off comments (not part of the provider Figma).
    ...(isClinicAdmin
      ? [
          {
            name: 'Status',
            selector: row => row?.currentMonthProviderDecision,
            width: '150px',
            cell: row => <p className="text-secondary mb-0">{row?.currentMonthProviderDecision}</p>
          },
          {
            name: 'Sign-Off Comments',
            selector: row => row?.signOffRequests?.[0]?.comment_to_coach,
            grow: 3,
            cell: row => <p className="text-secondary mb-0">{row?.signOffRequests?.[0]?.comment_to_coach}</p>
          },
        ]
      : []),
    {
      name: 'Coach Summary',
      selector: row => (row?.latestEscalation?.comment_to_provider || row?.latestEscalation?.coachSummary || row?.latestCoachReport?.description),
      grow: 4,
      wrap: true,
      cell: row => (
        <p className="signoff-summary mb-0">
          {(row?.latestEscalation?.comment_to_provider || row?.latestEscalation?.coachSummary || row?.latestCoachReport?.description)}
        </p>
      )
    },
    {
      name: 'Action',
      width: '120px',
      cell: (row) => (
        <span className="signoff-review" onClick={() => handleReviewClick(row)}>
          Review
        </span>
      )
    }
  ];

  // Flagged (in review) rows get the light pink background from the Figma.
  const conditionalRowStyles = [
    {
      when: row => row?.latestEscalation?.status === "In Review",
      style: { backgroundColor: "#FDF8F6" },
    },
  ];

  const handleRowSelected = React.useCallback(state => {
    setSelectedRows(state.selectedRows);
  }, []);

  const apiMonth = formatMonthForAPI(selectedMonth);

  // Original requester (coach) for a patient's current sign-off: from the list row if present,
  // otherwise from GET /patients/getpatientsignoffescalations/:id?month=MM-YYYY.
  const loadSignOffDetails = async (patientId) => {
    try {
      const res = await fetchSignoffEscalations({ patient_id: patientId, month: apiMonth, page: 1, limit: 20 }).unwrap();
      return { request: pickSignOffRequest(res, apiMonth), escalation: pickEscalation(res) };
    } catch {
      return { request: null, escalation: null };
    }
  };
  const resolveRequester = async (row, details) => {
    const fromRow = originalRequesterId(row);
    if (fromRow) return fromRow;
    const d = details || (await loadSignOffDetails(row._id));
    return idOf(d?.request?.requestedBy) || idOf(d?.escalation?.requestedBy) || idOf(d?.escalation?.escalatedBy);
  };

  // Returns { patientIds, missing } where missing = names with no sign-off request to answer.
  const getUniquePatients = async (patients) => {
    const unique = new Map();
    (patients || []).forEach((row) => row?._id && unique.set(row._id, row));
    const resolved = await Promise.all(
      Array.from(unique.values()).map(async (row) => ({ row, requestedBy: await resolveRequester(row) }))
    );
    return {
      patientIds: resolved.filter((r) => r.requestedBy).map((r) => ({ patient_id: r.row._id, requestedBy: r.requestedBy })),
      missing: resolved.filter((r) => !r.requestedBy).map((r) => r.row.name || "--"),
    };
  };

  const handleContinueRTM = () => {
    if (selectedRows.length > 0) {
      setPendingDecision("Continue RTM");
      setShowProviderCommentsCanvas(true);
    }
  };

  const handleDiscontinueRTM = () => {
    if (selectedRows.length > 0) {
      setPendingDecision("Discontinue RTM");
      setShowProviderCommentsCanvas(true);
    }
  };

  // POST /patients/bulk-comments (monthly RTM sign-off).
  // requestedBy = original coach requester, actorId = this provider, providerDecision = chosen decision.
  // Returns true on success; the sheet stays open with the comment on failure.
  const submitSignOff = async ({ patientIds, missing = [] }, decision) => {
    if (missing.length) {
      toast.error(`No sign-off request for ${apiMonth} from a coach yet: ${missing.join(", ")}`);
      return false;
    }
    if (!patientIds.length) return false;
    try {
      await updatePatientSignOff({
        patientIds,
        requestedFrom: user?.id,
        comment_to_coach: providerComments.trim(),
        providerDecision: decision,
        actorId: user?.id,
        actorType: actorType,
        userType: user?.userType,
      }).unwrap();
      return true; // success toast + refetch handled by the updatePatientSignOffSuccess effect
    } catch (err) {
      toast.error(err?.data?.message || err?.customMessage || "Could not save sign-off");
      return false;
    }
  };

  // "Save" on the Sign-off sheet applies the decision of the button that opened it.
  const handleSaveSignOff = async () => {
    if (!pendingDecision || !selectedRows.length) return;
    const ok = await submitSignOff(await getUniquePatients(selectedRows), pendingDecision);
    if (ok) {
      setShowProviderCommentsCanvas(false);
      setProviderComments("");
      setPendingDecision(null);
    }
  };

  const handleCancelProviderComments = () => {
    setShowProviderCommentsCanvas(false);
    setProviderComments("");
    setPendingDecision(null);
  };

  const handleReviewClick = (patient) => {
    setSelectedPatientForReview(patient);
    setReviewDetails(null);
    setShowReviewCanvas(true);
    if (patient?._id) loadSignOffDetails(patient._id).then(setReviewDetails);
  };

  const handleCloseReviewCanvas = () => {
    setShowReviewCanvas(false);
    setSelectedPatientForReview(null);
    setReviewDetails(null);
    setProviderComments("");
  };

  const handleReviewDecision = async (decision) => {
    const p = selectedPatientForReview;
    if (!p?._id) return;
    const requestedBy = await resolveRequester(p, reviewDetails);
    const ok = await submitSignOff(
      requestedBy
        ? { patientIds: [{ patient_id: p._id, requestedBy }] }
        : { patientIds: [], missing: [p.name || "--"] },
      decision
    );
    if (ok) handleCloseReviewCanvas();
  };
  const handleReviewContinueRTM = () => handleReviewDecision("Continue RTM");
  const handleReviewDiscontinueRTM = () => handleReviewDecision("Discontinue RTM");

  const maxMonth = new Date(); // Allow current month to be selectable

  const handleChangePage = (event, newPage) => {
    setPage(newPage + 1);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(1);
  };

  return (
    <>
      <div className="signoff-header">
        <button type="button" className="signoff-back" onClick={handleBack} aria-label="Back">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 5l-7 7 7 7" />
          </svg>
          <h4 className="signoff-title">Sign-Off</h4>
        </button>
        <div className="d-flex align-items-center gap-3 flex-wrap">
          {/* Provider Selection - Only visible to clinic admin */}
          {isClinicAdmin && (
            <>
              <label className="signoff-date-label mb-0">Select Provider</label>
              <select
                style={{ width: "200px" }}
                className="form-select form-control-input"
                name="provider"
                value={selectedProvider}
                disabled={isProviderLoading}
                onChange={(e) => setSelectedProvider(e.target.value)}
              >
                <option value="">All Providers</option>
                {providerList && providerList.map((provider, index) => (
                  <option key={index} value={`${provider?.last_name} ${provider?.middle_name} ${provider?.first_name}`}>
                    {provider?.last_name} {provider?.middle_name?.charAt(0)?.toUpperCase()} {provider?.first_name}
                  </option>
                ))}
              </select>
            </>
          )}

          <div className="signoff-product-toggle" role="group" aria-label="Patient type">
            {[["pain", "Pain"], ["migraine", "Migraine"]].map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={productFilter === key ? "active" : ""}
                aria-pressed={productFilter === key}
                onClick={() => {
                  if (productFilter === key) return;
                  setProductFilter(key);
                  setPage(1);
                  setSelectedRows([]);
                  setToggleCleared((v) => !v);
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="signoff-date-range">
          <label className="signoff-date-label mb-0">Date Range:</label>
          <DatePicker
            selectsRange
            startDate={startDate}
            endDate={endDate}
            onChange={(range) => setDateRange(range)}
            onCalendarClose={() => {
              // Picking only a start date: treat it as a single-day range.
              if (startDate && !endDate) setDateRange([startDate, startDate]);
            }}
            maxDate={maxMonth}
            customInput={<DateRangeInput startDate={startDate} endDate={endDate} />}
            popperPlacement="bottom-end"
          />
          </div>
        </div>
      </div>

      <div className="mt-4">
        <DataTable
          columns={columns}
          data={sortedPatients}
          selectableRows
          progressPending={signOffListingLoading || isProviderLoading}
          onSelectedRowsChange={handleRowSelected}
          clearSelectedRows={toggleCleared}
          customStyles={customStyles}
          conditionalRowStyles={conditionalRowStyles}
          noContextMenu
          highlightOnHover
          responsive
        />
      </div>
      <PaginationComponent
        totalRecords={signOffList?.pagination?.totalRecords}
        page={page}
        rowsPerPage={rowsPerPage}
        handleChangePage={handleChangePage}
        handleChangeRowsPerPage={handleChangeRowsPerPage}
      />

      {/* Action Buttons - Only show for providers */}

      <div className="d-flex justify-content-end gap-3 mt-4">
        <button
          className="signoff-btn signoff-btn-discontinue"
          disabled={selectedRows.length === 0}
          onClick={handleDiscontinueRTM}
        >
          Discontinue RTM
        </button>
        <button
          className="signoff-btn signoff-btn-continue"
          disabled={selectedRows.length === 0}
          onClick={handleContinueRTM}
        >
          Continue RTM
        </button>
      </div>



      {/* Figma "Sign-off" sheet (bulk Continue / Discontinue RTM) */}
      <COffcanvas
        className="signoff-sheet"
        backdrop="static"
        placement="bottom"
        visible={showProviderCommentsCanvas}
        onHide={handleCancelProviderComments}
      >
        <SheetHeader title="Sign-off" onClose={handleCancelProviderComments} />
        <COffcanvasBody className="signoff-sheet-body">
          <label className="signoff-field-label">Provider Comments</label>
          <textarea
            className="signoff-textarea"
            rows={3}
            placeholder="Enter comments here"
            value={providerComments}
            onChange={handleProviderCommentsChange}
            maxLength={MAX_CHAR_LIMIT}
          />
          <div className="signoff-sheet-actions">
            <button type="button" className="signoff-btn signoff-btn-cancel" onClick={handleCancelProviderComments}>
              Cancel
            </button>
            <button type="button" className="signoff-btn signoff-btn-continue" onClick={handleSaveSignOff} disabled={savingSignOff}>
              {savingSignOff && <span className="spinner-border spinner-border-sm me-2" />}
              Save
            </button>
          </div>
        </COffcanvasBody>
      </COffcanvas>

      {/* Figma "Escalation Case Review - Sign-off" sheet */}
      <COffcanvas
        className="signoff-sheet"
        backdrop="static"
        placement="bottom"
        visible={showReviewCanvas}
        onHide={handleCloseReviewCanvas}
      >
        <SheetHeader title="Escalation Case Review - Sign-off" onClose={handleCloseReviewCanvas} />
        <COffcanvasBody className="signoff-sheet-body">
          {selectedPatientForReview && (
            <>
              <div className="signoff-review-strip">
                <div>
                  <div className="signoff-strip-label">Patient Name</div>
                  <div className="d-flex align-items-center gap-2">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="#A7A7A7" aria-hidden="true">
                      <path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-4.42 0-8 2.24-8 5v3h16v-3c0-2.76-3.58-5-8-5z" />
                    </svg>
                    <span className="signoff-strip-name">{selectedPatientForReview.name || "--"}</span>
                    {selectedPatientForReview?.latestEscalation?.status === "In Review" && (
                      <img src={flag} alt="flag" width="14" height="16" />
                    )}
                  </div>
                </div>
                <div>
                  <div className="signoff-strip-label">{isMigraineView ? "Migraine Trend" : "Pain Trend"}</div>
                  <div className="d-flex align-items-center gap-2">
                    <span className="signoff-strip-pain">{fmtPain(scoreOf(selectedPatientForReview)) ?? "--"}</span>
                    {cmpOf(selectedPatientForReview) && (
                      <span className="d-flex align-items-center gap-1">
                        <img
                          src={cmpOf(selectedPatientForReview).trend === "up" ? statsUp : statsDown}
                          alt="trend"
                          height={9}
                          width={13}
                        />
                        <span className={`signoff-trend ${cmpOf(selectedPatientForReview).trend === "up" ? "up" : "down"}`}>
                          {cmpOf(selectedPatientForReview).percentage}%
                        </span>
                      </span>
                    )}
                  </div>
                </div>
                <div>
                  <div className="signoff-strip-label">Engagement</div>
                  <span
                    className="signoff-strip-engagement"
                    style={{ color: ENGAGEMENT_COLORS[selectedPatientForReview?.engagement] || "#6E7191" }}
                  >
                    {selectedPatientForReview?.engagement || "--"}
                  </span>
                </div>
              </div>

              <div className="signoff-review-grid">
                <div>
                  <label className="signoff-field-label">Coach Summary</label>
                  <div className="signoff-summary-box">
                    {summaryLines(selectedPatientForReview, reviewDetails).length ? (
                      <ul>
                        {summaryLines(selectedPatientForReview, reviewDetails).map((line, i) => (
                          <li key={i}>{line}</li>
                        ))}
                      </ul>
                    ) : (
                      "--"
                    )}
                  </div>
                </div>
                <div>
                  <label className="signoff-field-label">Doctor Comments</label>
                  <textarea
                    className="signoff-textarea signoff-textarea-tall"
                    placeholder="Enter your comments here"
                    value={providerComments}
                    onChange={handleProviderCommentsChange}
                    maxLength={MAX_CHAR_LIMIT}
                  />
                </div>
              </div>

              <div className="signoff-sheet-actions">
                <button type="button" className="signoff-btn signoff-btn-discontinue" onClick={handleReviewDiscontinueRTM} disabled={savingSignOff}>
                  Discontinue RTM
                </button>
                <button type="button" className="signoff-btn signoff-btn-continue" onClick={handleReviewContinueRTM} disabled={savingSignOff}>
                  Continue RTM
                </button>
              </div>
            </>
          )}
        </COffcanvasBody>
      </COffcanvas>

    </>
  );
};

export default SignOffListing;
