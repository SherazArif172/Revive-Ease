import { COffcanvas } from "@coreui/react";
import { TablePagination } from "@mui/material";
import React, { useState } from "react";
import DataTable from "../../../../Components/DataTable/DataTable";
import { useSelector } from "react-redux";
import Addbutton from "../../../../assets/icons/plus.png";
import Sorticon from "../../../../assets/icons/sort.png";
import { createColumnsPatientUsefull } from "../../../../Components/DataTable/commonColumn";
import { customStylesChill, customStylesPolicy } from "../../../../Components/DataTable/CustomStyle";
import DeleteModal from "../../../../Components/Modal/DeleteModal";
import {
  useDeleteActivityMutation,
  useGetAllActivityQuery,
  useUpdateActivityMutation,
} from "../../../../redux/apis/activity_api";
import {
  useDeleteChillMutation,
  useGetAllChillQuery,
  useUpdateChillMutation,
} from "../../../../redux/apis/chill_api";
import {
  useDeleteLearnMutation,
  useGetAllLearnQuery,
  useUpdateLearnMutation,
} from "../../../../redux/apis/learn_api";
import {
  useDeleteTipsMutation,
  useGetAllTipsQuery,
  useUpdateTipsMutation
} from "../../../../redux/apis/tips_api";
import ResourceForm from "./ResourceForm";



// Figma section names for the coach screen.
const FIGMA_TITLES = { Relax: "Chill", Move: "Activity", Learn: "Learn", Tips: "Tips" };

const PatientUseful = () => {
  const id = useSelector((state) => state?.user?.id);
  const chillData = useSelector(
    (state) => state?.allPatientUseFullResources?.chillData
  );
  const activityData = useSelector(
    (state) => state?.allPatientUseFullResources?.activityData
  );
  const learnData = useSelector(
    (state) => state?.allPatientUseFullResources?.learnData
  );
  const tipsData = useSelector(
    (state) => state?.allPatientUseFullResources?.tipsData
  );
  const userType = useSelector((state) => state?.user?.userType);
  const isCoach = userType === "coach";

  const subHeaderComponentMemo = "";
  const [createCanva, setCreateCanva] = useState(false);
  const [selectedSection, setSelectedSection] = useState("");
  const [isDeleteModalOpen, setDeleteModalOpen] = useState(false);
  const [editCanva, setEditCanva] = useState(false);
  const [selectedRow, setSelectedRow] = useState(null);
  const [selectedData, setSelectedData] = useState(null);
  const [pagination, setPagination] = useState({
    Chill: { page: 1, rowsPerPage: 10 },
    Activity: { page: 1, rowsPerPage: 10 },
    Learn: { page: 1, rowsPerPage: 10 },
    Tips: { page: 1, rowsPerPage: 10 },
  });

  // eslint-disable-next-line no-unused-vars
  const { getChillList, isLoading: isChillLoading } = useGetAllChillQuery({
    page: pagination?.Chill?.page,
    rowsPerPage: pagination?.Chill?.rowsPerPage,
    actorId: id,
    actorType: userType
  }, { refetchOnMountOrArgChange: true });

  const [deleteChill] = useDeleteChillMutation();
  const [updateChill] = useUpdateChillMutation();

  // eslint-disable-next-line no-unused-vars
  const { getActivityList, isLoading: isActivityLoading } = useGetAllActivityQuery({
    page: pagination?.Activity?.page,
    rowsPerPage: pagination?.Activity?.rowsPerPage,
    actorId: id,
    actorType: userType
  }, { refetchOnMountOrArgChange: true });
  const [deleteActivity] = useDeleteActivityMutation();
  const [updateActivity] = useUpdateActivityMutation();

  // eslint-disable-next-line no-unused-vars
  const { getAllLearn, isLoading: isLearnLoading } = useGetAllLearnQuery({
    page: pagination?.Learn?.page,
    rowsPerPage: pagination?.Learn?.rowsPerPage,
    actorId: id,
    actorType: userType
    }, { refetchOnMountOrArgChange: true });
  const [deleteLearn] = useDeleteLearnMutation();
  const [updateLearn] = useUpdateLearnMutation();

  // eslint-disable-next-line no-unused-vars
  const { getAllTips, isLoading: isTipLoading } = useGetAllTipsQuery({
    page: pagination?.Tips?.page,
    rowsPerPage: pagination?.Tips?.rowsPerPage,
    actorId: id,
    actorType: userType
  }, { refetchOnMountOrArgChange: true });
  const [deleteTips] = useDeleteTipsMutation();
  const [updateTips] = useUpdateTipsMutation();



  const array = ["Relax", "Move", "Learn", "Tips"];

  // Map section names to pagination keys
  const getPaginationKey = (section) => {
    if (section === "Relax") return "Chill";
    if (section === "Move") return "Activity";
    return section; // "Learn" and "Tips" match
  };

  const handleChangePage = (section) => (event, newPage) => {
    const paginationKey = getPaginationKey(section);
    setPagination((prev) => ({
      ...prev,
      [paginationKey]: { ...prev[paginationKey], page: newPage + 1 },
    }));
  };

  const handleChangeRowsPerPage = (section) => (event) => {
    const paginationKey = getPaginationKey(section);
    setPagination((prev) => ({
      ...prev,
      [paginationKey]: {
        ...prev[paginationKey],
        rowsPerPage: parseInt(event.target.value, 10),
        page: 1,
      },
    }));
  };

  // Section name ("Relax"/"Move"/...) or edit type ("chill"/...) -> form type.
  const TYPE_OF = { Relax: "chill", Move: "activity", Learn: "learn", Tips: "tips" };
  const formType = TYPE_OF[selectedSection] || selectedSection;
  const sectionCount = (type) =>
    ({ chill: chillData?.totalRecords, activity: activityData?.totalRecords, learn: learnData?.totalRecords, tips: tipsData?.totalRecords }[type]);
  const closeForm = () => {
    setCreateCanva(false);
    setEditCanva(false);
    setSelectedData(null);
  };

  const handleEdit = (row, section) => {
    setSelectedSection(section);
    setSelectedData(row);
    setEditCanva(true);
  };


  const handleDelete = (row, entityType) => {
    const confirmHandler = () => {
      if (entityType === "chill") {
        handleDeleteConfirmChill(row._id);
      } else if (entityType === "activity") {
        handleDeleteConfirmActivity(row._id);
      } else if (entityType === "learn") {
        handleDeleteConfirmLearn(row._id);
      } else if (entityType === "tips") {
        handleDeleteConfirmTips(row._id);
      }
    };
    setSelectedRow({
      content: `Are you sure you want to delete the ${entityType} "${row?.title}"?`,
      confirmHandler,
    });
    setDeleteModalOpen(true);
  };

  const onClose = () => {
    setDeleteModalOpen(false);
  };

  const handleStatusChange = (row, entityType) => {
    if (entityType === "chill") {
      let payload = {
        status: row?.status === "active" ? "inactive" : "active",
      };
      updateChill({ data: payload, id: row._id, status: "status" });
    }
    if (entityType === "activity") {
      let payload = {
        status: row?.status === "active" ? "inactive" : "active",
      };
      updateActivity({ data: payload, id: row._id, status: "status" });
    }
    if (entityType === "learn") {
      let payload = {
        status: row?.status === "active" ? "inactive" : "active",
      };
      updateLearn({ data: payload, id: row._id, status: "status" });
    }
    if (entityType === "tips") {
      let payload = {
        status: row?.status === "active" ? "inactive" : "active",
      };
      updateTips({ data: payload, id: row._id, status: "status" });
    }
  };

  const chillColumns = createColumnsPatientUsefull(
    handleDelete,
    handleEdit,
    "chill",
    userType,
    handleStatusChange
  );
  const activityColumns = createColumnsPatientUsefull(
    handleDelete,
    handleEdit,
    "activity",
    userType,
    handleStatusChange
  );
  const learnColumns = createColumnsPatientUsefull(
    handleDelete,
    handleEdit,
    "learn",
    userType,
    handleStatusChange
  );
  const tipsColumns = createColumnsPatientUsefull(
    handleDelete,
    handleEdit,
    "tips",
    userType,
    handleStatusChange
  );

  const handleCreateNewClick = (section) => {
    setSelectedSection(section);
    setTimeout(() => {
      setCreateCanva(true);
    }, 200);


  };

  const handleDeleteConfirmChill = (rowId) => {
    setDeleteModalOpen(false);
    deleteChill({ id: rowId, actorId: id, actorType: userType });
  };

  const handleDeleteConfirmActivity = (rowId) => {
    setDeleteModalOpen(false);
    deleteActivity({ id: rowId, actorId: id, actorType: userType });
  };

  const handleDeleteConfirmLearn = (rowId) => {
    setDeleteModalOpen(false);
    deleteLearn({ id: rowId, actorId: id, actorType: userType });
  };

  const handleDeleteConfirmTips = (rowId) => {
    setDeleteModalOpen(false);
    deleteTips({ id: rowId, actorId: id, actorType: userType });
  };



  return (
    <>
      {array?.map((section) => {
        const tableData =
          section === "Relax"
            ? chillData?.chills ?? []
            : section === "Move"
              ? activityData?.data ?? []
              : section === "Learn"
                ? learnData?.data ?? []
                : tipsData?.data ?? [];
        return (
          <div className={isCoach ? "pr-section" : "mt-4"} key={section}>
            <div className="d-flex justify-content-between align-items-center">
              {isCoach ? (
                <h6 className="pr-section-title">{FIGMA_TITLES[section] || section}</h6>
              ) : (
                <h6>
                  <strong>{section}</strong>
                </h6>
              )}
              {/* Figma: coaches see "Add New" too */}
              <button
                className={isCoach ? "pr-add" : "add-bt-wid-def d-flex align-items-center"}
                onClick={() => handleCreateNewClick(section)}
              >
                <img loading="lazy" src={Addbutton} height={14} width={14} className="ms-1" alt="" />
                <span className="ms-2">Add New</span>
              </button>
            </div>
            <div className={isCoach ? "pr-table" : "mt-3"}>
              <DataTable
                columns={
                  section === "Relax"
                    ? chillColumns
                    : section === "Move"
                      ? activityColumns
                      : section === "Learn"
                        ? learnColumns
                        : tipsColumns
                }
                data={tableData}
                progressPending={
                  section === "Relax"
                    ? isChillLoading
                    : section === "Move"
                      ? isActivityLoading
                      : section === "Learn"
                        ? isLearnLoading
                        : isTipLoading
                }
                customStyles={isCoach ? customStylesPolicy : customStylesChill}
                subHeaderComponent={subHeaderComponentMemo}
                responsive
                sortIcon={<img loading="lazy" src={Sorticon} />}
              />
            </div>
            <div
              className="mt-3 mb-5"
              style={{ display: "flex", justifyContent: "end" }}
            >
              {((section === "Move" && activityData?.totalRecords > 0) ||
                (section === "Tips" && tipsData?.totalRecords > 0) ||
                (section === "Relax" && chillData?.totalRecords > 0) ||
                (section === "Learn" && learnData?.totalRecords > 0)) && (
                  <TablePagination
                    component="div"
                    count={
                      section === "Relax"
                        ? chillData?.totalRecords ?? 0
                        : section === "Move"
                          ? activityData?.totalRecords ?? 0
                          : section === "Learn"
                            ? learnData?.totalRecords ?? 0
                            : tipsData?.totalRecords ?? 0
                    }
                    page={(pagination[getPaginationKey(section)]?.page ?? 1) - 1}
                    onPageChange={handleChangePage(section)}
                    rowsPerPage={pagination[getPaginationKey(section)]?.rowsPerPage ?? 10}
                    onRowsPerPageChange={handleChangeRowsPerPage(section)}
                    rowsPerPageOptions={[5, 10, 15, 20 , 50]}
                  />
                )}
            </div>
          </div>
        );
      })}

      {/* Figma "ADD New" / "ADD Tip" sheet (also used for Edit) */}
      <COffcanvas
        className="rf-sheet"
        backdrop="static"
        placement="bottom"
        visible={createCanva || editCanva}
        onHide={closeForm}
      >
        {(createCanva || editCanva) && (
          <ResourceForm
            key={`${formType}-${editCanva ? selectedData?._id : "new"}`}
            type={formType}
            row={editCanva ? selectedData : null}
            hierarchyCount={(sectionCount(formType) || 0) + (editCanva ? 0 : 1)}
            learnItems={learnData?.data || []}
            onDone={closeForm}
          />
        )}
      </COffcanvas>

      <DeleteModal
        onClose={onClose}
        onConfirm={selectedRow?.confirmHandler}
        deleteModal={isDeleteModalOpen}
        content={selectedRow?.content}
      />
    </>
  );
};

export default PatientUseful;
