import React from "react";
import DocSheet from "./DocSheet";

// Billing Policies "Create New" (Figma DocSheet).
const BillingPoliciesSection = ({ btnDisable, onclose, createCanva, errors, setErrors, setBillingDetails, billingDetails, handleBillingSubmit, isEditMode }) => (
  <DocSheet
    visible={createCanva}
    details={billingDetails}
    setDetails={setBillingDetails}
    errors={errors}
    setErrors={setErrors}
    onSubmit={handleBillingSubmit}
    isEditMode={isEditMode}
    onClose={onclose}
    disabled={btnDisable}
  />
);

export default BillingPoliciesSection;
