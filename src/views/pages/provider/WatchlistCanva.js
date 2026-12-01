import React from "react";
import { CCloseButton, COffcanvas, COffcanvasBody, COffcanvasHeader, COffcanvasTitle } from "@coreui/react";

// Copy for the Watchlist panel. Figma only has placeholder text here, so replace this once final copy is ready.
export const WATCHLIST_DESCRIPTION =
  "Your Close Watchlist keeps the patients who need extra attention one click away. " +
  "Watchlisted patients appear in the \"My Close Watchlist\" table on your My Patients page, " +
  "so you can quickly review their pain trends, engagement and coach updates. " +
  "Add a patient when their symptoms are changing, they recently started a new plan, or their coach has raised a concern, " +
  "and remove them once they are stable again. The watchlist is personal to you and is not visible to the patient.";

// Bottom panel matching the Figma "Watchlist" frame: handle, title, round close button, divider and description.
const WatchlistCanva = ({ visible, onClose, description = WATCHLIST_DESCRIPTION, isWatchlisted, onToggleWatchlist }) => (
  <COffcanvas
    className="ps-3 pe-3 pb-2 offcanvas_add_user_auto"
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
      <COffcanvasTitle className="text-black fw-semibold">Watchlist</COffcanvasTitle>
      <CCloseButton className="text-reset modal-close-cross" onClick={onClose} />
    </COffcanvasHeader>
    <COffcanvasBody className="pt-4">
      <p className="mb-0" style={{ fontSize: 14, lineHeight: "21px", color: "#4F4F4F" }}>
        {description}
      </p>
      {onToggleWatchlist && (
        <div className="text-end mt-4">
          <button className="btn add-practs-btn" onClick={onToggleWatchlist}>
            {isWatchlisted ? "Remove From Watchlist" : "Add To Watchlist"}
          </button>
        </div>
      )}
    </COffcanvasBody>
  </COffcanvas>
);

export default WatchlistCanva;
