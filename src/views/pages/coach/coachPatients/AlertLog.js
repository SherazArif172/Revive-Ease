///////////////Active log/////////////////
import React, { useEffect } from "react";
import DataTable from "../../../../Components/DataTable/DataTable";
import Sorticon from "../../../../assets/icons/sort.png";
import { formatDate } from "../../../../utils/dateUtils";
import { useGetCoachAlerLogQuery } from "../../../../redux/apis/patient_coach_api";
import { useSelector } from "react-redux";

const ALERT_TABLE_STYLES = {
  headRow: { style: { backgroundColor: "#007E9E", minHeight: "48px", borderBottom: "none" } },
  headCells: {
    style: {
      color: "#fff",
      fontFamily: "Montserrat, sans-serif",
      fontSize: "14px",
      fontWeight: 500,
      paddingLeft: "16px",
      paddingRight: "12px",
      borderRight: "0.5px solid #fff",
    },
  },
  rows: {
    style: {
      minHeight: "53px",
      color: "#626262",
      fontFamily: "Montserrat, sans-serif",
      fontSize: "14px",
      fontWeight: 500,
      "&:not(:last-of-type)": { borderBottom: "1px solid #e4e4e4" },
    },
  },
  cells: { style: { paddingLeft: "16px", paddingRight: "12px", paddingTop: "12px", paddingBottom: "12px" } },
};

const AlertLog = ({ patientData }) => {

  const alertLog = useSelector((state) => state?.allCoach?.alertLog);
  const id = useSelector((state) => state?.user?.id);

  // eslint-disable-next-line no-unused-vars
  const { data: coachAlertLog, refetch } = useGetCoachAlerLogQuery({coachId: id, providerId: patientData?.provider?._id, patientId: patientData?._id});

  useEffect(() => {
    if (alertLog !== null) {
      refetch();
    }
  }, []);

  // Figma "Log_Alert": full message, green Active / red In-active, receiver, "12/08/2023, 01:30 am".
  const isActive = (status) => /^active$/i.test(String(status || "").trim());
  const columns = [
    {
      name: "Alert Description",
      selector: (row) => row?.message || "",
      cell: (row) => <span className="lg-wrap-text">{row?.message || "--"}</span>,
      sortable: true,
      grow: 3,
    },
    {
      name: "Status",
      selector: (row) => row?.status || "",
      sortable: true,
      cell: (row) => (
        <span style={{ color: isActive(row?.status) ? "#149819" : "#B91616", fontWeight: 600 }}>
          {row?.status ? (isActive(row.status) ? "Active" : "In-active") : "--"}
        </span>
      ),
    },
    {
      name: "Receiver",
      selector: (row) => {
        const name = (p) => [p?.first_name, p?.last_name].filter(Boolean).join(" ");
        if (row?.patient_id) return name(row.patient_id) || "--";
        if (row?.provider_id) return `${name(row.provider_id)} (Provider)`;
        return "--";
      },
      sortable: true,
    },
    {
      name: "Sent On",
      selector: (row) => row?.createdAt || "",
      format: (row) => (row?.createdAt ? formatDate(row.createdAt, "MM/dd/yyyy, hh:mm a").toLowerCase() : "--"),
      sortable: true,
    },
  ];
  return (
    <div className="lg-table">
      <DataTable
        columns={columns}
        data={alertLog?.alertData}
        customStyles={ALERT_TABLE_STYLES}
        responsive
        sortIcon={<img loading="lazy" src={Sorticon} alt="" />}
      />
    </div>
  );
};

export default AlertLog;
