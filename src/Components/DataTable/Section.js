import React from "react";
import DataTable from "./DataTable";
import Addbutton from "../../assets/icons/plus.png";
import Sorticon from "../../assets/icons/sort.png";
import PaginationComponent from "../../utils/Pagination";


const Section = ({ title, columns, loading, data, customStyles, onCreateClick, userType, handleChangePage, rowsPerPage, handleChangeRowsPerPage, page }) => (
  <div className={userType === "coach" ? "pr-section" : "mt-4"}>
    <div className="d-flex justify-content-between align-items-center">
      {userType === "coach" ? (
        <h6 className="pr-section-title">{title}</h6>
      ) : (
        <h6>
          <strong>{title}</strong>
        </h6>
      )}
      {/* Figma: coaches see "Create New" too */}
      <button className={userType === "coach" ? "pr-add" : "add-bt-wid-def flex-items-center"} onClick={onCreateClick}>
        <img loading="lazy" src={Addbutton} height={12} width={14} className="" alt="" />
        <span className="ms-1">Create New</span>
      </button>
    </div>
    <div className={userType === "coach" ? "pr-table" : "mt-3"}>
      <DataTable
        columns={columns}
        data={data?.data}
        progressPending={loading}
        customStyles={customStyles}
        responsive
        sortIcon={<img loading="lazy" src={Sorticon} alt="" />}
      />
    </div>
    <PaginationComponent
      totalRecords={data?.totalRecords}
      page={page}
      rowsPerPage={rowsPerPage}
      handleChangePage={handleChangePage}
      handleChangeRowsPerPage={handleChangeRowsPerPage}
    />
  </div>
);

export default Section;
