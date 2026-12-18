import React, { useEffect, useState } from "react";
import {
  CCloseButton,
  CDropdown,
  CDropdownItem,
  CDropdownMenu,
  CDropdownToggle,
  CModal,
  CModalBody,
  COffcanvas,
  COffcanvasBody,
  COffcanvasHeader,
  COffcanvasTitle,
} from "@coreui/react";
import DatePicker from "react-datepicker";
import FilterComponent from "../../../../utils/FilterComponent";
import Qaz from "../../../../assets/icons/Qaz.png";
// import Fill from "../../../../assets/icons/Fill.png";
import userimg from "../../../../assets/icons/User.png";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEllipsisVertical } from "@fortawesome/free-solid-svg-icons";
import CalendarIcon from "../../../../assets/icons/calendar-new.png";
import FilterIcon from "../../../../assets/icons/Fill.png";
import "./RtmDashboard.scss";
import {
  useGetAllSessionQuery,
  useGetRTMbillingQuery,
  useSubmitRtmForBillingMutation,
  useDeleteRtmBillingMutation,
} from "../../../../redux/apis/billing_api";
import { formatDate } from "../../../../utils/dateUtils";
import BlockKeyboardInput from "../../../../utils/BlockKeyboardInput";
import { TableSkeleton } from "../../../../Components/Skeletons/Skeletons";

// Seconds -> "30hrs", "1hr 20m", "40m" (Figma shows hours in teal).
const hoursLabel = (seconds) => {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  if (!h) return `${m}m`;
  return `${h}${h === 1 ? "hr" : "hrs"}${m ? ` ${m}m` : ""}`;
};

// Provider shown in "List of patient" (backend sends provider_name; fall back to a populated provider).
const providerName = (b) => {
  if (b?.provider_name) return b.provider_name;
  const p = b?.provider_id || b?.patient_id?.provider_id;
  return p && typeof p === "object" ? `${p.first_name ?? ""} ${p.last_name ?? ""}`.trim() || "--" : "--";
};

// Billing record id (some rows come back without one: nothing to edit/delete yet).
const billingIdOf = (b) => b?._id ?? b?.billing_id ?? null;

const RtmDashboard = () => {
  const navigate = useNavigate();
  const actorType = useSelector((state) => state?.user?.userType);
  const actorId = useSelector((state) => state?.user?.id);
  const [filterOpen, setFilterOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState("");
  const [submitOpen, setSubmitOpen] = useState(false);
  const [submitDone, setSubmitDone] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [submitRtm, { isLoading: submitting }] = useSubmitRtmForBillingMutation();
  const [deleteRtm, { isLoading: deleting }] = useDeleteRtmBillingMutation();


  const [createCanva, setCreateCanva] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  // const actorType = useSelector((state) => state?.user?.userType);
  // const actorId = useSelector((state) => state?.user?.id);
  const coachId = useSelector((state) => state?.user?.id);
  const rtmData = useSelector((state) => state?.allBilling?.getRTMBilling);
  const [selectedBilling, setSelectedBilling] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [sortOption, setSortOption] = useState("most_recent");
  const [dateRange, setDateRange] = useState({
    startDate: null,
    endDate: null,
  });

  const patientSessions = useSelector((state) =>
    state?.allBilling?.allSession?.sessions?.length > 0
      ? state.allBilling.allSession?.sessions
      : []
  );

  // eslint-disable-next-line no-unused-vars
  const { data,
    isLoading: loading,
    isError,
    refetch,
  } = useGetRTMbillingQuery(
    {
      coach_id: coachId,
      searchText: searchText,
      sortOption: sortOption,
      fromDate: dateRange?.startDate ? formatDate(dateRange.startDate, "yyyy-MM-dd") : undefined,
      toDate: dateRange?.endDate ? formatDate(dateRange.endDate, "yyyy-MM-dd") : undefined,
    },
    { skip: !coachId }
  );

  // eslint-disable-next-line no-unused-vars
  const { data: allBillingSessions, refetch: allBillingSessionsRefetch } =
    useGetAllSessionQuery(
      {
        patient_id: selectedBilling?.patient_id?._id,
      },
      { skip: !selectedBilling?.patient_id?._id }
    );

  useEffect(() => {
    if (searchText?.length > -1 || dateRange || sortOption.length > -1) {
      refetch();
    }
  }, [searchText, dateRange, sortOption]);

  useEffect(() => {
    if (selectedBilling) {
      allBillingSessionsRefetch();
    }
  }, [selectedBilling]);

  const statusCounts = {
    "Ready to Bill": rtmData?.count?.readyToBill,
    Pending: rtmData?.count?.pending,
    Billed: rtmData?.count?.billed,
  };

  const statusOptions = [
    { label: "Ready to Bill", value: "Ready to Bill", color: "#008764" },
    { label: "Pending", value: "Pending", color: "#e77400" },
    { label: "Billed", value: "Billed", color: "#929292" },
  ];

  const formatTime = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(
      2,
      "0"
    )}:${String(s).padStart(2, "0")}`;
  };

  const openDetailsModal = (billing) => {
    setSelectedBilling(billing);
    setCreateCanva(true);
  };

  const handleSearch = (e) => {
    setSearchText(e.target.value);
  };

  const handleDateChange = (selectedDateRange) => {
    const [start, end] = selectedDateRange;
    setDateRange({
      startDate: start,
      endDate: end,
    });
  };

  const handleSortChange = (option) => {
    setSortOption(option);
    setIsDropdownOpen(false);
  };

  const toggleDropdown = () => {
    setIsDropdownOpen((prev) => !prev);
  };

  const onClose = () => {
    setCreateCanva(false);
  };

  const capitalizeFirst = (s = "") => {
    return s ? s.charAt(0).toUpperCase() : "";
  };

  const sortLabels = { most_recent: "Most Recent", "A-Z": "A-Z", "Z-A": "Z-A" };
  const visibleRows = (rtmData?.data || []).filter((b) => !statusFilter || b?.status === statusFilter);
  // Figma "Submit for billing" list = every Pending record.
  const pendingRows = (rtmData?.data || []).filter((b) => b?.status === "Pending");
  const pendingSeconds = pendingRows.reduce((t, b) => t + (Number(b?.overall_total_time_spent) || 0), 0);

  const submitForBilling = async () => {
    try {
      await submitRtm({
        status: "Ready to Bill",
        billing_ids: pendingRows.map(billingIdOf).filter(Boolean),
        actorId,
        actorType,
      }).unwrap();
      setSubmitOpen(false);
      setSubmitDone(true);
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || "Couldn't submit for billing");
    }
  };

  const deleteBilling = async () => {
    try {
      const billingId = billingIdOf(confirmDelete);
      if (!billingId) {
        toast.error("This patient has no billing record yet.");
        setConfirmDelete(null);
        return;
      }
      await deleteRtm({ billing_id: billingId, actorId, actorType }).unwrap();
      toast.success("Billing deleted");
      setConfirmDelete(null);
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || "Couldn't delete the billing");
    }
  };

  return (
    <div className="rtm">
      <div className="rtm-head">
        <h5 className="rtm-title">RTM Dashboard</h5>
        <div className="rtm-range">
          <label>Date Range *</label>
          <div className="rtm-range-input">
            <DatePicker
              customInput={<BlockKeyboardInput />}
              className="form-control"
              placeholderText="MM/DD/YYYY - MM/DD/YYYY"
              dateFormat="MM/dd/yyyy"
              selectsRange
              startDate={dateRange?.startDate}
              endDate={dateRange?.endDate}
              onChange={handleDateChange}
              maxDate={new Date()}
            />
            <img src={CalendarIcon} alt="" />
          </div>
        </div>
      </div>

      <div className="rtm-stats">
        {statusOptions.map(({ label, value, color }) => (
          <div key={value} className="rtm-stat" style={{ background: color }}>
            <span>{label}</span>
            <strong>{statusCounts[value] ?? 0}</strong>
          </div>
        ))}
      </div>

      <div className="rtm-tools">
        <FilterComponent filterText={searchText} onFilter={handleSearch} placeholder="Search" />
        <div className="rtm-pop-wrap">
          <button type="button" className="rtm-tool" onClick={toggleDropdown}>
            Sortby <img src={Qaz} alt="" width={14} height={14} />
          </button>
          {isDropdownOpen && (
            <div className="rtm-pop">
              {Object.entries(sortLabels).map(([key, label]) => (
                <button key={key} type="button" className={sortOption === key ? "on" : ""} onClick={() => handleSortChange(key)}>
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="rtm-pop-wrap">
          <button type="button" className="rtm-tool" onClick={() => setFilterOpen((o) => !o)}>
            <img src={FilterIcon} alt="" width={12} height={14} /> Filters
          </button>
          {filterOpen && (
            <div className="rtm-pop">
              {[["", "All"], ...statusOptions.map((o) => [o.value, o.label])].map(([v, l]) => (
                <button key={l} type="button" className={statusFilter === v ? "on" : ""} onClick={() => { setStatusFilter(v); setFilterOpen(false); }}>
                  {l}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="rtm-box">
        {loading ? (
          <TableSkeleton columns={5} rows={4} />
        ) : isError ? (
          <p className="noDataFound text-center py-4">Error fetching data.</p>
        ) : visibleRows.length === 0 ? (
          <p className="noDataFound text-center py-4">No data found.</p>
        ) : (
          <div className="rtm-grid">
            {visibleRows.map((billing, index) => {
              const color = statusOptions.find((o) => o.value === billing?.status)?.color || "#e77400";
              const name = `${billing?.patient_id?.first_name ?? ""} ${billing?.patient_id?.last_name ?? ""}`.trim();
              const date = billing.status === "Pending" ? billing.createdAt : billing.billed_at;
              return (
                <div key={billingIdOf(billing) || index} className="rtm-card" onClick={() => openDetailsModal(billing)}>
                  <i style={{ background: color }} />
                  <img src={userimg} alt="" className="rtm-card-user" />
                  <span className="rtm-card-name" title={name}>{name || "--"}</span>
                  <span className="rtm-card-hrs">{hoursLabel(billing?.overall_total_time_spent)}</span>
                  <span className="rtm-card-date">{date ? formatDate(date, "MM/dd/yyyy") : "--"}</span>
                  <div onClick={(e) => e.stopPropagation()}>
                    <CDropdown variant="" direction="dropstart">
                      <CDropdownToggle caret={false} className="rtm-more" aria-label="More actions">
                        <FontAwesomeIcon icon={faEllipsisVertical} />
                      </CDropdownToggle>
                      <CDropdownMenu className="rtm-menu">
                        <CDropdownItem onClick={() => setSubmitOpen(true)}>Submit for billing</CDropdownItem>
                        {/* Edit / Delete need a billing record */}
                        <CDropdownItem
                          disabled={!billingIdOf(billing)}
                          onClick={() =>
                            navigate("/edit-billing", { state: { patientId: billing?.patient_id?._id, billingId: billingIdOf(billing) } })
                          }
                        >
                          Edit
                        </CDropdownItem>
                        {/* Backend: only unbilled records can be deleted */}
                        <CDropdownItem
                          disabled={!billingIdOf(billing) || billing?.status === "Billed"}
                          onClick={() => setConfirmDelete(billing)}
                        >
                          Delete
                        </CDropdownItem>
                      </CDropdownMenu>
                    </CDropdown>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Figma "Submit for billing" (List of patient) */}
      <CModal alignment="center" size="lg" visible={submitOpen} onClose={() => setSubmitOpen(false)} className="rtm-modal">
        <CModalBody>
          <h6 className="rtm-modal-title">List of patient</h6>
          <div className="rtm-table">
            <div className="rtm-tr rtm-th">
              <span>Patient Name</span>
              <span>Provider</span>
              <span>Time Spent</span>
            </div>
            {pendingRows.length ? (
              pendingRows.map((b) => (
                <div key={billingIdOf(b) || b?.patient_id?._id} className="rtm-tr">
                  <span>{`${b?.patient_id?.first_name ?? ""} ${b?.patient_id?.last_name ?? ""}`.trim() || "--"}</span>
                  <span>{providerName(b)}</span>
                  <span>{Math.round((Number(b?.overall_total_time_spent) || 0) / 60)} Mins</span>
                </div>
              ))
            ) : (
              <p className="noDataFound text-center py-3 m-0">No pending patients.</p>
            )}
          </div>
          <div className="rtm-total">
            Total Time Spent :&nbsp; {Math.round(pendingSeconds / 60)} minutes
          </div>
          <div className="rtm-modal-actions">
            <button type="button" className="rtm-btn outline" onClick={() => setSubmitOpen(false)}>Cancel</button>
            <button type="button" className="rtm-btn fill" disabled={!pendingRows.length || submitting} onClick={submitForBilling}>
              Submit for billing
            </button>
          </div>
        </CModalBody>
      </CModal>

      {/* Figma "Ready for Billing" success */}
      <CModal alignment="center" visible={submitDone} onClose={() => setSubmitDone(false)} className="rtm-modal rtm-modal-sm">
        <CModalBody className="text-center">
          <p className="rtm-msg">Selected items were successfully marked as ready for billing.</p>
          <button type="button" className="rtm-btn outline wide" onClick={() => setSubmitDone(false)}>Close</button>
        </CModalBody>
      </CModal>

      <CModal alignment="center" visible={!!confirmDelete} onClose={() => setConfirmDelete(null)} className="rtm-modal rtm-modal-sm">
        <CModalBody className="text-center">
          <p className="rtm-msg">Delete this billing record?</p>
          <div className="rtm-modal-actions justify-content-center">
            <button type="button" className="rtm-btn outline" onClick={() => setConfirmDelete(null)}>Cancel</button>
            <button type="button" className="rtm-btn fill" disabled={deleting} onClick={deleteBilling}>Delete</button>
          </div>
        </CModalBody>
      </CModal>

      <COffcanvas
        className="ps-3 pe-3 default_offcanvas_add"
        backdrop="static"
        placement="bottom"
        visible={createCanva}
        onHide={() => onClose()}
        style={{ height: "auto" }}
      >
        <COffcanvasHeader>
          <COffcanvasTitle className="pt-4">Billing Details</COffcanvasTitle>
          <CCloseButton
            className="text-reset modal-close-cross"
            onClick={() => setCreateCanva(false)}
          />
        </COffcanvasHeader>

        <COffcanvasBody style={{ overflowX: "hidden" }}>
          {selectedBilling && (
            <div className="container-fluid">
              <div className="mb-3">
                <h6>
                  <b>Patient Name:</b>{" "}
                  {`${selectedBilling?.patient_id?.first_name ?? ""} ${capitalizeFirst(
                      selectedBilling?.patient_id?.middle_name
                    )} ${selectedBilling?.patient_id?.last_name ?? ""}`.trim()}
                </h6>
                {selectedBilling.billing_month ? (
                  <h6>
                    <b>Billing Month:</b>{" "}
                    {formatDate(
                      selectedBilling?.billing_month,
                      "MMMM yyyy"
                    )}
                  </h6>
                ) : null}
                {selectedBilling?.billed_at ? (
                  <h6>
                    <b>Billing On:</b>{" "}
                    {formatDate(selectedBilling?.billed_at, "MMMM yyyy")}
                  </h6>
                ) : null}

                <h6>
                  <b>Status:</b>{" "}
                  <span
                    style={{
                      color: statusOptions?.find(
                        (opt) => opt?.value === selectedBilling?.status
                      )?.color,
                    }}
                  >
                    {selectedBilling?.status}
                  </span>
                </h6>
                {selectedBilling?.status === "Ready to Bill" ? (
                  <>
                    {patientSessions.map((session, index) => (
                      <div className="mt-4" key={index}>
                        <div className="row align-items-end">
                          <div className="col">
                            <p>
                              <b>Monitoring Time:</b>
                            </p>

                            <p>
                              {formatDate(session?.date, "MM/dd/yyyy")}
                            </p>
                          </div>
                          <div className="col">
                            <p>
                              <b>Monitoring Time:</b>
                            </p>
                            <p>{formatTime(session?.total_time)}</p>
                          </div>
                          <div className="col">
                            <p>
                              <b>Calling Time:</b>
                            </p>
                            <p>{formatTime(session?.call_time)}</p>
                          </div>
                          <div className="col">
                            <p>
                              <b>Additional Time:</b>
                            </p>
                            <p>{formatTime(session?.additional_time)}</p>
                          </div>
                          <div className="col">
                            <p>
                              <b>Total Time</b>
                            </p>
                            <p>
                              {Math.floor(session?.total_hours / 60) + " Minutes"}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </>
                ) : (
                  <div className="mt-4">
                    <div className="row">
                      <div className="col">
                        <p>
                          <b>Monitoring Time:</b>
                        </p>
                        <p>
                          {formatTime(selectedBilling?.total_monitoring_time)}
                        </p>
                      </div>
                      <div className="col">
                        <p>
                          <b>Calling Time:</b>
                        </p>
                        <p>{formatTime(selectedBilling?.total_calling_time)}</p>
                      </div>
                      <div className="col">
                        <p>
                          <b>Additional Time:</b>
                        </p>
                        <p>
                          {formatTime(selectedBilling?.total_additional_time)}
                        </p>
                      </div>
                      <div className="col">
                        <p>
                          <b>Total Time</b>
                        </p>
                        <p>
                          {Math.floor(
                            (selectedBilling?.overall_total_time_spent || 0) / 60
                          ) + " Minutes"}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </COffcanvasBody>
      </COffcanvas>
    </div>
  );
};

export default RtmDashboard;
