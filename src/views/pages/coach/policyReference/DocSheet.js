import React from "react";
import { COffcanvas } from "@coreui/react";
import "./ResourceForm.scss";

// Figma "Create New" sheet for Billing Policies / RTM Guidelines / Training Resources:
// Document Name, Description, Body Text, Cancel / Assign.
const DocSheet = ({ visible, details, setDetails, errors, setErrors, onSubmit, isEditMode, onClose, disabled }) => {
  const set = (key) => (e) => {
    setDetails({ ...details, [key]: e.target.value });
    if (key === "document_name") setErrors({ ...errors, document_name: e.target.value.trim() ? "" : "Document name is required." });
  };
  const error = errors?.requiredField || errors?.document_name;

  return (
    <COffcanvas className="rf-sheet" backdrop="static" placement="bottom" visible={visible} onHide={onClose}>
      {visible && (
        <div className="rf">
          <span className="rf-handle" />
          <div className="rf-head">
            <h5>{isEditMode ? "Edit" : "Create New"}</h5>
            <button type="button" className="rf-close" aria-label="Close" onClick={onClose}>
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                <path d="M1 1l12 12M13 1L1 13" stroke="#3D4562" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <div className="rf-grid">
            <div className="rf-field">
              <label>Document Name</label>
              <input className="rf-input" value={details?.document_name || ""} onChange={set("document_name")} />
            </div>
            <div className="rf-field">
              <label>Description</label>
              <input className="rf-input" value={details?.description || ""} onChange={set("description")} />
            </div>
            <div className="rf-field rf-wide">
              <label>Body Text</label>
              <textarea className="rf-input rf-area" rows={6} value={details?.body_text || ""} onChange={set("body_text")} />
            </div>
          </div>
          <div className="rf-actions">
            {error ? <span className="rf-error">{error}</span> : null}
            <button type="button" className="rf-cancel" onClick={onClose}>Cancel</button>
            <button type="button" className="rf-add" disabled={disabled || !!errors?.document_name} onClick={onSubmit}>
              {isEditMode ? "Update" : "Assign"}
            </button>
          </div>
        </div>
      )}
    </COffcanvas>
  );
};

export default DocSheet;
