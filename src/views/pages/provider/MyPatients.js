import React, { useEffect, useState } from "react";
import Filter from "../../../assets/icons/filter.png";
import FilterComponent from "../../../utils/FilterComponent";
import ApprovedPatient from "./ApprovedPatient";
import { useNavigate } from "react-router-dom";
import ApproveModal from "../../../Components/Modal/ApproveModal";
import AssignModal from "../../../Components/Modal/AssignModal";
import DeleteModal from "../../../Components/Modal/DeleteModal";
import ApprovelConfirmationModal from "../../../Components/Modal/ApprovelConfirmationModal";
import { useApprovePendingPatientMutation, useAssignCoachProviderToPatientMutation, useGetAllPatientQuery, useGetWatchListedPatientsQuery } from "../../../redux/apis/allPatient_api";
import { useDeleteClinicUserMutation } from "../../../redux/apis/clinic_api";
import PatientEdit from "../admin/patients/PatientEdit";
import { toast } from "react-toastify";
import { useSelector } from "react-redux";
import customStyles, { customStylesProvider } from "../../../Components/DataTable/CustomStyle";
import { columnsApproved } from "../../../Components/DataTable/commonColumn";
import { matchesInsuranceProduct } from "../../../utils/patientFilter";
import FilterCanvas from "../../../Components/DataTable/FilterCanva";
import { useGetCoachAlerLogQuery } from "../../../redux/apis/patient_coach_api";
import { formatDate } from "../../../utils/dateUtils";
import MonthlyReview from "./MonthlyReview";
import DataTable from "../../../Components/DataTable/DataTable";
import Sorticon from "../../../assets/icons/sort.png";
import RightArrow from "../../../assets/icons/chevron-right.png";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Typography,
} from "@mui/material";
import DiagnosisModal from "../../../Components/Modal/DiagnosisModal";
import { TabContext, TabList } from "@mui/lab";
import { Box, Tab } from "@mui/material";
import AddPatient from "../admin/patients/AddPatient";
import AddIcon from "../../../assets/icons/plus.png";
import { CCloseButton, COffcanvas, COffcanvasBody, COffcanvasHeader, COffcanvasTitle } from "@coreui/react";


// Patient name for a coach alert; falls back to the coach's name if patient isn't populated.
const alertPatientName = (msg) => {
  const p = msg?.patient_id;
  if (p && typeof p === "object" && (p.first_name || p.last_name)) {
    return `${p.first_name || ""} ${p.last_name || ""}`.trim();
  }
  const c = msg?.coach_id;
  return `${c?.first_name || ""} ${c?.last_name || ""}`.trim() || "-";
};

const MyPatients = () => {

  const [currentTab, setCurrentTab] = useState("Approved");
  const [addPatientModal, setAddPatientModal] = useState(false);
  const [selectedAlert, setSelectedAlert] = useState(null);
  const patientsFromStore = useSelector((state) => state?.allPatients?.patients);
  const alertMessage = useSelector((state) => state?.allCoach?.alertLog?.alertData);
  const coachList = useSelector((state) => state?.allCoach?.coach);
  const id = useSelector((state) => state?.user?.id);
  const actorType = useSelector((state) => state.user?.userType);
  // Provider's clinic code (e.g. "XFO5"): both Approved and Pending lists come from
  // GET /allpatient?clinic_id=<code> (response has both `approved` and `pending`).
  const providerClinicId = useSelector(
    (state) => state?.user?.profileData?.clinic_id || state?.user?.userData?.clinic_id
  );
  const [filterText, setFilterText] = useState("");
  const [filterCanvas, setFilterCanvas] = useState(false);
  const [approveModal, setApproveModal] = useState(false);
  const [approveSuccessModal, setApproveSuccessModal] = useState(false);
  const [assignModal, setAssignModal] = useState(false);
  const [deleteModal, setDeleteModal] = useState(false);
  const [selectedRowId, setSelectedRowId] = useState(null);
  const [monthlyReview, setMonthlyReview] = useState(false);
  const [diagnosisModal, setDiagnosisModal] = useState(false);
  const [editModal, setEditModal] = useState(false);
  const [selectedRow, setSelectedRow] = useState(null);
  const [formData, setFormData] = useState({ coach_id: "", provider_id: "" });

  const navigate = useNavigate();
  const [pagination, setPagination] = useState({
    rowsPerPage: 10,
    currentPage: 1,
  });

  const [tempFilter, setTempFilter] = useState({
    registrationDateFrom: null,
    registrationDateTo: null,
    coachName: "",
    status: "",
    diagnosis: "",
    insurance: "",
    product: "",
    userId: "",
    userName: "",
    coachNotAssigned: false
  });

  const [filter, setFilter] = useState({
    first_name: "",
    userId: "",
    userName: "",
    coachName: "",
    diagnosis: "",
    insurance: "",
    product: "",
    registrationDateFrom: "",
    registrationDateTo: "",
    coachNotAssigned: false,
  });

  const [sortConfig, setSortConfig] = useState({
    field: '',
    direction: 'asc'
  });

  const handleSort = (field) => {
    let direction = 'asc';
    if (sortConfig.field === field && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ field, direction });
    setPagination(prev => ({ ...prev, currentPage: 1 }));
  };

  // eslint-disable-next-line no-unused-vars
  const { data, refetch, isLoading: isPatientLoading } = useGetAllPatientQuery({
    filterText,
    filter,
    // Approved + Pending: GET /allpatient?clinic_id=<provider clinic id>
    // (falls back to providerObjectId only if the clinic code is missing)
    ...(providerClinicId ? { clinic_id: providerClinicId } : { providerId: id }),
    page: filterText !== "" ? 1 : pagination?.currentPage,
    rowsPerPage: filterText !== "" ? 10 : pagination?.rowsPerPage,
    currentTab,
    sortField: sortConfig.field,
    sortDirection: sortConfig.direction,
  }, {
    // Use the cached list when returning from a patient; RTK Query refetches
    // automatically when the search/filter/tab/page changes, and after
    // approve/assign/delete/add (explicit refetch + 'Patients' tag).
    refetchOnMountOrArgChange: false
  });
  const patientsSource = data || patientsFromStore;
  const rawPatientList =
    currentTab === "Approved" ? patientsSource?.approved : patientsSource?.pending;
  const getPatientList = rawPatientList && {
    ...rawPatientList,
    data: (rawPatientList?.data || []).filter((row) => matchesInsuranceProduct(row, filter)),
  };

  const [approvePendingPatient] = useApprovePendingPatientMutation();
  const [assignCoachProviderToPatient, { isSuccess: isSuccessAssign }] = useAssignCoachProviderToPatientMutation();
  const [deletePatient, { isSuccess: isSuccessDelete }] = useDeleteClinicUserMutation();
  // eslint-disable-next-line no-unused-vars
  const { data: coachAlertMessage } = useGetCoachAlerLogQuery({ providerId: id });

  // eslint-disable-next-line no-unused-vars
  const { data: watchlistedPatiens, isLoading: watchlistedPatiensLoading } = useGetWatchListedPatientsQuery({ id: id });

  const watchedListArray = useSelector(((state) => state?.allPatients?.closeWatchList?.data));


  const navigateMypatientDetail = (row) => {
    navigate("/mypatients/details", { state: { patient_id: row._id } });
  };


  useEffect(() => {
    if (isSuccessAssign) {
      toast.success("Coach and provider assigned successfully!");
      refetch();
    }
  }, [isSuccessAssign]);

  useEffect(() => {
    if (isSuccessDelete) {
      toast.success("Patient deleted successfully!");
      refetch();
    }
  }, [isSuccessDelete]);

  useEffect(() => {
    if (pagination) {
      refetch();
    }
  }, [pagination]);

  const handleClear = () => {
    setTempFilter({
      registrationDateFrom: '',
      registrationDateTo: '',
      coachName: '',
      userId: '',
      diagnosis: "",
      insurance: "",
      product: "",
      userName: '',
      coachNotAssigned: false,
    });
    setFilter({
      userId: "",
      userName: "",
      coachName: "",
      diagnosis: "",
      insurance: "",
      product: "",
      registrationDateFrom: "",
      registrationDateTo: "",
      coachNotAssigned: false,
    });
  };
  useEffect(() => {
    handleClear();
  }, []);

  // (No manual refetch on search/filter change: they are query args, so RTK Query
  // fetches automatically, and serves the cache when nothing changed.)

  const onClose = () => {
    setSelectedRowId(null);
    setSelectedRow(null);
    setFormData({ coach_id: "", provider_id: "" });
    setDeleteModal(false);
    setApproveModal(false);
    setAssignModal(false);
    setMonthlyReview(false);
    setDiagnosisModal(false);
  };

  const handleFilterChange = (e) => {
    const { name, value, checked, type } = e.target;
    setTempFilter((prevState) => ({

      ...prevState,
      [name]: value,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };
  const handleDateChange = (name, date) => {
    setTempFilter((prev) => ({
      ...prev,
      [name]: date,
    }));
  };

  const handleDeleteModal = (row) => {
    setSelectedRowId(row?._id);
    setDeleteModal(true);
  };

  const handleDeleteConfirm = () => {
    if (selectedRowId) {
      deletePatient({ id: selectedRowId, actorId: id, actorType: actorType });
    }
    setDeleteModal(false);
    setSelectedRowId(null);
  };

  const handleEditModal = (row) => {
    setSelectedRowId(row);
    setEditModal(true);
  };

  const handleApproveModal = (rowId) => {
    setSelectedRowId(rowId._id);
    setSelectedRow(rowId);
    setApproveModal(true);
  };

  const handleApprovalConfirm = () => {
    if (!selectedRowId) return;
    // PUT /updateroleuser/<patient_id>
    // { actorId, actorType, approvePatient: { approval: "approved", provider_id } }
    const payload = {
      actorId: id,
      actorType: actorType,
      approvePatient: {
        approval: "approved",
        provider_id: id,
      },
    };
    approvePendingPatient({ id: selectedRowId, payload: payload })
      .unwrap()
      .then(() => {
        setApproveModal(false);
        setSelectedRowId(null);
        setSelectedRow(null);
        setApproveSuccessModal(true);
        refetch();
      })
      .catch(() => toast.error("Failed to approve patient. Please try again."));
  };

  const handleAssignModal = (row) => {
    setSelectedRowId(row?._id);
    setSelectedRow(row);
    setAssignModal(true);
  };
  const handleAssignConfirm = () => {
    // Backend format: actorId / actorType at the top level, ids inside assignCoachProvider.
    const payload = {
      actorId: id,
      actorType: actorType,
      assignCoachProvider: {
        provider_id: formData?.provider_id || selectedRow?.provider?._id || id,
        coach_id: formData?.coach_id || selectedRow?.coach?._id,
      },
    };
    assignCoachProviderToPatient({ payload, patientId: selectedRowId });
    onClose();
  };

  const handleApplyFilter = () => {
    setFilter(tempFilter);
    setPagination((prev) => ({ ...prev, currentPage: 1 }));
  };
  const handleDiagnosisModal = (row) => {
    setSelectedRowId(row);
    setDiagnosisModal(true);
  };
  const approvedColumns = columnsApproved({
    pending: currentTab === "Pending Approval",
    handleApproveModal,
    handleAssignModal,
    handleDeleteModal,
    handleDiagnosisModal,
    handleEditModal,
    handleSort,
    sortField: sortConfig.field,
    sortDirection: sortConfig.direction,
  });

  // Watchlist columns with only Name and Location
  const watchlistColumns = [
    {
      name: 'Name',
      selector: (row) => row?.last_name,
      cell: (row) => (
        <div
          className="w-100"
          style={{ cursor: 'pointer' }}
          onClick={() => navigateMypatientDetail(row)}
        >
          {[row?.first_name, row?.last_name].filter(Boolean).join(" ") || "--"}
        </div>
      ),
      sortable: true,

    },
    {
      name: 'Location',
      selector: (row) => row?.city,
      cell: (row) => {
        // Only what the backend has (city, state, country) — no hard-coded country.
        const loc = [row?.city, row?.state, row?.country].filter(Boolean).join(", ") || "--";
        return (
          <div
            className="d-flex justify-content-between align-items-center w-100"
            style={{ cursor: 'pointer' }}
            onClick={() => navigateMypatientDetail(row)}
          >
            <span>{loc}</span>
            <img src={RightArrow} alt="RightArrow" height={20} className="me-2" />
          </div>
        );
      },
      sortable: true,

    },
  ];



  const handleChangePage = (event, newPage) => {
    setPagination((prev) => ({
      ...prev,
      currentPage: newPage + 1,
    }));
  };

  const handleChangeRowsPerPage = (event) => {
    setPagination({
      rowsPerPage: parseInt(event.target.value, 10),
      currentPage: 1,
    });
  };



  const onclose = () => {
    setFilterCanvas(false);
  };

  return (
    <>
      <div className="main-container mt-4">
        <div className="d-flex justify-content-between">
          <div>
            <h6>
              <strong className="title-color">My Patients</strong>
            </h6>
          </div>
          <div className="d-flex flex-wrap align-items-center justify-content-between mx-2">
            <div className="flex-grow-1 me-3 mb-2">
              <FilterComponent
                placeholder={"Search Patient by name & email"}
                onFilter={(e) => setFilterText(e.target.value)}
                filterText={filterText}
              />
            </div>
            <div className="me-3 mb-2">
              <button
                className="btn filter-btn d-flex align-items-center"
                onClick={() => setFilterCanvas(true)}
              >
                <img loading="lazy" src={Filter} height={14} width={12.26} />
                <span className="ms-2">Filters</span>
              </button>
            </div>
            <div className="mb-2">
              <button
                type="button"
                className="add-practice flex-items-center"
                onClick={() => setAddPatientModal(true)}
              >
                <img loading="lazy" src={AddIcon} height={14} width={14} alt="" />
                <span className="ms-2">Add New</span>
              </button>
            </div>
          </div>
        </div>
      </div>
      <TabContext value={currentTab}>
        <Box>
          <TabList
            onChange={(e, value) => {
              setCurrentTab(value);
              setPagination((prev) => ({ ...prev, currentPage: 1 }));
            }}
            aria-label="My patients tabs"
          >
            <Tab label="Approved" value="Approved" />
            <Tab label="Pending Approval" value="Pending Approval" />
          </TabList>
        </Box>
      </TabContext>
      <div className=" mt-2 ">
        <ApprovedPatient
          customStyles={customStylesProvider}
          columns={approvedColumns}
          filteredItems={getPatientList?.data}
          page={pagination?.currentPage}
          rowsPerPage={pagination?.rowsPerPage}
          handleChangePage={handleChangePage}
          handleChangeRowsPerPage={handleChangeRowsPerPage}
          filteredApprovedItems={getPatientList}
          setFilterText={setFilterText}
          filterText={filterText}
          pointerShow={currentTab === "Approved"}
          handleNavigateRowClick={() => {}}
          navigateMypatientDetail={navigateMypatientDetail}
          isPatientLoading={isPatientLoading}
          handleSort={handleSort}
          sortField={sortConfig.field}
          sortDirection={sortConfig.direction}
        />
      </div>
      <div className="default-container bg-white mt-3">
        <strong className="title-color ">My Close Watchlist</strong>
        <div className="mt-3">
          <DataTable
            columns={watchlistColumns}
            data={watchedListArray}
            customStyles={customStyles}
            sortIcon={<img loading="lazy" src={Sorticon} />}
            highlightOnHover
            pointerOnHover
            onRowClicked={(row) => navigateMypatientDetail(row)}
            progressPending={watchlistedPatiensLoading}
          />

        </div>
      </div>

      <div className="default-container bg-white mt-3">
        <Accordion
          defaultExpanded={false}
          className="rounded-1 accordion-spacing"
        >
          <AccordionSummary
            className="header-reports"
            expandIcon={<ExpandMoreIcon />}
            aria-controls="coach-alerts-content"
            id="coach-alerts-header"
          >
            <Typography variant="h6" className="fw-bold text-white">
              Coach Alert Messages
            </Typography>
          </AccordionSummary>
          <AccordionDetails>
            <div className="row mt-3 p-2">
              {alertMessage?.map((msg, index) => {
                return (
                  <div key={index} className="col-12 col-sm-6 col-md-4 mb-3">
                    <div
                      className="border-2 h-100 coach-messages"
                      role="button"
                      onClick={() => setSelectedAlert(msg)}
                      style={{
                        cursor: "pointer",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        borderRadius: "8px",
                        background: "#fff"
                      }}
                    >
                      <div className="d-flex justify-content-between align-items-center pt-3">
                        <div className="outcome-card-header-cancat-orange"></div>
                        <div className="main-outcome-div">
                          <strong style={{ color: "#007E9E" }}>
                            {alertPatientName(msg)}
                          </strong>
                          <small>
                            {formatDate(msg?.createdAt, "MM/dd/yyyy hh:mm a")}
                          </small>
                        </div>
                      </div>
                      <div>
                        <p className="mt-1 mb-0 ps-3" style={{ fontSize: "14px" }}>
                          {msg?.message}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </AccordionDetails>
        </Accordion>
      </div>

      {/* Coach Alert detail: bottom sheet (Figma: "Coach Alert_ Jon Smith") */}
      <COffcanvas
        className="ps-3 pe-3 pb-2 offcanvas_add_user_auto"
        placement="bottom"
        visible={!!selectedAlert}
        onHide={() => setSelectedAlert(null)}
      >
        <div className="d-flex justify-content-center pt-3">
          <span
            aria-hidden="true"
            style={{ width: 64, height: 8, borderRadius: 8, backgroundColor: "#D6D8E7" }}
          />
        </div>
        <COffcanvasHeader className="pb-2">
          <COffcanvasTitle className="text-black fw-semibold">Coach Alert</COffcanvasTitle>
          <CCloseButton className="text-reset modal-close-cross" onClick={() => setSelectedAlert(null)} />
        </COffcanvasHeader>
        <COffcanvasBody className="pt-0 pb-5" style={{ minHeight: 180 }}>
          <div
            className="d-flex justify-content-between align-items-center pb-2 mb-3"
            style={{ borderBottom: "1px solid #F1F1F4" }}
          >
            <strong className="text-black" style={{ fontSize: 14 }}>
              Patient: {alertPatientName(selectedAlert)}
            </strong>
            <small style={{ fontSize: 12, color: "#4F4F4F" }}>
              {formatDate(selectedAlert?.createdAt, "MM/dd/yyyy hh:mm a")}
            </small>
          </div>
          <p className="mb-0" style={{ fontSize: 14, lineHeight: "21px", color: "#4F4F4F", whiteSpace: "pre-wrap" }}>
            {selectedAlert?.message}
          </p>
        </COffcanvasBody>
      </COffcanvas>

      <>
        <FilterCanvas
          showProduct
          visible={filterCanvas}
          setVisible={setFilterCanvas}
          handleDateChange={handleDateChange}
          filter={filter}
          setFilter={setFilter}
          handleApplyFilter={handleApplyFilter}
          handleInputChange={handleFilterChange}
          handleCheckboxChange={handleFilterChange}
          coachList={coachList}
          tempFilter={tempFilter}
          handleClear={handleClear}
          getPatientList={getPatientList}
          onclose={onclose}
        />
      </>
      <ApproveModal
        selectedRowId={selectedRowId}
        approveModal={approveModal}
        onConfirm={handleApprovalConfirm}
        content={"Do you really want to Approve this Patient?"}
        onClose={onClose}
        simpleConfirm
      />
      {/* Own close handler: CoreUI's CModal fires onClose whenever it hides, so the shared
          onClose would run when the Approve modal hides and immediately close this one too. */}
      <ApprovelConfirmationModal
        confirmationModal={approveSuccessModal}
        content={"The Patient Was Approved Successfully."}
        onClose={() => setApproveSuccessModal(false)}
      />
      <AssignModal
        onClose={onClose}
        onConfirm={handleAssignConfirm}
        assignModal={assignModal}
        setFormData={setFormData}
        formData={formData}
        selectedRow={selectedRow}
        selectedRowClinicId={selectedRow?.clinic_id}
        coachFirst
      />
      <PatientEdit
        selectedRowId={selectedRowId}
        editModal={editModal}
        setEditModal={setEditModal}
        onclose={onClose}
        refetch={refetch}
      />
      <DeleteModal
        onClose={onClose}
        onConfirm={handleDeleteConfirm}
        deleteModal={deleteModal}
        content="Do you really want to Delete this Patient?"
      />
      <DiagnosisModal
        onClose={onClose}
        diagnosisModal={diagnosisModal}
        selectedRowId={selectedRowId}
      />
      <MonthlyReview
        monthlyReview={monthlyReview}
        onClose={onClose}
      />
      <AddPatient
        visible={addPatientModal}
        setVisible={setAddPatientModal}
        refetch={refetch}
        onAdded={(res) => {
          // Show the new patient: clear the search and open the tab it lands in.
          // New patients are pending unless the response says they're approved.
          const newPatient = res?.data?.user || res?.data || res?.user || {};
          const approved = newPatient?.isApproved === true || newPatient?.isApproved === "true";
          setFilterText("");
          setPagination((prev) => ({ ...prev, currentPage: 1 }));
          setCurrentTab(approved ? "Approved" : "Pending Approval");
        }}
      />
    </>
  );
};

export default MyPatients;