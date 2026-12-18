import React, { useEffect, useState } from "react";
import { useGetPatientByIdQuery } from "../../../../../redux/apis/allPatient_api";
import { useSelector } from "react-redux";
import { TablePagination } from "@mui/material";
import "./ExportManage.scss";

const CoachReports = () => {

  const coachReport = useSelector((state) => state?.allPatients?.patient?.patientData);
  const paginationCoachReport = useSelector((state) => state?.allPatients?.patient?.pagination);
  const patientId = useSelector((state) => state?.allPatients?.patient?.patientData?._id);

  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // eslint-disable-next-line no-unused-vars
  const { data: patientDatas, refetch } = useGetPatientByIdQuery({ id: patientId, graphType: "Login_data", page: currentPage, rowsPerPage: rowsPerPage, currentTab: "coach_report" });

  useEffect(() => {
    if (patientId) {
      refetch();
    }
  }, [patientId]);

  const handlePageChange = (event, newPage) => {
    setCurrentPage(newPage + 1);
  };

  const handleRowsPerPageChange = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    handlePageChange(null, 0);
  };

  // Figma "Export Management_Coach Report": the coach's report text, newest first.
  const reports = [...(coachReport?.coach_to_mdreport || [])].sort(
    (a, b) => new Date(b?.created_on || 0) - new Date(a?.created_on || 0)
  );

  return (
    <div className="em-reports">
      {reports.length ? (
        reports.map((r, i) => (
          <p key={r?._id || i} className="em-report">
            {r?.description || r?.report_name || "--"}
          </p>
        ))
      ) : (
        <p className="em-report em-empty">No coach reports yet.</p>
      )}
      {paginationCoachReport?.coachToMdreport?.totalRecords > rowsPerPage ? (
        <div className="d-flex justify-content-end mt-3">
          <TablePagination
            component="div"
            count={paginationCoachReport?.coachToMdreport?.totalRecords}
            page={currentPage - 1}
            onPageChange={handlePageChange}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={handleRowsPerPageChange}
            rowsPerPageOptions={[5, 10, 15, 20]}
          />
        </div>
      ) : null}
    </div>
  );
};

export default CoachReports;
