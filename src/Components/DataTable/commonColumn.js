import { CDropdown, CDropdownItem, CDropdownMenu, CDropdownToggle } from "@coreui/react";
import { faEllipsis, faShare } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import React from "react";
import UserIcon from "../../assets/icons/User.png";
import Copy from "../../assets/icons/copy.png";
import Download from "../../assets/icons/download.png";
import Edit from "../../assets/icons/edit.png";
import Diagnose from "../../assets/icons/nurse.png";
import CheckIcon from "../../assets/icons/check.png";
import Sorticon from "../../assets/icons/sort.png";
import DeleteIcon from "../../assets/icons/trash-2.png";
import UserPlus from "../../assets/icons/user-plus.png";
import { formatDate, formatDateOnly } from "../../utils/dateUtils";
import ActionCell from "./ActionCell";

// ---- Coach > Policy Reference (Figma): shared bits ----
const prText = (v) => (
  <span title={v || ""} data-tag="allowRowEvents" style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
    {v || "--"}
  </span>
);
const prStatus = (row) =>
  row?.status === "active" ? (
    <span style={{ color: "#11A018", fontWeight: 600 }}>Active</span>
  ) : (
    <span style={{ color: "#D21F1F", fontWeight: 600 }}>In-active</span>
  );
// Figma ⋮ menu: Delete, Edit, Activate/De-activate.
const prActions = (onDelete, onEdit, onStatus) => ({
  name: "Action",
  center: true,
  compact: true,
  width: "118px",
  cell: (row) => (
    // portal: render the menu on <body> so the table's rounded/overflow box doesn't cut it off.
    <CDropdown variant="" direction="dropstart" portal>
      <CDropdownToggle size="sm" caret={false} aria-label="Actions">
        <FontAwesomeIcon icon={faEllipsis} rotation={90} size="lg" style={{ color: "#4A4A4A" }} />
      </CDropdownToggle>
      <CDropdownMenu className="pr-menu">
        <CDropdownItem onClick={() => onDelete(row)}>Delete</CDropdownItem>
        {row?.status === "active" ? <CDropdownItem onClick={() => onEdit(row)}>Edit</CDropdownItem> : null}
        <CDropdownItem onClick={() => onStatus(row)}>Activate/De-activate</CDropdownItem>
      </CDropdownMenu>
    </CDropdown>
  ),
});

export const createColumns = (
  handleDelete,
  setDetails,
  setIsEditMode,
  setEditId,
  setCreateModal,
  userType,
  handleStatusChange,
  handleDownload
) => {
  // Coach (Figma): Document Name, Description, Created By, Status, Created On, Action.
  if (userType === "coach") {
    return [
      {
        name: "Document Name",
        selector: (row) => row.document_name,
        sortable: true,
        cell: (row) =>
          row?.file ? (
            <span title="Download" style={{ cursor: "pointer" }} onClick={() => handleDownload && handleDownload(row)}>
              {row?.document_name || "--"}
            </span>
          ) : (
            prText(row?.document_name)
          ),
      },
      { name: "Description", selector: (row) => row.description, sortable: true, grow: 2, cell: (row) => prText(row?.description) },
      { name: "Created By", selector: (row) => row.created_by, sortable: true, cell: (row) => prText(row?.created_by) },
      { name: "Status", selector: (row) => row.status, sortable: true, cell: prStatus },
      { name: "Created On", selector: (row) => row.createdAt, sortable: true, cell: (row) => formatDate(row?.createdAt, "MM/dd/yyyy") },
      prActions(
        handleDelete,
        (row) => {
          setDetails(row);
          setIsEditMode(true);
          setEditId(row?._id);
          setCreateModal(true);
        },
        handleStatusChange
      ),
    ];
  }

  const columns = [
    {
      name: "Document Name",
      selector: (row) => row.document_name,
      cell: (row) => (
        <span title={row?.document_name}>
          {row?.document_name?.length > 20
            ? `${row?.document_name?.substring(0, 20)}...`
            : row?.document_name}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Description",
      selector: (row => row.description),
      cell: (row) => (
        <span title={row?.description}>
          {row?.description?.length > 20
            ? `${row?.description?.substring(0, 40)}...`
            : row?.description}
        </span>
      ),
      sortable: true,
      grow: 2,
    },
    {
      name: "Body Text",
      selector: (row => row.body_text),
      cell: (row) => (
        <span title={row?.body_text}>
          {row?.body_text?.length > 20
            ? `${row?.body_text?.substring(0, 20)}...`
            : row?.body_text}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Created By",
      selector: (row => row.created_by),
      cell: (row) => (
        <span title={row?.created_by}>
          {row?.created_by?.length > 20
            ? `${row?.created_by?.substring(0, 20)}...`
            : row?.created_by}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Doc. Name",
      selector: (row => row.file_original_name),
      sortable: true,
      cell: (row) => (
        <span
          style={{
            cursor: "pointer",
            color: "#007bff",
          }}
          className="reset-password"
          onClick={() => handleDownload && handleDownload(row)}
        >
          {row?.file_original_name.split(".")[0]}
        </span>
      ),
    },
    {
      name: "Status",
      sortable: true,
      selector: (row => row.status),
      cell: (row) => (
        <>
          {row?.status === "active" ? (
            <div className="active-btn">Active</div>
          ) : (
            <div className="inactive-btn">Inactive</div>
          )}
        </>
      ),
    },
    {
      name: "Created At",
      selector: (row) => row.createdAt,
      cell: (row) => (
        <span title={row?.createdAt}>
          {formatDate(row?.createdAt)}
        </span>
      ),
      sortable: true,
    },
  ];

  if (userType !== "coach") {
    columns.push({
      name: "Action",
      center: true, compact: true, grow: 0,
      cell: (row) => (
        <div>
          <CDropdown variant="" direction="dropstart">
            <CDropdownToggle size="sm">
              <FontAwesomeIcon
                icon={faEllipsis}
                rotation={90}
                size="lg"
                style={{ color: "#04470C" }}
              />
            </CDropdownToggle>
            <CDropdownMenu>
              <CDropdownItem onClick={() => handleStatusChange(row)}>{row?.status === "active" ? "De-activate" : "Activate"}</CDropdownItem>
              {row?.status === 'active' ?
                <CDropdownItem
                  onClick={() => {
                    setDetails(row);
                    setIsEditMode(true);
                    setEditId(row?._id);
                    setCreateModal(true);
                  }}
                ><img loading="lazy" src={Edit} className="me-2" />
                  Edit
                </CDropdownItem> : null}
              <CDropdownItem onClick={() => handleDelete(row)} > <img src={DeleteIcon} className="me-2" /> Delete</CDropdownItem>
            </CDropdownMenu>
          </CDropdown>
        </div>
      ),
    });
  }

  return columns;
};

export const createColumnsPatientUsefull = (handleDelete, handleEdit, type, userType, handleStatusChange) => {
  // Coach (Figma): Title, Created On (Activity: Uploaded On; Tips with time), Created By, Status, Action.
  if (userType === "coach") {
    const when = (row) => row?.created_on || row?.createdAt;
    return [
      { name: "Title", selector: (row) => row.title, sortable: true, grow: 3, cell: (row) => prText(row?.title) },
      {
        name: type === "activity" ? "Uploaded On" : "Created On",
        selector: when,
        sortable: true,
        grow: type === "tips" ? 1.4 : 1,
        cell: (row) => formatDate(when(row), type === "tips" ? "MM/dd/yyyy, h:mm a" : "MM/dd/yyyy"),
      },
      { name: "Created By", selector: (row) => row.created_by, sortable: true, cell: (row) => prText(row?.created_by) },
      { name: "Status", selector: (row) => row.status, sortable: true, cell: prStatus },
      prActions(
        (row) => handleDelete(row, type),
        (row) => handleEdit(row, type),
        (row) => handleStatusChange(row, type)
      ),
    ];
  }
  const columns = [
    {
      name: "Title",
      selector: (row => row.title),
      cell: (row) => (
        <span title={row?.title} >
          {row?.title?.length > 60
            ? `${row?.title?.substring(0, 60)}...`
            : row?.title}
        </span>
      ),
      sortable: true,
      grow: 1,
    },
    ...(type !== "tips" ? [{
      name: "Body Part",
      selector: (row => row.body_part),
      cell: (row) => {
        const bodyPartText = row?.body_part?.join(", ") || "";
        return (
          <span title={bodyPartText}>
            {bodyPartText.length > 20
              ? `${bodyPartText.substring(0, 60)}`
              : bodyPartText}
          </span>
        );
      },
      sortable: true,
      grow: 2,
    }] : []),

    ...(type !== "tips"
      ? [{
        name: "Description",
        selector: (row => row.description),
        cell: (row) => (
          <span title={row?.description}>
            {row?.description?.length > 20
              ? `${row?.description?.substring(0, 40)}...`
              : row?.description}
          </span>
        ),
        sortable: true,
        grow: 2,
      }]
      : [{
        name: "Body Text",
        selector: (row => row.body_text),
        cell: (row) => (
          <span title={row?.body_text}>
            {row?.body_text?.length > 20
              ? `${row?.body_text?.substring(0, 40)}...`
              : row?.body_text}
          </span>
        ),
        sortable: true,
        grow: 2,
      }]
    ),


    {
      name: "Created At",
      selector: (row) => row.created_on || row.createdAt,
      cell: (row) => (
        <span title={row?.created_on || row?.createdAt}>
          {formatDate(row?.created_on || row?.createdAt)}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Created By",
      selector: (row => row.created_by),
      cell: (row) => (
        <span title={row?.created_by}>
          {row?.created_by?.length > 20
            ? `${row?.created_by?.substring(0, 20)}...`
            : row?.created_by}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Status",
      sortable: true,
      selector: (row => row.status),
      cell: (row) => (
        <>
          {row?.status === "active" ? (
            <div className="active-btn">Active</div>
          ) : (
            <div className="inactive-btn">Inactive</div>
          )}
        </>
      ),
    },
  ];

  if (userType !== "coach") {
    columns.push({
      name: "Action",
      center: true, compact: true, grow: 0,
      cell: (row) => (
        <div>
          <CDropdown variant="" direction="dropstart">
            <CDropdownToggle size="sm">
              <FontAwesomeIcon
                icon={faEllipsis}
                rotation={90}
                size="lg"
                style={{ color: "#04470C" }}
              />
            </CDropdownToggle>
            <CDropdownMenu>
              <CDropdownItem onClick={() => handleStatusChange(row, type)}>{row?.status === "active" ? "De-activate" : "Activate"}</CDropdownItem>

              {row?.status === 'active' ? <CDropdownItem onClick={() => handleEdit(row, type)}><img loading="lazy" src={Edit} className="me-2" />Edit</CDropdownItem> : null}

              <CDropdownItem onClick={() => handleDelete(row, type)}> <img src={DeleteIcon} className="me-2" />
                Delete</CDropdownItem>
            </CDropdownMenu>
          </CDropdown>
        </div>
      ),
    });
  }

  return columns;
};

export const createColumnsPatient = ({
  isApproved,
  currentTab,
  handleApproveModal,
  handleAssignModal,
  handleDeleteModal,
  handleActivateModal,
  userType,
  handleEditModal,
  handleDiagnosisModal,
}) => {
  // Figma has two different patient lists:
  //  - Admin > Patients (Admin / Sub Admin): Name, Email ID, Gender, Coach, Insurance, Registered On, Action
  //  - Clinic Admin > List of Patients: adds DOB, Diagnosis, Provider, Clinic Name, Status
  const isAdminView = userType === "admin" || userType === "sub admin";
  const fullName = (p) =>
    `${p?.first_name || ""} ${p?.middle_name?.charAt(0)?.toUpperCase() || ""} ${p?.last_name || ""}`.trim();
  const coachColumn = {
    name: (
      <span
        style={{ cursor: 'pointer', userSelect: 'none' }}

      >
        Coach
      </span>
    ),
    selector: "coach.last_name", // <-- string for sorting
    cell: row => (
      <span title={fullName(row?.coach)} data-tag="allowRowEvents">
        {fullName(row?.coach) || (isAdminView ? "--" : "")}
      </span>
    ),
    sortField: "coach.last_name",
    sortable: true,
  };
  return [
    {
      name: (
        <span
          style={{ cursor: 'pointer', userSelect: 'none' }}

        >
          Name
        </span>
      ),
      sortField: "last_name",
      selector: "last_name", // <-- string for sorting
      cell: row => (
        <div title={row?.first_name} data-tag="allowRowEvents" className={isAdminView ? "d-flex align-items-center" : undefined}>
          {isAdminView ? <img loading="lazy" src={UserIcon} className="me-2" alt="" /> : null}
          {`${row.first_name || ""} ${row.middle_name?.charAt(0)?.toUpperCase() || ""} ${row.last_name || ""}`}

        </div>
      ),
      sortable: true,
    },
    {
      name: (
        <span
          style={{ cursor: 'pointer', userSelect: 'none' }}

        >
          {isAdminView ? "Email ID" : "Email"}
        </span>
      ),
      sortField: "email",
      selector: "email", // <-- string for sorting
      cell: row => (
        <span title={row?.email} data-tag="allowRowEvents">
          {row?.email?.length > 20 ? `${row?.email?.substring(0, 20)}...` : row?.email}
        </span>
      ),
      sortable: true,
    },
    {
      name: (
        <span
          style={{ cursor: 'pointer', userSelect: 'none' }}

        >
          Gender
        </span>
      ),
      sortField: "gender",
      selector: "gender", // <-- string for sorting
      cell: row => (
        <span title={row?.gender} data-tag="allowRowEvents">
          {row?.gender?.charAt(0)?.toUpperCase() + row?.gender?.slice(1)}
        </span>
      ),
      sortable: true,
    },
    ...(isAdminView ? [] : [{
      name: (
        <span
          style={{ cursor: 'pointer', userSelect: 'none' }}
        >
          Date Of Birth
        </span>
      ),
      selector: "date_of_birth", // <-- string for sorting
      sortField: "date_of_birth",
      cell: row => (
        <span title={row?.date_of_birth} data-tag="allowRowEvents">
          {formatDate(row?.date_of_birth)}
        </span>
      ),
      sortable: true,
    }]),
    // Admin: Coach on every tab, no Diagnosis / Provider.
    ...(isAdminView ? [coachColumn] : []),
    ...(!isAdminView && currentTab === "Approved" ? [
      {
        name: (
          <span
            style={{ cursor: 'pointer', userSelect: 'none' }}

          >
            Diagnosis
          </span>
        ),
        sortField: "diagnosis",
        selector: "diagnosis", // <-- string for sorting
        cell: row => (
          <span title={row?.diagnosis} data-tag="allowRowEvents">
            {row?.diagnosis?.length > 20 ? `${row?.diagnosis?.substring(0, 20)}...` : row?.diagnosis}
          </span>
        ),
        sortable: true,
      }
    ] : []),
    ...(!isAdminView && isApproved
      ? [
        coachColumn,
        {
          name: (
            <span
              style={{ cursor: 'pointer', userSelect: 'none' }}
            >
              Provider
            </span>
          ),
          selector: "provider.last_name", // <-- string for sorting
          cell: row => (
            <span title={`${row?.provider?.first_name || ""} ${row?.provider?.middle_name?.charAt(0)?.toUpperCase() || ""} ${row?.provider?.last_name || ""}`} data-tag="allowRowEvents">
              {`${row?.provider?.first_name || ""} ${row?.provider?.middle_name?.charAt(0)?.toUpperCase() || ""} ${row?.provider?.last_name || ""}`}
            </span>
          ),
          sortField: "provider.last_name",
          sortable: true,
        },
      ]
      : []),
    {
      name: (
        <span
          style={{ cursor: 'pointer', userSelect: 'none' }}
        >
          Insurance
        </span>
      ),
      selector: "insurance", // <-- string for sorting
      cell: row => (
        <span title={row?.insurance} data-tag="allowRowEvents">
          {row?.insurance?.length > 20 ? `${row?.insurance?.substring(0, 20)}...` : row?.insurance}
        </span>
      ),
      sortField: "insurance",
      sortable: true,
    },
    ...(isAdminView ? [] : [{
      name: (
        <span
          style={{ cursor: 'pointer', userSelect: 'none' }}
        >
          Clinic Name
        </span>
      ),
      selector: "clinic_name", // <-- string for sorting
      cell: row => (
        <span title={row?.clinic_name} data-tag="allowRowEvents">
          {row?.clinic_name?.length > 20 ? `${row?.clinic_name?.substring(0, 20)}...` : row?.clinic_name}
        </span>
      ),
      sortField: "clinic_name",
      sortable: true,
    }]),
    {
      name: (
        <span
          style={{ cursor: 'pointer', userSelect: 'none' }}
        >
          Registered On
        </span>
      ),
      selector: "createdAt", // <-- string for sorting
      cell: row => (
        <span title={row?.createdAt} data-tag="allowRowEvents">
          {formatDate(row?.createdAt)}
        </span>
      ),
      sortField: "createdAt",
      sortable: true,
    },
    ...(isAdminView ? [] : [{
      name: (
        <span
          style={{ cursor: 'pointer', userSelect: 'none' }}

        >
          Status
        </span>
      ),
      selector: "status", // <-- string for sorting
      sortField: "status",
      cell: row => {
        return (
          <span title={row?.status} data-tag="allowRowEvents">
            {row?.status === "inactive" ? (
              <div className="inactive-btn">Inactive</div>
            ) : row?.status === "pending" ? (
              <div className="pending-btn">Pending</div>
            ) : (
              <div className="active-btn">Active</div>
            )}
          </span>
        );
      },
      sortable: true,
    }]),
    {
      name: "Action",
      center: true, compact: true, grow: 0,
      cell: (row) =>

        <ActionCell
          tab={currentTab}
          row={row}
          userType={userType}
          handleApproveModal={handleApproveModal}
          handleAssignModal={handleAssignModal}
          handleDeleteModal={handleDeleteModal}
          handleEditModal={handleEditModal}
          handleDiagnosisModal={handleDiagnosisModal}
          handleActivateModal={handleActivateModal}
        />


    },
  ];
};

export const createColumnsPatientProvider = ({
  isApproved,
  currentTab,
  handleApproveModal,
  handleAssignModal,
  handleDeleteModal,
  updatePatientCanva,
  navigateMypatientDetail
}) => [
    {
      name: "Name",
      sortable: true,
      selector: (row) => row.status,
      cell: (row) => (
        <div className="d-flex " data-tag="allowRowEvents">
          <img loading="lazy" src={UserIcon} className="me-2 " alt="User" />
          <div aria-hidden="true">{`${row.first_name} ${row.last_name}`}</div>
        </div>
      ),
    },
    {
      name: "Email ID",
      selector: (row) => (
        <span title={row?.email}>
          {row?.email?.length > 20
            ? `${row?.email?.substring(0, 20)}...`
            : row?.email}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Gender",
      selector: (row) => row?.gender?.charAt(0)?.toUpperCase() + row?.gender?.slice(1),
      sortable: true,
    },
    ...(isApproved
      ? [
        {
          name: "Coach",
          selector: (row) =>
            `${row?.coach?.first_name || ""} ${row?.coach?.last_name || ""}`,
          sortable: true,
        },
      ]
      : []),
    {
      name: "Provider",
      selector: (row) =>
        `${row?.provider?.first_name || ""} ${row?.provider?.last_name || ""}`,
      sortable: true,
    },
    {
      name: "Insurance",
      selector: (row) => row?.insurance,
      sortable: true,
    },
    {
      name: "Registered On",
      selector: (row) =>
        formatDate(row?.createdAt || row?.createdAt, "MM/dd/yyyy"),
      sortable: true,
    },
    {
      name: "Clinic Name",
      selector: (row) => row?.clinic_name,
      sortable: true,
    },
    {
      name: "User ID", // Added new column
      selector: (row) => row.patient_id,
      sortable: true,
      cell: (row) => (
        <div
          onClick={(e) => navigateMypatientDetail(e, row._id)}
          style={{ cursor: 'pointer' }}
          className="d-flex " data-tag="allowRowEvents">
          <div aria-hidden="true" >{row.patient_id}</div>
        </div>
      ),
    },
    {
      name: "Action",
      center: true, compact: true, grow: 0,
      cell: (row) => (
        <ActionCell
          tab={currentTab}
          row={row}
          handleApproveModal={handleApproveModal}
          handleAssignModal={handleAssignModal}
          handleDeleteModal={handleDeleteModal}
          updatePatientCanva={isApproved ? updatePatientCanva : undefined}
        />
      ),
    },
  ];

// Provider > My Patients. `pending` switches the row menu to Approve / Assign Coach / Edit / Delete (per Figma) for the Pending Approval tab.
export const columnsApproved = ({
  handleDiagnosisModal,
  handleApproveModal,
  handleAssignModal,
  handleEditModal,
  handleDeleteModal,
  pending = false,
}) => [
  {
    name: (
      <span style={{ cursor: 'pointer', userSelect: 'none' }} >
        User ID
      </span>
    ),
    id: 'patient_id',
    sortField: 'patient_id',
    selector: (row) => row.patient_id,
    cell: (row) => <span style={{ whiteSpace: "nowrap" }}>{row?.patient_id || "--"}</span>,
    sortable: true,
    minWidth: "145px",
  },
  {
    name: (
      <span style={{ cursor: 'pointer', userSelect: 'none' }} >
        Name
      </span>
    ),
    id: 'last_name',
    sortField: 'last_name',
    selector: (row) => row.last_name,
    // Figma: "First Last"
    cell: (row) => [row?.first_name, row?.last_name].filter(Boolean).join(" ") || "--",
    sortable: true,
    minWidth: "140px",
  },
  {
    name: (
      <span style={{ cursor: 'pointer', userSelect: 'none' }} >
        Product
      </span>
    ),
    id: 'product',
    sortField: 'product',
    // From the backend's `product` only; nothing sent -> "--".
    selector: (row) =>
      /migraine/i.test(row?.product || "")
        ? "Migraine App"
        : /pain/i.test(row?.product || "")
          ? "Pain App"
          : row?.product || "--",
    sortable: true,
    minWidth: "118px",
  },
  {
    name: (
      <span style={{ cursor: 'pointer', userSelect: 'none' }} >
        Gender
      </span>
    ),
    id: 'gender',
    sortField: 'gender',
    selector: (row) => (row?.gender ? row.gender.charAt(0).toUpperCase() + row.gender.slice(1) : "--"),
    sortable: true,
  },
  {
    name: (
      <span style={{ cursor: 'pointer', userSelect: 'none' }} >
        Diagnosis
      </span>
    ),
    id: 'diagnosis',
    sortField: 'diagnosis',
    selector: (row) => row?.diagnosis || "--",
    sortable: true,
    minWidth: "130px",
  },
  {
    name: (
      <span style={{ cursor: 'pointer', userSelect: 'none' }} >
        Coach
      </span>
    ),
    id: 'coach.last_name',
    sortField: 'coach.last_name',
    // Figma: "First Last"; no coach -> "--"
    selector: (row) => [row?.coach?.first_name, row?.coach?.last_name].filter(Boolean).join(" ") || "--",
    sortable: true,
  },
  {
    name: (
      <span style={{ cursor: 'pointer', userSelect: 'none' }} >
        Insurance
      </span>
    ),
    id: 'insurance',
    sortField: 'insurance',
    selector: (row) => (row?.insurance ? row.insurance.charAt(0).toUpperCase() + row.insurance.slice(1) : "--"),
    sortable: true,
    minWidth: "130px",
  },
  {
    name: (
      <span style={{ cursor: 'pointer', userSelect: 'none' }} >
        Registered On
      </span>
    ),
    id: 'createdAt',
    sortField: 'createdAt',
    selector: (row) => (row?.createdAt ? formatDate(row.createdAt, "MM/dd/yyyy") : "--"),
    sortable: true,
    minWidth: "150px",
  },
  {
    name: "Action",
    center: true, compact: true, grow: 0,
    cell: (row) => (
      <div>
        <CDropdown variant="" direction="dropstart">
          <CDropdownToggle size="sm">
            <FontAwesomeIcon
              icon={faEllipsis}
              rotation={90}
              size="lg"
              style={{ color: "#04470C" }}
            />
          </CDropdownToggle>
          <CDropdownMenu>
            {pending ? (
              <>
                <CDropdownItem onClick={() => handleApproveModal(row)}>
                  <img loading="lazy" src={CheckIcon} className="me-2" alt="Approve" />
                  Approve
                </CDropdownItem>
                <CDropdownItem onClick={() => handleEditModal(row)}>
                  <img loading="lazy" src={Edit} className="me-2" alt="Edit" />
                  Edit
                </CDropdownItem>
                <CDropdownItem onClick={() => handleDeleteModal(row)}>
                  <img loading="lazy" src={DeleteIcon} className="me-2" alt="Delete" />
                  Delete
                </CDropdownItem>
              </>
            ) : (
              <>
                {/* Coach can only be assigned once the patient is approved. */}
                <CDropdownItem onClick={() => handleAssignModal(row)}>
                  <img loading="lazy" src={UserPlus} className="me-2" alt="Assign Coach" />
                  Assign Coach
                </CDropdownItem>
                <CDropdownItem onClick={() => handleDiagnosisModal(row)}>
                  <img loading="lazy" src={Diagnose} className="me-2" alt="Diagnose" />
                  Associate Diagnosis
                </CDropdownItem>
              </>
            )}
          </CDropdownMenu>
        </CDropdown>
      </div>
    ),
  },

];

export const columnsPending = ({ currentTab, handleApproveModal, navigateMypatientDetail }) => [
  {
    name: "User ID",
    selector: (row) => row.patient_id,
    cell: (row) => (
      <div
        onClick={(e) => navigateMypatientDetail(e, row._id)}
        className="d-flex"
        data-tag="allowRowEvents"
      >
        <div aria-hidden="true">{row?.patient_id}</div>
      </div>
    ),
    sortable: true,
  },
  {
    name: "Name",
    selector: (row) => row.last_name,
    sortable: true,
    cell: (row) => (
      <div className="d-flex" data-tag="allowRowEvents">
        <div aria-hidden="true">{`${row?.first_name} ${row?.last_name}`}</div>
      </div>
    ),
  },
  {
    name: "Gender",
    selector: (row) => row?.gender?.charAt(0)?.toUpperCase() + row?.gender?.slice(1),
    sortable: true,
  },
  {
    name: "Coach",
    selector: (row) => `${row?.coach?.first_name ? row?.coach?.first_name : "-"} ${row?.coach?.last_name ? row?.coach?.last_name : ""}`,
    sortable: true,
  },
  {
    name: "Insurance",
    selector: (row) => row?.insurance,
    sortable: true,
  },
  {
    name: "Registered On",
    selector: (row) => formatDate(row?.createdAt || row?.createdAt, "MM/dd/yyyy"),
    sortable: true,
  },
  {
    name: "Last Active On",
    selector: (row) => formatDate(row?.lastLoginDate, "MM/dd/yyyy, hh:mm a"),
    sortable: true,
  },
  {
    name: "Action",
    center: true, compact: true, grow: 0,
    cell: (row) => (
      <ActionCell
        tab={currentTab}
        row={row}
        handleApproveModal={handleApproveModal}
        pendingPatient={"true"}
      />
    ),
  },
];

export const columnsCoachPatient = [
  {
    name: "Patient ID",
    selector: (row) => row?.title,
    sortable: true,
  },
  {
    name: "Registered On",
    selector: (row) => row?.year,
    sortable: true,
  },
  {
    name: "Patient Name",
    selector: (row) => row?.title,
    sortable: true,
  },
  {
    name: "Doctor",
    selector: (row) => row?.year,
    sortable: true,
  },
  {
    name: "Time Spent",
    // selector: (row) => row?.title,
    sortable: true,
  },

  {
    name: "Approval",
    selector: (row) => row.approved,
    sortable: true,
    cell: (row) => {
      return (
        <p>
          {row?.approved ? (
            <div className="active-btn">Approved</div>
          ) : (
            <div className="inactive-btn ">Pending</div>
          )}
        </p>
      );
    },
  },
  {
    name: "Last Active ",
    selector: (row) => row.year,
    sortable: true,
  },

  {
    name: "Action",
    center: true, compact: true, grow: 0,
    cell: () => (
      <div className="">
        <CDropdown variant="" direction="dropstart">
          <CDropdownToggle size="sm">
            <FontAwesomeIcon
              icon={faEllipsis}
              rotation={90}
              size="lg"
              style={{ color: "#04470C" }}
            />
          </CDropdownToggle>

          <CDropdownMenu>
            <CDropdownItem>
              Clone
            </CDropdownItem>
            <CDropdownItem>
              Edit
            </CDropdownItem>
            <CDropdownItem>
              Delete
            </CDropdownItem>
          </CDropdownMenu>
        </CDropdown>
      </div>
    ),
  },
];

export const columnsUserList = ({
  navigateUserDetail,
  setEditModal,
  seteditedRowData,
  setDeleteModal,
  setDeletRowData,
  setAction,

}) => [
    {
      name: "Name",
      selector: (row) => row.last_name,
      sortField: 'last_name',
      sortable: true,
      cell: (row) => (
        <div className="d-flex align-items-center">
          <img loading="lazy" src={UserIcon} className="me-3" />
          <div
            className="transition pointer"
            onClick={() => navigateUserDetail(row)}
          >
            {`${row?.md_type ? `${row.md_type}.` : ""}`}
            {`${row?.first_name || ""} ${row?.middle_name?.charAt(0)?.toUpperCase() || ""} ${row?.last_name || ""}`}
          </div>
        </div>
      ),
    },
    {
      name: "Email ID",
      selector: (row) => row.email,
      sortField: 'email',
      sortable: true,
      cell: (row) => (
        <span
          className="pointer"
          title={row?.email}
          onClick={() => navigateUserDetail(row)}
        >
          {row?.email?.length > 20 ? `${row?.email?.substring(0, 20)}...` : row?.email}
        </span>
      ),
    },
    {
      name: "Assign Practices",
      selector: (row) => row.clinic_name || row.assignedClinicNames?.[0] || "",
      sortField: 'clinic_name',
      sortable: true,
      cell: (row) => {
        const clinics = row?.assignedClinicNames?.length
          ? row.assignedClinicNames
          : row?.clinic_name
            ? [row.clinic_name]
            : [];

        const displayName = clinics[0] || "-";
        const extraCount = clinics.length > 1 ? ` +${clinics.length - 1}` : "";
        const tooltipText = clinics.join(", ");

        return (
          <div
            title={tooltipText}
            className="whitespace-nowrap overflow-hidden text-ellipsis max-w-[150px] pointer"
            onClick={() => navigateUserDetail(row)}
          >
            {displayName}
            <span style={{ color: "#2F80ED" }}>{extraCount}</span>
          </div>
        );
      },
    },
    {
      name: " User Type",
      selector: (row) => row?.userType?.charAt(0)?.toUpperCase() + row?.userType?.slice(1),
      sortField: 'userType',
      sortable: true,
    },
    {
      name: "Registered On",
      id: 'registered_on',
      selector: (row) => formatDate(row?.registered_on, "MM/dd/yyyy"),
      sortField: 'registered_on',
      sortable: true,
    },
    {
      name: "Last Active On",
      selector: (row) => formatDate(row?.lastLoginDate, "MM/dd/yyyy, hh:mm a"),
      sortField: 'lastLoginDate',
      sortable: true,
      grow: 2
    },
    {
      name: "Status",
      selector: (row) => row.status,
      sortField: 'status',
      sortable: true,
      cell: (row) => (
        row?.status === "inactive"
          ? <div className="inactive-btn">Inactive</div>
          : <div className="active-btn">Active</div>
      ),
    },
    {
      name: "Action",
      center: true, compact: true, grow: 0,
      cell: (row) => (
        row?.status === "active" && (
          <div className="">
            <CDropdown variant="" direction="dropstart">
              <CDropdownToggle size="sm">
                <FontAwesomeIcon
                  icon={faEllipsis}
                  rotation={90}
                  size="lg"
                  style={{ color: "#04470C" }}
                />
              </CDropdownToggle>
              <CDropdownMenu>
                {row?.userType === "coach" && (
                  <CDropdownItem
                    onClick={() => {
                      setEditModal(true);
                      seteditedRowData(row);
                      setAction(true);
                    }}
                  >
                    <img loading="lazy" src={Copy} className="me-2" />
                    Clone
                  </CDropdownItem>
                )}
                <CDropdownItem
                  onClick={() => {
                    setEditModal(true);
                    seteditedRowData(row);
                  }}
                >
                  <img loading="lazy" src={Edit} className="me-2" />
                  Edit
                </CDropdownItem>
                <CDropdownItem
                  onClick={() => {
                    setDeleteModal(true);
                    setDeletRowData(row);
                  }}

                >
                  <img src={DeleteIcon} className="me-2" />
                  Delete
                </CDropdownItem>
              </CDropdownMenu>
            </CDropdown>
          </div>
        )
      ),
    },
  ];

export const columnsMDNotes = ({
  setDeleteModal,
  setRowData,
  setMdNotesCanva,
  setEdit,
}) => [
    {
      name: "Task Name",
      selector: (row) => row?.task_name || "",
      sortable: true,
      cell: (row) => (
        <span title={row?.task_name}>
          {row?.task_name?.length > 20
            ? `${row?.task_name?.substring(0, 20)}...`
            : row?.task_name}
        </span>
      ),
    },
    {
      name: "Note Description",
      selector: (row) => row?.description || "",
      sortable: true,
      cell: (row) => (
        <span title={row?.description}>
          {row?.description?.length > 120
            ? `${row?.description?.substring(0, 120)}...`
            : row?.description}
        </span>
      ),
      grow: 3,
    },
    {
      name: "Created On",
      selector: (row) => new Date(row?.created_on),
      sortable: true,
      cell: (row) => formatDate(row?.created_on, "MM/dd/yyyy"),
    },
    {
      name: "Action",
      center: true, compact: true, grow: 0,
      cell: (row) => (
        <CDropdown variant="" direction="dropstart">
          <CDropdownToggle size="sm">
            <FontAwesomeIcon
              icon={faEllipsis}
              rotation={90}
              size="lg"
              style={{ color: "#04470C" }}
            />
          </CDropdownToggle>
          <CDropdownMenu>
            <CDropdownItem
              onClick={() => {
                setMdNotesCanva(true);
                setRowData(row);
                setEdit(true);
              }}
            >
              <img loading="lazy" src={Edit} className="me-2" />
              Edit
            </CDropdownItem>
            <CDropdownItem
              onClick={() => {
                setDeleteModal(true);
                setRowData(row);
              }}
            >
              <img src={DeleteIcon} className="me-2" />
              Delete
            </CDropdownItem>
          </CDropdownMenu>
        </CDropdown>
      ),
    },
  ];


export const columnsClinic = ({ funcNavigate, openEditClinic, handleUpdateClinicStatus, handleDownloadQRcode }) => [
  {
    name: 'Clinic Name',
    selector: row => row?.clinic_name,
    sortable: true,
    sortField: 'clinic_name', // Add this to identify the field for server sorting
    cell: (row) => (
      <div className="d-flex transition pointer" onClick={() => funcNavigate(row)}>
        {row?.clinic_name}
      </div>
    ),
  },
  {
    name: 'No Of Patients',
    selector: row => row?.number_of_clients,
    sortable: true,
    sortField: 'number_of_clients',
  },
  {
    name: 'No Of Providers',
    selector: row => row?.number_of_provider,
    sortable: true,
    sortField: 'number_of_provider',
  },
  {
    name: 'Registered On',
    id: 'registered_on',
    selector: row => formatDate(row?.registered_on),
    sortable: true,
    sortField: 'registered_on',
  },
  {
    name: 'Status',
    selector: row => row.status,
    sortable: true,
    sortField: 'status',
    cell: (row) => (
      row?.status === "active"
        ? <div className="active-btn">Active</div>
        : <div className="inactive-btn">Inactive</div>
    ),
  },

  {
    name: "Action",
    center: true, compact: true, grow: 0,
    cell: (row) => {
      return <div className="">
        <CDropdown variant="" direction="dropstart">
          <CDropdownToggle size="sm">
            <FontAwesomeIcon
              icon={faEllipsis}
              rotation={90}
              size="lg"
              style={{ color: "#04470C" }}
            />
          </CDropdownToggle>
          <CDropdownMenu>
            <CDropdownItem
              onClick={() => { handleDownloadQRcode && handleDownloadQRcode(row); }}
            >
              <img loading="lazy" src={Download} alt="download" className="me-2" height={17} />
              Download QR
            </CDropdownItem>
            {row?.status === "active" ? <CDropdownItem
              onClick={() => { openEditClinic(row, "Edit"); }}
            >
              <img loading="lazy" src={Edit} className="me-2" />
              Edit
            </CDropdownItem> : null}
            <CDropdownItem
              onClick={() => { handleUpdateClinicStatus(row); }}
            >
              <img src={DeleteIcon} className="me-2" />
              {row?.status === "active" ? "Inactive" : "Active"}
            </CDropdownItem>
          </CDropdownMenu>
        </CDropdown>
      </div>;
    }
  },
];

export const columnsMonitoringHistory = ({ setDeleteModal, setRowData }) => [
  {
    name: "Report Name",
    selector: (row) => row?.report_name || "",
    sortable: true,
    grow: 1,
    cell: (row) => (
      <span title={row?.report_name}>
        {row?.report_name?.length > 120
          ? `${row?.report_name?.substring(0, 120)}...`
          : row?.report_name}
      </span>
    ),
  },
  {
    name: "Comment",
    selector: (row) => row?.description || "",
    sortable: true,
    grow: 3,
    cell: (row) => (
      <span title={row?.description}>
        {row?.description?.length > 120
          ? `${row?.description?.substring(0, 120)}...`
          : row?.description}
      </span>
    ),
  },
  {
    name: "Created On",
    selector: (row) => new Date(row?.created_on),
    sortable: true,
    cell: (row) => formatDate(row?.created_on, "MM/dd/yyyy"),
  },
  {
    name: "Action",
    center: true, compact: true, grow: 0,
    cell: (row) => (
      <CDropdown variant="" direction="dropstart">
        <CDropdownToggle size="sm">
          <FontAwesomeIcon
            icon={faEllipsis}
            rotation={90}
            size="lg"
            style={{ color: "#04470C" }}
          />
        </CDropdownToggle>
        <CDropdownMenu>
          <CDropdownItem
            onClick={() => {
              setDeleteModal(true);
              setRowData(row);
            }}
          >
            <img src={DeleteIcon} className="me-2" />
            Delete
          </CDropdownItem>
        </CDropdownMenu>
      </CDropdown>
    ),
  },
];

export const columnsJourney = () => [
  {
    name: "Date",
    selector: (row) => {
      const dateValue = row?.date || row?.watched_at;
      if (!dateValue) return "NA";
      try {
        return formatDate(dateValue, "MM/dd/yyyy");
      } catch {
        return "NA";
      }
    },
    sortable: true,
  },
  {
    name: "Category Name",
    selector: (row) =>
      row?.category_name
        ? row?.category_name.charAt(0).toUpperCase() + row?.category_name.slice(1)
        : "NA",
    sortable: true,
  },
  {
    name: "Video",
    selector: (row) => (
      <span title={row?.title}>
        {row?.title?.length > 45
          ? `${row?.title.substring(0, 45)}...`
          : row?.title || "NA"}
      </span>
    ),
    sortable: true,
    grow: 2,
  },
  { 
    name: "Description",
    selector: (row) => (
      <span title={row?.description}>
        {row?.description?.length > 45
          ? `${row?.description.substring(0, 45)}...`
          : row?.description || "NA"}
      </span>
    ),
    sortable: true,
    grow: 2,
  },
  {
    name: "Duration",
    selector: (row) => row?.video_duration || "Rest Day",
    sortable: true,
  },
  {
    name: "Status",
    cell: (row) => {
      if (row?.isCompletedVideo) {
        return <div className="active-btn">Completed</div>;
      }

      if (row?.title === "Rest Day") {
        return <div style={{ paddingLeft: "10px" }}>Rest Day</div>;
      }

      return (
        <div className={row?.value ? "active-btn" : "inactive-btn"}>
          {row?.value ? "Completed" : "Not Done"}
        </div>
      );
    },
    sortable: true,
  },
];


export const columnsTask = ({ setDeleteModal, setRowData, handleEdit, navigateUserDetail, handleClone, actorType }) => [
  {
    name: "Template Name",
    cell: (row) => (
      <span className="reset-password" style={{ cursor: "pointer", fontSize: "13px" }} onClick={() => navigateUserDetail(row)}>
        {row?.template_name}
      </span>
    ),
    selector: (row) => row?.template_name,
    sortable: true
  },
  {
    name: "Diagnosis",
    selector: (row) => row?.diagnosis,
    sortable: true,
  },
  {
    name: "Pain Score Range",
    selector: (row) =>
      row?.pain_score?.from != null && row?.pain_score?.to != null
        ? `${row.pain_score.from} to ${row.pain_score.to}`
        : "N/A",
    sortable: true,
  },
  {
    name: "No. Of Days",
    selector: (row) => Array.isArray(row?.days) ? `${row.days.length} Days` : "0 Days",
    sortable: true,
  },
  {
    name: "Created By",
    selector: (row) =>  row?.created_by_name && row?.created_by ? `${row?.created_by} - (${row?.created_by_name})` : "NA",
    sortable: true,
  },
  {
    name: "Action",
    center: true, compact: true, grow: 0,
    cell: (row) => (
      <div className="">
        <CDropdown variant="" direction="dropstart">
          <CDropdownToggle size="sm">
            <FontAwesomeIcon
              icon={faEllipsis}
              rotation={90}
              size="lg"
              style={{ color: "#04470C" }}
            />
          </CDropdownToggle>
          <CDropdownMenu>
            <CDropdownItem onClick={() => handleClone(row)}
            >
              <img loading="lazy" src={Copy} className="me-2" alt="Clone" />
              Clone
            </CDropdownItem>
            <CDropdownItem onClick={() => handleEdit(row)} >
              <img loading="lazy" src={Edit} className="me-2" />
              Edit
            </CDropdownItem>
            {actorType === "admin" && (
              <CDropdownItem onClick={() => { setDeleteModal(true); setRowData(row); }}>
                <img src={DeleteIcon} className="me-2" />
                Delete
              </CDropdownItem>
            )} 
          </CDropdownMenu>
        </CDropdown>
      </div>
    ),
  },
];

// const formatDateRange = (row) => {
//   const startDate = new Date(row.date_range.start_date);
//   const endDate = new Date(row.date_range.end_date);

//   // Adjust end_date to UTC midnight to avoid local timezone shift
//   const normalizedEndDate = new Date(endDate.setUTCHours(0, 0, 0, 0));

//   return `${format(startDate, "MM/dd/yyyy")} - ${format(normalizedEndDate, "MM/dd/yyyy")}`;
// };

// Coach > Patient Info > "Assigned Task" table, per Figma (node 81:10629):
// Task Name | Assigned On | Date | Status | Action.
// Status: the server's `status` if it sends one, else Active while the task date is today or later.
const isTaskActive = (row) => {
  if (row?.status) return !/^in-?active$/i.test(String(row.status));
  if (!row?.date) return true;
  const d = new Date(row.date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return d >= today;
};

export const columnsAssignedTask = ({ deleteModalTrue, openAssignedTaskCanva }) => [
  {
    name: "Task Name",
    selector: (row) => row?.title || "",
    cell: (row) => (
      <span className="at-text" title={row?.title}>
        {row?.title || row?.category_name || "-"}
      </span>
    ),
    sortable: true,
    sortField: "title",
    width: "252px",
  },
  {
    name: "Assigned On",
    selector: (row) => (row?.assigned_on ? new Date(row.assigned_on).getTime() : 0),
    cell: (row) => <span className="at-text">{row?.assigned_on ? formatDate(row.assigned_on, "MM/dd/yyyy") : "-"}</span>,
    sortable: true,
  },
  {
    name: "Date",
    selector: (row) => (row?.date ? new Date(row.date).getTime() : 0),
    cell: (row) => <span className="at-text">{row?.date ? formatDate(row.date, "MM/dd/yyyy") : "-"}</span>,
    sortable: true,
  },
  {
    name: "Status",
    selector: (row) => (isTaskActive(row) ? 1 : 0),
    cell: (row) =>
      isTaskActive(row) ? (
        <span className="at-status at-status--active">Active</span>
      ) : (
        <span className="at-status at-status--inactive">In-active</span>
      ),
    sortable: true,
  },
  {
    name: "Action",
    width: "88px",
    center: true,
    cell: (row) => (
      <CDropdown variant="" direction="dropstart">
        <CDropdownToggle size="sm" caret={false} className="at-action">
          <FontAwesomeIcon icon={faEllipsis} rotation={90} style={{ color: "#484848" }} />
        </CDropdownToggle>
        <CDropdownMenu>
          <CDropdownItem onClick={() => openAssignedTaskCanva(row)}>
            <img loading="lazy" src={Edit} className="me-2" />
            Edit
          </CDropdownItem>
          <CDropdownItem onClick={() => deleteModalTrue(row)}>
            <img src={DeleteIcon} className="me-2" />
            Delete
          </CDropdownItem>
        </CDropdownMenu>
      </CDropdown>
    ),
  },
];

export const columnsTaskStatus = ({ deleteModalTrue, openAssignedTaskCanva }) => [
  {
    name: "Date",
    // selector : (row) => row.date,
    selector: (row) => formatDate(row?.date, "MM/dd/yyyy"),
    sortable: true,
  },
  {
    name: "Category Name",
    selector: (row) => row?.category_name
      ? row?.category_name?.charAt(0)?.toUpperCase() + row?.category_name?.slice(1)
      : "",
    sortable: true,
  },
  {
    name: "Video",
    selector: (row) => (
      <span title={row?.title}>
        {row?.title?.length > 20
          ? `${row?.title?.substring(0, 45)}...`
          : row?.title}
      </span>
    ),
    sortable: true,
    grow: 2

  },
  {
    name: "Description",
    selector: (row) => (
      <span title={row?.description}>
        {row?.description?.length > 20
          ? `${row?.description?.substring(0, 45)}...`
          : row?.description}
      </span>
    ),
    sortable: true,
    grow: 2
  },
  {
    name: "Duration",
    selector: (row) => row?.video_duration,
    sortable: true,
  },
  {
    name: "Assigned On",
    selector: (row) => formatDate(row?.assigned_on, "MM/dd/yyyy"),
    sortable: true,
  },
  {
    name: "Action",
    center: true, compact: true, grow: 0,
    cell: (row) => (
      <div>
        <CDropdown variant="" direction="dropstart">
          <CDropdownToggle size="sm">
            <FontAwesomeIcon
              icon={faEllipsis}
              rotation={90}
              size="lg"
              style={{ color: "#04470C" }}
            />
          </CDropdownToggle>
          <CDropdownMenu>
            <CDropdownItem onClick={() => openAssignedTaskCanva(row)}>
              <img loading="lazy" src={Edit} className="me-2" />
              Edit
            </CDropdownItem>
            <CDropdownItem onClick={() => deleteModalTrue(row)} >
              <img src={DeleteIcon} className="me-2" />
              Delete
            </CDropdownItem>
          </CDropdownMenu>
        </CDropdown>
      </div>
    ),
  },
];

export const columnsClinicDetails = ({ setCloneUser, setFormData, setUpdateUser, setEdit, setDeleteModal, setDeleteModalPatient, handleEditClick }) => [
  {
    name: "User ID",
    selector: (row) => row?.user_id,
    sortable: true,
  },
  {
    name: "Name",
    selector: (row) => {
      const mdType = row?.md_type ? `${row.md_type}.` : "";
      const lastName = row?.last_name || "";
      const middleInitial = row?.middle_name?.charAt(0)?.toUpperCase() || "";
      const firstName = row?.first_name || "";

      return `${mdType} ${firstName} ${middleInitial} ${lastName}`.trim();
    },

    sortable: true,
  },
  {
    name: "User Type",
    selector: (row) => row?.userType,
    sortable: true,
  },
  {
    name: "Registered On",
    selector: (row) => formatDate(row?.createdAt, "MM/dd/yyyy"),
    sortable: true,
  },
  {
    name: "Status",
    selector: (row) => row.status,
    sortable: true,
    cell: (row) => {
      return (
        <>
          {row?.status === "inactive" ? (
            <div className="inactive-btn ">Inactive</div>
          ) : (row?.status === "active" ? (
            <div className="active-btn">Active</div>) : (<div className="pending-btn">Pending</div>)
          )}
        </>
      );
    },
  },
  {
    name: "Action",
    center: true, compact: true, grow: 0,
    cell: (row) => (
      <div className="">
        {row?.status === "active" || row?.status === "pending" ? <>
          <CDropdown variant="" direction="dropstart">
            <CDropdownToggle size="sm">
              <FontAwesomeIcon
                icon={faEllipsis}
                rotation={90}
                size="lg"
                style={{ color: "#04470C" }}
              />
            </CDropdownToggle>
            <CDropdownMenu>
              {(row?.userType === 'Coach' || row?.userType === 'Provider' && (
                <CDropdownItem
                  onClick={() => {
                    setCloneUser(true);
                    setFormData(row);
                  }}
                >
                  <img loading="lazy" src={Copy} className="me-2" alt="Clone" />
                  Clone
                </CDropdownItem>
              ))}

              <CDropdownItem
                onClick={() => {
                  if (handleEditClick) {
                    handleEditClick(row);
                  } else {
                    setUpdateUser(true);
                    setFormData(row);
                    setEdit(row);
                  }
                }}
              >
                <img loading="lazy" src={Edit} className="me-2" alt="Edit" />
                Edit
              </CDropdownItem>
              <CDropdownItem

                onClick={() => {
                  if (row?.userType === "Provider") {
                    setDeleteModal(true);
                  } else if (row?.userType === "Patient") {
                    setDeleteModalPatient(true);
                  }
                  setEdit(row);
                }}
              >
                <img src={DeleteIcon} className="me-2" />
                Delete
              </CDropdownItem>
            </CDropdownMenu>
          </CDropdown> </> : null}
      </div>
    ),
  },
];

const formatTime = (timeInSeconds) => {
  const hours = Math.floor(timeInSeconds / 3600);
  const minutes = Math.floor((timeInSeconds % 3600) / 60);
  const seconds = timeInSeconds % 60;
  return `${hours} hr ${minutes} min ${seconds} sec`;
};
export const columnsClinicDetailAdmin = ({ setQuestionaryModal, setRowData, sortField, handleDiagnosisModal }) => [
  {
    name: (
      <span style={{ cursor: 'pointer', userSelect: 'none' }} >
        Patient ID{sortField === 'patient_id'}
      </span>
    ),
    selector: (row) => row?.patient_id,
    sortField: 'patient_id',
    sortable: true,
  },
  {
    name: (
      <span style={{ cursor: 'pointer', userSelect: 'none' }} >
        Registered On{sortField === 'createdAt'}
      </span>
    ),
    selector: (row) => formatDate(row?.createdAt || row?.createdAt, "MM/dd/yyyy"),
    sortField: 'createdAt',
    sortable: true,
  },
  {
    name: (
      <span style={{ cursor: 'pointer', userSelect: 'none' }}   >
        Patient Name{sortField === 'last_name'}
      </span>
    ),
    selector: (row) => `${row?.first_name || ""} ${row?.middle_name?.charAt(0)?.toUpperCase() || ""} ${row?.last_name || ""}`,
    sortField: 'last_name',
    sortable: true,
  },
  {
    name: (
      <span style={{ cursor: 'pointer', userSelect: 'none' }} >
        Diagnosis
      </span>
    ),
    id: 'diagnosis',
    sortField: 'diagnosis',
    selector: (row) => row?.diagnosis,
    sortable: true,
  },
  {
    name: (
      <span style={{ cursor: 'pointer', userSelect: 'none' }}  >
        Provider{sortField === 'provider.last_name'}
      </span>
    ),
    selector: (row) => `${row?.provider?.first_name ? row?.provider?.first_name : ""} ${row?.provider?.middle_name ? row?.provider?.middle_name?.charAt(0)?.toUpperCase() : ""} ${row?.provider?.last_name ? row?.provider?.last_name : ""}`,
    sortField: 'provider.last_name',
    sortable: true,
  },
  {
    name: (
      <span style={{ cursor: 'pointer', userSelect: 'none' }}  >
        Time Spent{sortField === 'sessions.total_time_spend'}
      </span>
    ),
    selector: (row) => {
      const timeSpent = row?.sessions?.total_time_spend;
      return timeSpent ? formatTime(timeSpent) : "N/A";
    },
    sortField: 'sessions.total_time_spend',
    sortable: true,
  },
  {
    name: (
      <span style={{ cursor: 'pointer', userSelect: 'none' }}  >
        Approval{sortField === 'status'}
      </span>
    ),
    selector: (row) => row.status,
    sortField: 'status',
    sortable: true,
    cell: (row) => {
      return (<div>
        {row?.status == "active" ? (
          <div className="active-btn  mt-3">Approved</div>
        ) : (
          <div
            className="inactive-btn mt-3"
          >
            Inactive
          </div>
        )}
      </div>
      );
    },
  },
  {
    name: (
      <span style={{ cursor: 'pointer', userSelect: 'none' }}  >
        Last Active {sortField === 'lastLoginDate'}
      </span>
    ),
    selector: (row) =>
      formatDate(
        row?.lastLoginDate || row?.lastLoginDate,
        "MM/dd/yyyy"
      ),
    sortField: 'lastLoginDate',
    sortable: true,
  },
  {
    name: "Action",
    center: true, compact: true, grow: 0,
    cell: (row) => (
      <div className="d-flex align-items-center">
        {/* Flagged patient: red flag before the ⋮ */}
        {row?.is_flagged ? (
          <svg width="12" height="13" viewBox="0 0 12 13" fill="#D21F1F" aria-label="Flagged">
            <title>Flagged</title>
            <path d="M1 0.5a0.75 0.75 0 0 1 0.75 0.75V1.5h8.6a0.5 0.5 0 0 1 0.4 0.8L8.9 4.75l1.85 2.45a0.5 0.5 0 0 1-0.4 0.8H1.75v4.25a0.75 0.75 0 0 1-1.5 0V1.25A0.75 0.75 0 0 1 1 0.5Z" />
          </svg>
        ) : null}
        <CDropdown variant="" direction="dropstart">
          <CDropdownToggle size="sm">
            <FontAwesomeIcon
              icon={faEllipsis}
              rotation={90}
              size="lg"
              style={{ color: "#04470C" }}
            />
          </CDropdownToggle>
          <CDropdownMenu>
            <CDropdownItem
              onClick={() => {
                setQuestionaryModal(true);
                setRowData(row);
              }}
            >
              <FontAwesomeIcon icon={faShare} className="me-2 text-success" />
              Send Questionnaire
            </CDropdownItem>
            <CDropdownItem onClick={() => handleDiagnosisModal(row)}>
              <img loading="lazy" src={Diagnose} className="me-2" alt="Diagnose" />
              Associate Diagnosis
            </CDropdownItem>
          </CDropdownMenu>
        </CDropdown>
      </div>
    ),
  },
];

export const columnBilledStatus = ({
  navigateUserDetail,
}) => [
    {
      name: "Billing ID",
      selector: (row) => row.invoiceNumber,
      cell: (row) => (
        <span
          className="reset-password"
          style={{ cursor: "pointer", fontSize: "13px" }}
          onClick={() => navigateUserDetail(row)}
        >
          {row?.invoiceNumber}
        </span>
      ),
      sortable: true
    },
    {
      name: "Name",
      selector: (row) => row.patient_name,
      cell: (row) => (
        <div className="d-flex" data-tag="allowRowEvents">
          <div aria-hidden="true">{`${row?.patient_name}`}</div>
        </div>
      ),
      sortable: true,
    },
    {
      name: "Insurance",
      selector: (row) => row.insurance,
      cell: (row) => (
        <div className="d-flex" data-tag="allowRowEvents">
          <div aria-hidden="true">{`${row?.insurance ? row?.insurance : "-"}`}</div>
        </div>
      ),
      sortable: true,
    },
    {
      name: "CPT Codes (Units)",
      selector: (row) => row.cptCodes,
      cell: (row) => {
        // Count occurrences of each CPT code
        const countOccurrences = (arr) => {
          const counts = {};
          arr.forEach(code => {
            counts[code] = (counts[code] || 0) + 1;
          });
          return counts;
        };

        // Format the counts into "code-count" pairs
        const formatCodes = (codes) => {
          if (!Array.isArray(codes)) return "-";

          const counts = countOccurrences(codes);
          return Object.entries(counts)
            .map(([code, count]) => `${code} (${count})`)
            .join(", ");
        };

        return (
          <div className="d-flex" data-tag="allowRowEvents">
            <div aria-hidden="true">
              {row?.cptCodes ? formatCodes(row?.cptCodes) : "-"}
            </div>
          </div>
        );
      },
    },
    {
      name: "Status",
      selector: (row) => row.status,
      cell: (row) => (
        <div className="d-flex" data-tag="allowRowEvents">
          <div aria-hidden="true">
            {row?.status}
          </div>
        </div>
      ),
      sortable: true,
    },
    {
      name: "Billing Date",
      selector: (row) => {
        const dateValue =
          row?.status === "Pending"
            ? row?.createdAt
            : row?.status === "Cancelled"
              ? row?.cancelled_at
              : row?.billed_at;
        return dateValue ? formatDate(dateValue, "MM/dd/yyyy") : "-";
      },
      sortable: true,
    },    
    {
      name: "Payment Received Date",
      selector: (row) => row?.payment_received_date ? formatDateOnly(
        row?.payment_received_date || row?.payment_received_date,
        "MM/dd/yyyy"
      ) : "-"
      ,
      sortable: true,
    },
  ];

export const columnMyPatientNotes = ({ deleteModalTrue, setRowdata }) => [
  {
    name: "Notes",
    selector: (row) => row.description,
    grow: 2,
    sortable: true,
  },
  {
    name: "Call Personal Notes / Coach Notes",
    selector: (row) => row.docType,
    grow: 1,
    sortable: true,
  },

  {
    name: "Created On",
    selector: (row) => formatDate(row?.date, "MM/dd/yyyy"),
    sortable: true,
  },
  {
    name: "Action",
    center: true, compact: true, grow: 0,
    cell: (row) => (
      <div className="">
        {row.docType === "notes" ?
          <>
            <CDropdown variant="" direction="dropstart">
              <CDropdownToggle size="sm">
                <FontAwesomeIcon
                  icon={faEllipsis}
                  rotation={90}
                  size="lg"
                  style={{ color: "#04470C" }}
                />
              </CDropdownToggle>
              <CDropdownMenu>
                <CDropdownItem
                  onClick={() => { deleteModalTrue(row); setRowdata(row); }}

                >
                  <img src={DeleteIcon} className="me-2" />
                  Delete
                </CDropdownItem>
              </CDropdownMenu>
            </CDropdown> </> : "--"}

      </div>
    ),
  },
];

export const columnsProviderNotes = () => [
  {
    name: "Month",
    cell: (row) => row?.month || '-',
    sortable: true,
  },
  {
    name: "Provider Comments",
    cell: (row) => row?.comment_to_coach || '-',
    sortable: true,

  },
  {
    name: "Provider Decision",
    selector: (row) => row.providerDecision || '-',
    sortable: true,
  },
  {
    name: "Requested By",
    selector: (row) => row?.requestedBy?.name || '-',
    sortable: true,
  },
  {
    name: "Created On",
    selector: (row) => row?.createdAt ? formatDate(row?.createdAt, "MM/dd/yyyy") : '-',
    sortable: true,
  },
];


export const CustomSortIcon = ({ column, sortBy, sortOrder, handleSort }) => {
  const isActive = sortBy === column.sortField;
  const direction = isActive && sortOrder === 'asc' ? 'desc' : 'asc';

  return (
    <button
      onClick={e => {
        e.stopPropagation();
        handleSort(column.sortField, direction);
      }}
      style={{
        background: 'none',
        border: 'none',
        padding: '0 5px',
        cursor: 'pointer',
      }}
      tabIndex={-1}
    >
      <img
        src={Sorticon}
        alt="Sort"
        style={{
          width: '16px',
          filter: isActive ? 'none' : 'opacity(0.6)',
          transform: isActive && sortOrder === 'desc' ? 'rotate(180deg)' : 'none',
          transition: 'transform 0.2s',
        }}
      />
    </button>
  );
};

export const auditLogColumns = [
  {
    name: 'User Name',
    selector: row => row.actorId ? `${row.actorId.first_name || ''} ${row.actorId.middle_name?.charAt(0)?.toUpperCase() || ''} ${row.actorId.last_name || ''}`.trim() + `${row.actorId.clinic_name || ''}` : '',
    sortField: 'actorId',
  },
  {
    name: 'User Role',
    selector: row => row.actorType,
    sortField: 'actorType',
  },
  {
    name: 'Module',
    selector: row => row.targetType,
    sortField: 'targetType',
  },
  {
    name: 'Record',
    width: "350px",
    selector: row => {
      const firstName = row?.details?.after?.first_name || '';
      const lastName = row?.details?.after?.last_name || '';
      const clinicName = row?.details?.after?.clinic_name || '';
      const invoiceNumber = row?.details?.after?.successful?.[0]?.data?.invoiceNumber || '';
      const templateName = row?.details?.after?.template_name || '';
      const Chilltitle = row?.details?.after?.title || '';
      const billingPolicy = row?.details?.after?.document_name || '';
      const deleteLearn = row?.details?.before?.title || '';
      const deleteRTM = row?.details?.before?.document_name || '';
      const deleteTask = row?.details?.after?.category_name || '';
      const approval = row?.details?.approval || '';
      const diagnosis = row?.details?.diagnosis || '';
      const taskdetails = row?.details?.category || '';
      const mdNotes = row?.details?.mdNotes || '';
      const monthBilling = row?.details?.after?.invoiceNumber || '';
      const chatMdNOtes = row?.details?.task_name || '';


      const otherData = [
        firstName, lastName, clinicName, invoiceNumber, templateName,
        Chilltitle, billingPolicy, deleteLearn, deleteRTM,
        deleteTask, approval, diagnosis, taskdetails, mdNotes, monthBilling, chatMdNOtes
      ].filter(Boolean).join(' ');

      return otherData
        ? `${row.module} - ${otherData}`.trim()
        : `${row.module}`.trim();
    },
    sortField: 'module',
  },
  {
    name: 'Action',
    selector: row => row.action,
    sortField: 'action',
  },
  {
    name: 'Event Date',
    selector: row => row.timestamp
      ? formatDate(row.timestamp, "MM/dd/yyyy, hh:mm:ss a")
      : "-",
    sortField: 'timestamp',
  }
];

// Figma order: Medication Name | Use Frequency | Logged Reason | Patient Reported Benefit | Date Logged
export const EngagemenetMedicineColumns = () => {
  const medNames = (row) => {
    const list = Array.isArray(row?.flare_up_medicine)
      ? row.flare_up_medicine.filter(Boolean)
      : row?.flare_up_medicine
        ? [row.flare_up_medicine]
        : [];
    return list.length ? list.join(", ") : "--";
  };
  const wrap = (text) => (
    <div title={text} style={{ whiteSpace: "normal", wordBreak: "break-word", padding: "6px 0" }}>{text}</div>
  );
  return [
    { name: "Medication Name", selector: medNames, cell: (row) => wrap(medNames(row)), sortable: true, grow: 2 },
    { name: "Use Frequency", selector: (row) => row?.Medicine_time || "--", cell: (row) => wrap(row?.Medicine_time || "--"), sortable: true, grow: 1.5 },
    { name: "Logged Reason", selector: (row) => row?.logged || "--", sortable: true },
    {
      name: <div style={{ whiteSpace: "normal" }}>Patient Reported Benefit</div>,
      selector: (row) => (row?.helpful && row.helpful !== "N/A" ? row.helpful : row?.helpful || "--"),
      sortable: true,
      minWidth: "170px",
    },
    { name: "Date Logged", selector: (row) => (row?.log_date ? formatDateOnly(row.log_date, "MM/dd/yyyy") : "--"), sortable: true },
  ];
};


const categoryMap = {
  pain_spike: "Pain Spike",
  factors: "Factor",
};


export const EngagemenetFactorsColumns = () => [
  {
    name: 'Date Logged',
    selector: (row) => formatDate(row?.created_at, "MM/dd/yyyy"),
    sortable: true,
  },
  {
    name: 'Factor',
    selector: (row) => categoryMap[row?.category] || null,
    sortable: true,
  },
  {
    name: 'Type',
    selector: (row) => row?.type || "-",
    sortable: true,
  },
  {
    name: 'Duration',
    selector: (row) => row.duration || "-",
    sortable: true,
  },
  {
    name: 'Mood',
    selector: (row) => row.mood || "-",
    sortable: true,
  },
  {
    name: 'Influenced By',
    selector: (row) => row.influence_by || "-",
    sortable: true,
  },
   {
    name: 'Pain Intensity',
    selector: (row) => row.pain_intensity || "-",
    sortable: true,
  },  

  {
    name: 'Notes',
    selector: (row) => row.note || "-",
     cell: (row) => (
      <span title={row?.note}>
        {row?.note}
      </span>
    ),
    sortable: true,
  },
];
// Coach > Patient Engagement (Figma): Medicine Report / Migraine Patterns / Weekly Insights tables.
const wrapCell = (text) => (
  <div title={text} style={{ whiteSpace: "normal", wordBreak: "break-word", padding: "6px 0" }}>{text}</div>
);

export const CoachEngagementMedicineColumns = () => {
  // medicines[] { name, dose } -> "Sumatriptan - 50mg"
  const medNames = (row) =>
    (row?.medicines || []).map((m) => (m?.dose ? `${m?.name} - ${m.dose}` : m?.name)).filter(Boolean).join(", ") || "--";
  return [
    { name: "Date Logged", selector: (row) => (row?.log_date ? formatDateOnly(row.log_date, "MM/dd/yyyy") : "--"), sortable: true },
    { name: "Medication Name", selector: medNames, cell: (row) => wrapCell(medNames(row)), sortable: true, grow: 2 },
    { name: "Logged Reason", selector: (row) => row?.logged || "--", sortable: true },
    { name: "Patient Reported Benefit", selector: (row) => row?.helpful || "--", sortable: true, minWidth: "200px" },
  ];
};

export const CoachMigrainePatternColumns = () => [
  { name: "Date Logged", selector: (row) => formatDate(row?.created_at, "MM/dd/yyyy"), sortable: true },
  { name: "Factor", selector: (row) => row?.factor || "-", sortable: true },
  { name: "Type", selector: (row) => row?.type || "-", sortable: true },
  { name: "Influenced By", selector: (row) => row?.influence_by || "-", sortable: true },
  { name: "Notes", selector: (row) => row?.note || "-", cell: (row) => wrapCell(row?.note || "-"), sortable: true, grow: 2 },
];

export const CoachWeeklyInsightColumns = () => {
  const week = (row) =>
    row?.week_start
      ? `${formatDate(row.week_start, "MM/dd/yyyy")} - ${formatDate(row.week_end, "MM/dd/yyyy")}`
      : "--";
  return [
    { name: "Week", selector: week, sortable: true, minWidth: "250px", maxWidth: "250px" },
    { name: "Notes", selector: (row) => row?.notes || "--", cell: (row) => wrapCell(row?.notes || "--"), sortable: true, grow: 4 },
  ];
};
