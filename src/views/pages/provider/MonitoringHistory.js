import React, { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
  CModalFooter,
  CDropdown,
  CDropdownItem,
  CDropdownMenu,
  CDropdownToggle,
  CModal,
  CModalBody,
  CModalHeader,
  CModalTitle,
} from "@coreui/react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEllipsis } from "@fortawesome/free-solid-svg-icons";
import DataTable from "../../../Components/DataTable/DataTable";
import Sorticon from "../../../assets/icons/sort.png";
import { customStylesMonitoringHistory } from "../../../Components/DataTable/CustomStyle";
import { formatDate } from "../../../utils/dateUtils";
import DeleteModal from "../../../Components/Modal/DeleteModal";
import Edit from "../../../assets/icons/edit.png";
import DeleteIcon from "../../../assets/icons/trash-2.png";
import { useUpdateCheckInMutation, useDeleteCheckInMutation } from "../../../redux/apis/allPatient_api";

// Monitoring History (Figma: Comment | Created On | Status | Action) built from the patient's
// daily check-ins: GET /getpateintdetails/:id -> patientData.monitoring_history.check_ins.data[]
// (newest first, up to 365) = { submitted_at, createdAt, tracker: { ... }, notes?, status? }.

// Readable label for a tracker path: "migraine.intensity" -> "Migraine Intensity".
const LABELS = { moodStress: "Mood/Stress", workLife: "Work/Life" };
const toLabel = (path) =>
  path
    .split(".")
    .map(
      (part) =>
        LABELS[part] ||
        part
          .replace(/_/g, " ")
          .replace(/([a-z])([A-Z])/g, "$1 $2")
          .replace(/\b\w/g, (c) => c.toUpperCase())
    )
    .join(" ");

// Flatten the tracker object into [label, value] pairs.
const trackerEntries = (obj, prefix = "") => {
  if (!obj || typeof obj !== "object") return [];
  return Object.entries(obj).flatMap(([k, v]) => {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) return trackerEntries(v, path);
    return [[toLabel(path), v]];
  });
};
// Flatten the tracker object into { path, label, value } for the edit form.
const trackerFields = (obj, prefix = "") => {
  if (!obj || typeof obj !== "object") return [];
  return Object.entries(obj).flatMap(([k, v]) => {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) return trackerFields(v, path);
    return [{ path, label: toLabel(path), value: v }];
  });
};
const setPath = (obj, path, value) => {
  const keys = path.split(".");
  const out = { ...(obj || {}) };
  let cur = out;
  keys.slice(0, -1).forEach((k) => {
    cur[k] = { ...(cur[k] || {}) };
    cur = cur[k];
  });
  cur[keys[keys.length - 1]] = value;
  return out;
};
const show = (v) => {
  if (v === null || v === undefined || v === "") return "--";
  if (Array.isArray(v)) return v.length ? v.join(", ") : "--";
  if (typeof v === "boolean") return v ? "Yes" : "No";
  return String(v);
};

const checkInDate = (row) => row?.submitted_at || row?.createdAt;
const checkInNote = (row) => {
  const note = row?.notes ?? row?.note ?? row?.comment ?? row?.description;
  return typeof note === "string" && note.trim() ? note.trim() : "";
};

// Comment = the check-in's own note when the backend sends one, else a summary of its tracker values.
const checkInComment = (row) => {
  const note = checkInNote(row);
  if (note) return note;
  const parts = trackerEntries(row?.tracker)
    .filter(([, v]) => v !== null && v !== undefined && v !== "")
    .map(([label, v]) => `${label}: ${show(v)}`);
  return parts.length ? parts.join(" · ") : "--";
};

// Status only when the backend sends it (status string or is_active flag).
const checkInStatus = (row) => {
  if (typeof row?.status === "string" && row.status.trim()) {
    const active = /^active$/i.test(row.status.trim());
    return { label: active ? "Active" : row.status.trim(), active };
  }
  if (typeof row?.is_active === "boolean") {
    return { label: row.is_active ? "Active" : "In-active", active: row.is_active };
  }
  return null;
};

const MonitoringHistory = ({ isLoadingPatientData, messageData, patientId, refetch }) => {
  const [viewRow, setViewRow] = useState(null);
  const [editRow, setEditRow] = useState(null);
  const [editForm, setEditForm] = useState({ tracker: {}, status: "", notes: "" });
  const [deleteRow, setDeleteRow] = useState(null);
  const actorId = useSelector((state) => state?.user?.id);
  const actorType = useSelector((state) => state?.user?.userType);
  const [updateCheckIn, { isLoading: saving }] = useUpdateCheckInMutation();
  const [deleteCheckIn, { isLoading: deleting }] = useDeleteCheckInMutation();

  const openEdit = (row) => {
    const s = checkInStatus(row);
    setEditForm({
      tracker: row?.tracker || {},
      status: s ? (s.active ? "active" : "inactive") : "",
      notes: checkInNote(row),
    });
    setEditRow(row);
  };

  const errorText = (err) => err?.data?.message || err?.customMessage || "Something went wrong";

  const handleSaveEdit = async () => {
    if (!editRow?._id) return;
    try {
      const res = await updateCheckIn({
        patientId,
        checkInId: editRow._id,
        payload: {
          tracker: editForm.tracker,
          ...(editForm.status ? { status: editForm.status } : {}),
          notes: editForm.notes.trim(),
          actorId,
          actorType,
        },
      }).unwrap();
      toast.success(res?.message || "Check-in updated");
      setEditRow(null);
      refetch?.();
    } catch (err) {
      toast.error(errorText(err));
    }
  };

  const handleConfirmDelete = async (e) => {
    e?.preventDefault?.();
    if (!deleteRow?._id || deleting) return;
    try {
      const res = await deleteCheckIn({
        patientId,
        checkInId: deleteRow._id,
        payload: { actorId, actorType },
      }).unwrap();
      toast.success(res?.message || "Check-in deleted");
      setDeleteRow(null);
      refetch?.();
    } catch (err) {
      toast.error(errorText(err));
    }
  };

  // messageData = response.patientData.
  const checkIns = useMemo(() => {
    const list = messageData?.monitoring_history?.check_ins?.data;
    return Array.isArray(list) ? list : [];
  }, [messageData]);

  const columns = useMemo(
    () => [
      {
        name: "Comment",
        selector: (row) => checkInComment(row),
        cell: (row) => {
          const text = checkInComment(row);
          return <span title={text}>{text.length > 120 ? `${text.substring(0, 120)}...` : text}</span>;
        },
        wrap: true,
        grow: 4,
      },
      {
        name: "Created On",
        id: "createdOn",
        selector: (row) => new Date(checkInDate(row) || 0).getTime(),
        cell: (row) => (checkInDate(row) ? formatDate(checkInDate(row), "MM/dd/yyyy") : "--"),
        sortable: true,
        minWidth: "150px",
      },
      {
        name: "Status",
        selector: (row) => checkInStatus(row)?.label || "",
        cell: (row) => {
          const s = checkInStatus(row);
          if (!s) return "--";
          return (
            <span className="fw-semibold" style={{ color: s.active ? "#3A9D23" : "#C2200F" }}>
              {s.label}
            </span>
          );
        },
        sortable: true,
        minWidth: "130px",
      },
      {
        name: "Action",
        center: true, compact: true, grow: 0,
        cell: (row) => (
          <CDropdown variant="" direction="dropstart">
            <CDropdownToggle size="sm" caret={false}>
              <FontAwesomeIcon icon={faEllipsis} rotation={90} size="lg" style={{ color: "#04470C" }} />
            </CDropdownToggle>
            <CDropdownMenu>
              <CDropdownItem onClick={() => setViewRow(row)}>View</CDropdownItem>
              <CDropdownItem onClick={() => openEdit(row)}>
                <img loading="lazy" src={Edit} className="me-2" alt="" />
                Edit
              </CDropdownItem>
              <CDropdownItem onClick={() => setDeleteRow(row)}>
                <img loading="lazy" src={DeleteIcon} className="me-2" alt="" />
                Delete
              </CDropdownItem>
            </CDropdownMenu>
          </CDropdown>
        ),
      },
    ],
    []
  );

  const viewEntries = trackerEntries(viewRow?.tracker);
  const viewNote = checkInNote(viewRow);

  return (
    <>
      <DataTable
        columns={columns}
        data={checkIns}
        progressPending={isLoadingPatientData && !checkIns.length}
        customStyles={customStylesMonitoringHistory}
        responsive
        pagination={checkIns.length > 10}
        paginationPerPage={10}
        paginationRowsPerPageOptions={[5, 10, 15, 20]}
        defaultSortFieldId="createdOn"
        defaultSortAsc={false}
        sortIcon={<img loading="lazy" src={Sorticon} alt="" />}
      />

      <CModal visible={!!viewRow} onClose={() => setViewRow(null)} alignment="center">
        <CModalHeader>
          <CModalTitle>
            Check-in {checkInDate(viewRow) ? formatDate(checkInDate(viewRow), "MM/dd/yyyy") : ""}
          </CModalTitle>
        </CModalHeader>
        <CModalBody>
          {viewEntries.length ? (
            viewEntries.map(([label, v]) => (
              <div key={label} className="d-flex justify-content-between border-bottom py-2">
                <span>{label}</span>
                <b>{show(v)}</b>
              </div>
            ))
          ) : (
            <p className="mb-0">--</p>
          )}
          {viewNote && (
            <div className="pt-3">
              <div className="fw-semibold mb-1">Note</div>
              <p className="mb-0">{viewNote}</p>
            </div>
          )}
        </CModalBody>
      </CModal>

      <CModal visible={!!editRow} onClose={() => setEditRow(null)} alignment="center" backdrop="static">
        <CModalHeader>
          <CModalTitle>
            Edit Check-in {checkInDate(editRow) ? formatDate(checkInDate(editRow), "MM/dd/yyyy") : ""}
          </CModalTitle>
        </CModalHeader>
        <CModalBody>
          {trackerFields(editForm.tracker).map(({ path, label, value }) => (
            <div key={path} className="mb-3">
              <label className="form-label fw-semibold">{label}</label>
              <input
                className="form-control"
                type={typeof value === "number" ? "number" : "text"}
                value={value ?? ""}
                onChange={(e) => {
                  const raw = e.target.value;
                  const next = typeof value === "number" ? (raw === "" ? null : Number(raw)) : raw;
                  setEditForm((f) => ({ ...f, tracker: setPath(f.tracker, path, next) }));
                }}
              />
            </div>
          ))}
          <div className="mb-3">
            <label className="form-label fw-semibold">Status</label>
            <select
              className="form-select"
              value={editForm.status}
              onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value }))}
            >
              <option value="" disabled>Select</option>
              <option value="active">Active</option>
              <option value="inactive">In-active</option>
            </select>
          </div>
          <div>
            <label className="form-label fw-semibold">Comment</label>
            <textarea
              className="form-control"
              rows={3}
              value={editForm.notes}
              onChange={(e) => setEditForm((f) => ({ ...f, notes: e.target.value }))}
            />
          </div>
        </CModalBody>
        <CModalFooter>
          <button type="button" className="btn btn-outline-secondary" onClick={() => setEditRow(null)}>
            Cancel
          </button>
          <button type="button" className="btn btn-save text-white fw-bold" onClick={handleSaveEdit} disabled={saving}>
            {saving && <span className="spinner-border spinner-border-sm me-2" />}
            {saving ? "Saving..." : "Save"}
          </button>
        </CModalFooter>
      </CModal>

      <DeleteModal
        content={"Do you want to delete this check-in?"}
        deleteModal={!!deleteRow}
        onClose={() => setDeleteRow(null)}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
};

export default MonitoringHistory;
