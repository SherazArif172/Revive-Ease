import React from "react";
import DocSheet from "./DocSheet";

// RTM Guidelines "Create New" (Figma DocSheet).
const RTMGuidelinesSection = ({ btnDisableRtm, onclose, errors, setErrors, setRtmGuidelinesDetails, rtmGuidelinesDetails, createCanvaRTMGuidelines, handleGuidelinesSubmit, isEditMode }) => (
  <DocSheet
    visible={createCanvaRTMGuidelines}
    details={rtmGuidelinesDetails}
    setDetails={setRtmGuidelinesDetails}
    errors={errors}
    setErrors={setErrors}
    onSubmit={handleGuidelinesSubmit}
    isEditMode={isEditMode}
    onClose={onclose}
    disabled={btnDisableRtm}
  />
);

export default RTMGuidelinesSection;
