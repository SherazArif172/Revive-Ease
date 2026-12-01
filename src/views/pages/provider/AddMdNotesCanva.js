import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { CCloseButton, COffcanvas, COffcanvasBody, COffcanvasHeader, COffcanvasTitle } from "@coreui/react";
import { usePostMdNotesMutation } from "../../../redux/apis/md_notes_api";

// The backend requires a task name; the Figma "add" panel only has the note text, so new notes use this.
const DEFAULT_TASK_NAME = "MD Notes";

// "Add MD Notes" bottom panel matching the Figma "MD notes" frame: handle, title, round close button,
// divider, a single note textarea and Cancel / Submit. Editing still uses MDNotesCanva.
const AddMdNotesCanva = ({ visible, onClose, patientId, refetch }) => {
  const [addMdNotes, { isLoading }] = usePostMdNotesMutation();
  const actorId = useSelector((state) => state?.user?.id);
  const actorType = useSelector((state) => state?.user?.userType);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (visible) {
      setNote("");
      setError("");
    }
  }, [visible]);

  const handleSubmit = () => {
    const text = note.trim();
    if (!text) {
      setError("Please enter a note");
      return;
    }
    addMdNotes({ user_id: patientId, task_name: DEFAULT_TASK_NAME, description: text, actorId, actorType })
      .unwrap()
      .then(() => {
        refetch && refetch();
        onClose();
      })
      .catch(() => {}); // the API layer already shows an error toast
  };

  return (
    <COffcanvas
      className="ps-3 pe-3 pb-2 offcanvas_add_user_auto"
      backdrop="static"
      placement="bottom"
      visible={visible}
      onHide={onClose}
    >
      <div className="d-flex justify-content-center pt-3">
        <span
          aria-hidden="true"
          style={{ width: 64, height: 8, borderRadius: 8, backgroundColor: "#D6D8E7" }}
        />
      </div>
      <COffcanvasHeader className="pb-3" style={{ borderBottom: "1px solid #F1F1F4" }}>
        <COffcanvasTitle className="text-black fw-semibold">MD Notes</COffcanvasTitle>
        <CCloseButton className="text-reset modal-close-cross" onClick={onClose} />
      </COffcanvasHeader>

      <COffcanvasBody className="pt-4">
        <textarea
          className="form-control"
          rows={4}
          placeholder="Enter MD notes here"
          value={note}
          onChange={(e) => {
            setNote(e.target.value);
            if (error) setError("");
          }}
          style={{ border: "1px solid #D9D9D9", borderRadius: 4, fontSize: 14, resize: "vertical" }}
        />
        {error && <div className="text-danger mt-2" style={{ fontSize: 13 }}>{error}</div>}

        <div className="d-flex justify-content-end gap-3 mt-4">
          <button
            type="button"
            className="modal-close"
            style={{ height: 45, minWidth: 110, fontSize: 16 }}
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn add-practs-btn"
            style={{ height: 45, minWidth: 122, fontSize: 16 }}
            onClick={handleSubmit}
            disabled={isLoading}
          >
            Submit
          </button>
        </div>
      </COffcanvasBody>
    </COffcanvas>
  );
};

export default AddMdNotesCanva;
