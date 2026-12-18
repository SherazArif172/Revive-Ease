import { CModal, CModalBody } from "@coreui/react";
import React, { useEffect, useState } from "react";
import DataTable from "../../../../Components/DataTable/DataTable";
import Sorticon from "../../../../assets/icons/sort.png";
import DatePicker from "react-datepicker";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  useGetBillingAssignedCptQuery,
  useMarkSessionsReadyToBillMutation,
  useUpdateStatusMutation,
} from "../../../../redux/apis/billing_api";
import { formatDate } from "../../../../utils/dateUtils";
import Edit from "../../../../assets/icons/edit.png";
import BlockKeyboardInput from "../../../../utils/BlockKeyboardInput";
import ConfirmPopup from "../../../../Components/Modal/ConfirmPopup";
import { toast } from "react-toastify";
import "./Billing.scss";

// [filter key, label, dot class] — Figma: All / Pending / Ready to Bill / Billed / Canceled
const STATUS_TABS = [
  ["All", "All", null],
  ["Pending", "Pending", "pending"],
  ["Ready to Bill", "Ready to Bill", "ready"],
  ["BilledOrPayment", "Billed", "billed"],
  ["Cancelled", "Canceled", "canceled"],
];

const BILLING_TABLE_STYLES = {
  headRow: { style: { backgroundColor: "#007E9E", minHeight: "52px", borderBottom: "none", paddingLeft: "16px" } },
  headCells: {
    style: {
      color: "#fff",
      fontFamily: "Montserrat, sans-serif",
      fontSize: "14px",
      fontWeight: 500,
      padding: "14px 12px",
      borderRight: "0.5px solid #fff",
    },
  },
  rows: {
    style: {
      minHeight: "54px",
      paddingLeft: "16px",
      color: "#626262",
      fontFamily: "Montserrat, sans-serif",
      fontSize: "14px",
      fontWeight: 500,
      "&:not(:last-of-type)": { borderBottom: "1px solid #e4e4e4" },
    },
  },
  cells: { style: { padding: "16px 12px" } },
};

const Billing = ({ patientId, showViewOnly, coachIfExist }) => {
  const isCallLogAdd = useSelector((state) => state?.allBilling?.addCallLog);
  const pauseTimer = useSelector((state) => state?.allCoach?.isPausePlay);
  const coach_id = useSelector((state) => state?.user?.id);
  const userType = useSelector((state) => state?.user?.userType);
  const passCoachId = coachIfExist ? coachIfExist : coach_id;
  const canEditBill = userType === "coach";
  const navigate = useNavigate();
  const [selectedStatus, setSelectedStatus] = useState("All");
  // Selected rows -> "Ready for Billing" (Pending rows) or "Mark as Billed" (Ready to Bill rows).
  const [selectedBills, setSelectedBills] = useState([]);
  const [clearSelection, setClearSelection] = useState(false);
  const [readyStep, setReadyStep] = useState(null); // null | "confirm" | "success"
  const [billedOpen, setBilledOpen] = useState(false);
  const [billedDate, setBilledDate] = useState(new Date());
  const [markReady, { isLoading: markingReady }] = useMarkSessionsReadyToBillMutation();
  const [updateStatus, { isLoading: markingBilled }] = useUpdateStatusMutation();

  const queryParams = { patient_id: patientId, coach_id: passCoachId };

  // eslint-disable-next-line no-unused-vars
  const { data: billData, refetch, isLoading } = useGetBillingAssignedCptQuery(queryParams, { refetchOnMountOrArgChange: true });
  const billingData = useSelector((state) => state?.allBilling?.allCallLogs);
  useEffect(() => {
    if (patientId) {
      refetch();
    }
  }, [patientId, refetch]);

  useEffect(() => {
    if (pauseTimer === false || isCallLogAdd === true) {
      const timer = setTimeout(() => {
        refetch();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [pauseTimer, isCallLogAdd, refetch]);

  // Figma columns: Billing ID (status dot + id), Hours, Last Active On.
  const totalSeconds = (row) =>
    (Number(row?.total_monitoring_time) || 0) + (Number(row?.total_calling_time) || 0) + (Number(row?.total_additional_time) || 0);
  const formatHours = (sec) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    return m ? `${h} Hr ${m} Min` : `${h} Hr`;
  };

  const columns = [
    {
      name: "Billing ID",
      selector: (row) => row?.invoiceNumber || "Unbilled",
      cell: (row) => {
        const isUnbilled = !row?.invoiceNumber;
        return (
          <div
            className="bl-id"
            onClick={isUnbilled ? undefined : (e) => navigateUserDetail(e, row)}
            style={{ cursor: isUnbilled ? "default" : "pointer" }}
            title={row?.status}
          >
            <span className={`bl-dot ${getStatusColor(row?.status)}`} />
            {row?.invoiceNumber || "Unbilled"}
          </div>
        );
      },
      sortable: true,
    },
    { name: "Hours", selector: totalSeconds, format: (row) => formatHours(totalSeconds(row)), sortable: true },
    {
      name: "Last Active On",
      selector: (row) => row?.updatedAt || "",
      // Figma: "12/08/2023, 01:30 Am"
      format: (row) =>
        row?.updatedAt ? formatDate(row.updatedAt, "MM/dd/yyyy, hh:mm a").replace(/([AP])M$/, (_, x) => `${x}m`) : "--",
      sortable: true,
    },
  ];

  const getStatusColor = (status) => {
    switch (status) {
      case "Pending":
        return "pending";
      case "Ready to Bill":
        return "ready";
      case "Billed":
      case "Payment Received":
        return "billed";
      case "Cancelled":
        return "canceled";
      default:
        return "default";
    }
  };

  const navigateUserDetail = (e, row) => {
    e.preventDefault();
    navigate("/bill-status", {
      state: {
        ...row,
        coachModule: true
      }
    });
  };

  const handleEditClick = (data) => {
    navigate("/edit-billing", { state: data?._id });
  };

  const billingRows = billingData?.billingList || [];
  const allPending = selectedBills.length > 0 && selectedBills.every((b) => b?.status === "Pending");
  const allReady = selectedBills.length > 0 && selectedBills.every((b) => b?.status === "Ready to Bill");
  const resetSelection = () => {
    setSelectedBills([]);
    setClearSelection((v) => !v);
  };

  // One Figma button: "Ready for Billing" for Pending rows, "Mark as Billed" for Ready to Bill rows.
  const handleActionClick = () => {
    if (allReady) {
      setBilledDate(new Date());
      setBilledOpen(true);
    } else if (allPending) {
      setReadyStep("confirm");
    } else if (!selectedBills.length) {
      toast.info("Select pending items to mark ready, or ready items to mark billed.");
    } else {
      toast.info("Select only Pending items, or only Ready to Bill items.");
    }
  };

  const handleReadyConfirm = async () => {
    try {
      await markReady({ sessionIds: selectedBills.map((b) => b?._id), actorId: coach_id, actorType: userType }).unwrap();
      setReadyStep("success");
      refetch();
    } catch {
      setReadyStep(null); // the API layer shows the error toast
    }
  };

  const handleReadyClose = () => {
    setReadyStep(null);
    resetSelection();
  };

  const handleMarkBilled = async () => {
    try {
      await updateStatus({
        status: "Billed",
        // One bill -> billing_id, several -> billing_ids (backend accepts both).
        ...(selectedBills.length === 1
          ? { billing_id: selectedBills[0]?._id }
          : { billing_ids: selectedBills.map((b) => b?._id) }),
        billed_date: formatDate(billedDate, "yyyy-MM-dd"),
        actorId: coach_id,
        actorType: userType,
      }).unwrap();
      setBilledOpen(false);
      resetSelection();
      refetch();
    } catch {
      // the API layer shows the error toast
    }
  };

  const filteredData = billingRows.filter((session) => {
    if (selectedStatus === "All") return true;
    if (selectedStatus === "BilledOrPayment") {
      return session?.status === "Billed" || session?.status === "Payment Received";
    }
    return session?.status === selectedStatus;
  });

  return (
    <>
      <div className="bl">
        <div className="bl-bar">
          <div className="bl-tabs">
            {STATUS_TABS.map(([key, label, dot]) => (
              <button
                key={key}
                type="button"
                className={selectedStatus === key ? "active" : ""}
                onClick={() => setSelectedStatus(key)}
              >
                {dot && <span className={`bl-dot ${dot}`} />}
                {label}
              </button>
            ))}
          </div>
          {!showViewOnly && canEditBill && (
            <button
              type="button"
              className="bl-btn fill"
              disabled={markingReady || markingBilled}
              onClick={handleActionClick}
            >
              {allReady ? "Mark as Billed" : "Ready for Billing"}
            </button>
          )}
        </div>
        <div className="bl-table">
          <DataTable
            columns={columns}
            data={filteredData}
            customStyles={BILLING_TABLE_STYLES}
            progressPending={isLoading}
            responsive={true}
            sortIcon={<img loading="lazy" src={Sorticon} />}
            selectableRows={canEditBill && !showViewOnly}
            // Virtual rows (_id null, not saved yet) can't be marked.
            selectableRowDisabled={(row) => !row?._id || (row?.status !== "Pending" && row?.status !== "Ready to Bill")}
            onSelectedRowsChange={({ selectedRows }) => setSelectedBills(selectedRows)}
            clearSelectedRows={clearSelection}
            expandableRows
            expandableRowDisabled={(row) => row?.status !== "Cancelled"}  // Only allow expanding for "Cancelled" status
            expandableRowsComponent={({ data }) => {
              // Only show expandable content for Cancelled status
              if (data?.status !== "Cancelled") {
                return null; // Return null to hide the expandable content
              }

              return (
                <div className="mt-2 ms-5 p-2">
                  <p className="text-muted fw-medium mb-0">
                    <div className="d-flex justify-content-between">
                      <div>
                        {data?.cancellation_remark ? (
                          <>
                            <span className="fw-bold text-danger">Cancellation Remark:</span>{" "}
                            {data.cancellation_remark}
                          </>
                        ) : (
                          <span className="text-muted">No cancellation remark available</span>
                        )}
                      </div>
                      {canEditBill && (
                        <div className="pe-5">
                          <button
                            className="btn btn-link"
                            onClick={() => handleEditClick(data)}
                          >
                            <img loading="lazy" src={Edit} alt="Edit" /> Edit
                          </button>
                        </div>
                      )}
                    </div>
                  </p>
                </div>
              );
            }}
          />

        </div>
      </div>
      {/* Figma "Billing": mark the selected Ready to Bill items as billed on a date. */}
      <CModal alignment="center" visible={billedOpen} onClose={() => setBilledOpen(false)} className="bl-modal">
        <CModalBody>
          <h5 className="bl-modal-title">Billing</h5>
          <p className="bl-modal-text">You are about to mark the selected billing as billed.</p>
          <label className="bl-modal-label">Date</label>
          <div className="bl-modal-date">
            <DatePicker
              selected={billedDate}
              onChange={(d) => d && setBilledDate(d)}
              dateFormat="MM/dd/yyyy"
              maxDate={new Date()}
              customInput={<BlockKeyboardInput />}
            />
            <svg width="16" height="16" viewBox="0 0 24 24" fill="#007E9E" aria-hidden="true">
              <path d="M7 2h2v2h6V2h2v2h3a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3V2Zm12 8H5v9h14v-9Z" />
            </svg>
          </div>
          <div className="bl-modal-actions">
            <button type="button" className="bl-btn fill" disabled={markingBilled} onClick={handleMarkBilled}>
              Mark as Billed
            </button>
            <button type="button" className="bl-btn outline" onClick={() => setBilledOpen(false)}>
              Cancel
            </button>
          </div>
        </CModalBody>
      </CModal>
      <ConfirmPopup
        visible={readyStep === "confirm"}
        variant="orange"
        message="Mark the selected Items as ready for billing?"
        onCancel={() => setReadyStep(null)}
        onConfirm={handleReadyConfirm}
      />
      <ConfirmPopup
        visible={readyStep === "success"}
        mode="success"
        variant="orange"
        message="Selected items were successfully marked as ready for billing."
        onCancel={handleReadyClose}
      />
    </>
  );
};

export default Billing;