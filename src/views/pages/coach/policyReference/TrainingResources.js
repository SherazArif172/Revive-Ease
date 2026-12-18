import React from "react";
import DocSheet from "./DocSheet";

// Training Resources "Create New" (Figma DocSheet).
const TrainingResources = ({ btnDisableTR, onclose, setErrors, errors, createCanvatrainingResources, setTrainingResourcesDetails, trainingResourceDetails, handleTrainingResourcesSubmit, isEditMode }) => (
  <DocSheet
    visible={createCanvatrainingResources}
    details={trainingResourceDetails}
    setDetails={setTrainingResourcesDetails}
    errors={errors}
    setErrors={setErrors}
    onSubmit={handleTrainingResourcesSubmit}
    isEditMode={isEditMode}
    onClose={onclose}
    disabled={btnDisableTR}
  />
);

export default TrainingResources;
