import {
  CCloseButton,
  COffcanvas,
  COffcanvasBody,
  COffcanvasHeader,
  COffcanvasTitle,
} from "@coreui/react";
import React, { useEffect, useState } from "react";
import DataTable from "react-data-table-component";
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

// Figma colours for the Engagement column.
const ENGAGEMENT_COLORS = { Good: "#3F7E1E", Average: "#9A8F1C", Poor: "#A61B1B" };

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
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const clinic_id = user?.profileData?.clinic_id;

  const actorType = useSelector((state) => state?.user?.userType);

  const [charCount, setCharCount] = useState(0);
  const MAX_CHAR_LIMIT = 150;
  const { refetchEscalationNotifications } = useNotifications();

  // Add this handler function
  const handleProviderCommentsChange = (e) => {
    const value = e.target.value;
    if (value.length <= MAX_CHAR_LIMIT) {
      setProviderComments(value);
      setCharCount(value.length);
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
    provider_name: selectedProvider
  };

  // Add provider_id or clinic_id based on user type
  if (user?.userType === "provider") {
    queryParams.provider_id = user.id;
  } else if (user?.userType === "clinic admin") {
    queryParams.clinic_id = user?.profileData?.clinic_id;
  }

  // eslint-disable-next-line no-unused-vars
  const { data: signOffPatients, isLoading: signOffListingLoading, refetch } = useGetSignOffPatientsQuery(queryParams, { refetchOnMountOrArgChange: true });

  const signOffList = useSelector(state => state?.allPatients?.signOffPatients?.data);

  // eslint-disable-next-line no-unused-vars
  const [updatePatientSignOff, { isSuccess: updatePatientSignOffSuccess, reset: resetUpdatePatientSignOff }] = useUpdatePatientSignOffMutation();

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
      refetch();
      refetchEscalationNotifications();
      resetUpdatePatientSignOff();
    }
  }, [updatePatientSignOffSuccess, refetch, refetchEscalationNotifications, resetUpdatePatientSignOff]);



  const sortedPatients = React.useMemo(() => {
    if (!signOffList?.patients) return [];

    return [...signOffList.patients].sort((a, b) => {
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
  }, [signOffList?.patients]);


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
      name: 'Pain Score',
      selector: row => row.latestPainScore?.value,
      width: '150px',
      sortable: true,
      cell: row => (
        <div className="d-flex align-items-center gap-3">
          <span className="signoff-pain-value">{row.latestPainScore?.value}</span>
          {row.painScoreComparison && (
            <div className="d-flex align-items-center gap-1">
              <img
                src={row.painScoreComparison.trend === "up" ? statsUp : statsDown}
                alt="trend"
                height={10}
                width={16}
              />
              <span className={`signoff-trend ${row.painScoreComparison.trend === "up" ? "up" : "down"}`}>
                {row.painScoreComparison.percentage}%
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
      selector: row => row.latestEscalation ? row?.latestEscalation?.comment_to_provider : row?.latestCoachReport?.description,
      grow: 4,
      wrap: true,
      cell: row => (
        <p className="signoff-summary mb-0">
          {row.latestEscalation ? row?.latestEscalation?.comment_to_provider : row.latestCoachReport?.description}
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

  const getUniquePatients = (patients) => {
    if (!patients || !patients.length) return [];

    const uniquePatientsMap = new Map();
    patients.forEach(row => {
      if (row && row._id && row.patientCoach?._id) {
        uniquePatientsMap.set(row._id, {
          patient_id: row._id,
          requestedBy: row.patientCoach._id
        });
      }
    });

    return Array.from(uniquePatientsMap.values());
  };

  const handleContinueRTM = () => {
    if (selectedRows.length > 0) {
      setShowProviderCommentsCanvas(true);
    }
  };

  const handleDiscontinueRTM = () => {
    if (selectedRows.length > 0) {
      setShowProviderCommentsCanvas(true);
    }
  };

  const handleSaveProviderComments = () => {
    if (!selectedRows.length) {
      return;
    }

    const uniquePatients = getUniquePatients(selectedRows);
    if (!uniquePatients.length) {
      return;
    }

    const continuePayload = {
      patientIds: uniquePatients,
      requestedFrom: user?.id,
      comment_to_coach: providerComments,
      providerDecision: "Continue RTM",
      actorId: user?.id,
      actorType: actorType,
      userType: user?.userType
    };

    updatePatientSignOff(continuePayload);
    setShowProviderCommentsCanvas(false);
    setProviderComments("");
  };

  const handleDiscontinueProviderComments = () => {
    if (!selectedRows.length) {
      return;
    }

    const uniquePatients = getUniquePatients(selectedRows);
    if (!uniquePatients.length) {
      return;
    }

    const discontinuePayload = {
      patientIds: uniquePatients,
      requestedFrom: user?.id,
      comment_to_coach: providerComments,
      providerDecision: "Discontinue RTM",
      actorId: user?.id,
      actorType: actorType,
      userType: user?.userType
    };

    updatePatientSignOff(discontinuePayload);
    setShowProviderCommentsCanvas(false);
    setProviderComments("");
  };

  const handleCancelProviderComments = () => {
    setShowProviderCommentsCanvas(false);
    setProviderComments("");
  };

  const handleReviewClick = (patient) => {
    setSelectedPatientForReview(patient);
    setShowReviewCanvas(true);
  };

  const handleCloseReviewCanvas = () => {
    setShowReviewCanvas(false);
    setSelectedPatientForReview(null);
    setProviderComments("");
  };

  const handleReviewContinueRTM = () => {
    if (!selectedPatientForReview) {
      return;
    }

    if (!selectedPatientForReview._id || !selectedPatientForReview.patientCoach?._id) {
      return;
    }

    const continuePayload = {
      patientIds: [{
        patient_id: selectedPatientForReview._id,
        requestedBy: selectedPatientForReview.patientCoach._id
      }],
      requestedFrom: user?.id,
      comment_to_coach: providerComments,
      providerDecision: "Continue RTM",
      actorId: user?.id,
      actorType: actorType,
      userType: user?.userType
    };

    updatePatientSignOff(continuePayload);

    // Close canvas and reset state
    setShowReviewCanvas(false);
    setSelectedPatientForReview(null);
    setProviderComments("");
  };

  const handleReviewDiscontinueRTM = () => {
    if (!selectedPatientForReview) {
      return;
    }

    if (!selectedPatientForReview._id || !selectedPatientForReview.patientCoach?._id) {
      return;
    }

    const discontinuePayload = {
      patientIds: [{
        patient_id: selectedPatientForReview._id,
        requestedBy: selectedPatientForReview.patientCoach._id
      }],
      requestedFrom: user?.id,
      comment_to_coach: providerComments,
      providerDecision: "Discontinue RTM",
      actorId: user?.id,
      actorType: actorType,
      userType: user?.userType
    };

    updatePatientSignOff(discontinuePayload);

    // Close canvas and reset state
    setShowReviewCanvas(false);
    setSelectedPatientForReview(null);
    setProviderComments("");
  };

  const contextActions = React.useMemo(() => {
    const handleDelete = () => {
      if (window.confirm(`Are you sure you want to delete:\r ${selectedRows.map(r => r.name)}?`)) {
        setToggleCleared(!toggleCleared);
      }
    };
    return (
      <button
        key="delete"
        onClick={handleDelete}
        className="btn btn-danger"
      >
        Delete
      </button>
    );
  }, [selectedRows, toggleCleared]);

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
          contextActions={user?.userType === "provider" ? contextActions : undefined}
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
          className="btn-bg-orange-color signoff-btn"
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



      {/* Provider Comments Canvas */}
      <COffcanvas
        className="ps-3 pe-3 pb-2 offcanvas_add_user_auto"
        backdrop='static'
        placement="bottom"
        visible={showProviderCommentsCanvas}
        onHide={handleCancelProviderComments}
      >
        <COffcanvasHeader>
          <COffcanvasTitle className="pt-4">
            Provider Comments
          </COffcanvasTitle>
          <CCloseButton
            className="text-reset modal-close-cross"
            onClick={handleCancelProviderComments}
          />
        </COffcanvasHeader>

        <COffcanvasBody>
          <div className="mb-3">
            <textarea
              className="form-control"
              rows="5"
              placeholder="Enter comments here"
              value={providerComments}
              onChange={handleProviderCommentsChange}
              style={{ border: "2px solid #D9D9D9" }}
              maxLength={MAX_CHAR_LIMIT}
            />
            <div className="text-end mt-1">
              <small className={charCount === MAX_CHAR_LIMIT ? "text-danger" : "text-muted"}>
                {charCount}/{MAX_CHAR_LIMIT} characters
              </small>
            </div>

          </div>

          <div className="row pt-4">
            <div className="col-md-12 text-end">
              <button
                className="btn-bg-orange-color me-2"
                onClick={handleDiscontinueProviderComments}

              >
                Discontinue RTM
              </button>
              <button
                className="btn-bg-green-color"
                onClick={handleSaveProviderComments}

              >
                Continue RTM
              </button>
            </div>
          </div>
        </COffcanvasBody>
      </COffcanvas>


      {/* Review Canvas */}
      <COffcanvas
        className="ps-3 pe-3 pb-2 offcanvas_add_user_auto"
        backdrop='static'
        placement="bottom"
        visible={showReviewCanvas}
        onHide={handleCloseReviewCanvas}
      >
        <COffcanvasHeader>
          <COffcanvasTitle className="pt-4">
            Escalation Case Review
          </COffcanvasTitle>
          <CCloseButton
            className="text-reset modal-close-cross"
            onClick={handleCloseReviewCanvas}
          />
        </COffcanvasHeader>

        <COffcanvasBody>
          {selectedPatientForReview && (
            <>
              <div className="row escaltion-summary">
                <div className="col-md-4">
                  <label className="form-label">Patient Name</label>
                  <div className="d-flex align-items-center gap-2">
                    <span>{selectedPatientForReview.name}</span>
                    {selectedPatientForReview?.latestEscalation?.status === "In Review" && <img src={flag} alt="flag" width="16" height="16" />}
                  </div>
                </div>
                <div className="col-md-4">
                  <label className="form-label">Pain Trend</label>
                  <div className="d-flex align-items-center gap-2">
                    <span className="fs-14 fw-semibold">{selectedPatientForReview.latestPainScore?.value}</span>
                    {selectedPatientForReview.painScoreComparison && (
                      <div className="d-flex align-items-center gap-1">
                        <img
                          src={selectedPatientForReview.painScoreComparison.trend === "up" ? statsUp : statsDown}
                          alt="trend"
                          height={14}
                          width={21}
                        />
                        <span className={selectedPatientForReview.painScoreComparison.trend === "up" ? "text-success" : "text-danger"}>
                          {selectedPatientForReview.painScoreComparison.percentage}%
                        </span>
                      </div>
                    )}
                  </div>
                </div>
                <div className="col-md-4">
                  <label className="form-label">Engagement</label>
                  <div>
                    Engagement
                  </div>
                </div>
              </div>

              <div className="row my-4">
                <div className="col-md-6">
                  <label className="form-label">Coach Summary</label>
                  <div
                    className="rounded p-3"
                    style={{
                      minHeight: "140px",
                      maxHeight: "200px",
                      backgroundColor: "#f8f9fa",
                      border: "2px solid #D9D9D9",
                      overflowY: "auto",
                      whiteSpace: "pre-wrap",
                      wordWrap: "break-word",
                    }}
                  >
                    <p className="text-secondary mb-0">
                      {selectedPatientForReview?.latestEscalation
                        ? selectedPatientForReview.latestEscalation.comment_to_provider
                        : selectedPatientForReview?.latestCoachReport?.report_name || "No summary available"}
                    </p>
                  </div>
                </div>

                <div className="col-md-6">
                  <label className="form-label">Provider Comments</label>
                  <textarea
                    className="form-control"
                    rows="5"
                    placeholder="Enter your comments here"
                    value={providerComments}
                    onChange={handleProviderCommentsChange}
                    style={{
                      border: "2px solid #D9D9D9",
                      resize: "vertical",
                      maxHeight: "200px",
                      overflowY: "auto",
                      wordWrap: "break-word",
                    }}
                    maxLength={MAX_CHAR_LIMIT}
                  />
                  <div className="text-end mt-1">
                    <small className={charCount === MAX_CHAR_LIMIT ? "text-danger" : "text-muted"}>
                      {charCount}/{MAX_CHAR_LIMIT} characters
                    </small>
                  </div>
                </div>
              </div>


              <div className="row">
                <div className="col-md-12 text-end">
                  <button
                    className="btn-bg-orange-color me-2"
                    onClick={handleReviewDiscontinueRTM}

                  >
                    Discontinue RTM
                  </button>
                  <button
                    className="btn-bg-green-color"
                    onClick={handleReviewContinueRTM}

                  >
                    Continue RTM
                  </button>
                </div>
              </div>
            </>
          )}
        </COffcanvasBody>
      </COffcanvas>

    </>
  );
};

export default SignOffListing;
