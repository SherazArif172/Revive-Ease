// Coach > Patient > "Assign Journey" bottom sheet — layout per Figma node 81:15672.
// Same sheet styles as "Assign New Task" (AddPatient.scss + AssignNewTaskCoach.scss).
import React, { useEffect, useState } from "react";
import { COffcanvas } from "@coreui/react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { useGetAllTemplateQuery } from "../../../../redux/apis/patient_coach_api";
import { useUpdateClinicUserMutation } from "../../../../redux/apis/clinic_api";
import { convertLocalDateToUTC } from "../../../../utils/dateUtils";
import { RangeInput as DateInput } from "./AssignNewTaskCoach";
import CloseIcon from "../../../../assets/icons/figma/close-circle.svg";
import ChevronDown from "../../../../assets/icons/figma/chevron-down.svg";
import "../../admin/patients/AddPatient.scss";
import "./AssignNewTaskCoach.scss";

const selectStyle = { backgroundImage: `url(${ChevronDown})` };

// Today at noon, so the same calendar day is sent in every timezone.
const todayNoon = () => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  return d;
};

const AssignModal = ({ onClose, assignTemplateCanva, refetch, patientId: patientIdProp }) => {
  const storedPatientId = useSelector((state) => state?.allPatients?.patient?.patientData?._id);
  const patientId = patientIdProp || storedPatientId;
  const actorType = useSelector((state) => state.user?.userType);
  const actorId = useSelector((state) => state.user?.id);
  const templateListStore = useSelector((state) => state?.allCoach?.template?.data);

  const [templateId, setTemplateId] = useState("");
  const [templateDate, setTemplateDate] = useState(todayNoon);
  const [errors, setErrors] = useState({});

  const { data: templatesRes, isFetching: templatesLoading } = useGetAllTemplateQuery(
    { page: 1, rowsPerPage: 100, patient_id: patientId, actorId, actorType },
    { skip: !patientId }
  );
  const templateList = templatesRes?.data || templateListStore || [];

  const [updateTemplate, { isLoading }] = useUpdateClinicUserMutation();

  // Fresh form each time the sheet opens.
  useEffect(() => {
    if (assignTemplateCanva) {
      setTemplateId("");
      setTemplateDate(todayNoon());
      setErrors({});
    }
  }, [assignTemplateCanva]);

  const close = () => {
    setErrors({});
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!templateId) next.templateId = "Please select a journey";
    if (!templateDate) next.date = "Please select a start date";
    setErrors(next);
    if (Object.keys(next).length) return;

    // Date only (no time) in UTC, as before.
    const utcDateString = convertLocalDateToUTC(templateDate, false);
    if (!utcDateString) {
      setErrors({ date: "Invalid date selected." });
      return;
    }

    try {
      await updateTemplate({
        userId: patientId,
        updateData: {
          assignedTemplate: { template_id: templateId, date: utcDateString, actorId, actorType },
        },
      }).unwrap();
      toast.success("Journey task assigned successfully!");
      refetch?.();
      close();
    } catch (err) {
      toast.error(err?.data?.message || "Unable to assign the journey.");
    }
  };

  const placeholder = templatesLoading
    ? "Loading..."
    : templateList.length
      ? "Select Journey"
      : "No Journey Found";

  return (
    <COffcanvas
      className="add-patient-sheet assign-task-sheet"
      placement="bottom"
      backdrop="static"
      visible={assignTemplateCanva}
      onHide={close}
    >
      <div className="ap-inner">
        <div className="ap-handle" />
        <div className="ap-head">
          <p className="ap-title">Assign Journey</p>
          <button type="button" className="ap-close" aria-label="Close" onClick={close}>
            <img src={CloseIcon} alt="" />
          </button>
        </div>

        <form className="ap-form" onSubmit={handleSubmit} noValidate>
          <div className="ap-row">
            <div className="ap-field">
              <p className="ap-label">Journey</p>
              <select
                className="ap-input"
                style={selectStyle}
                value={templateId}
                onChange={(e) => {
                  setTemplateId(e.target.value);
                  setErrors((p) => ({ ...p, templateId: null }));
                }}
              >
                <option value="">{placeholder}</option>
                {templateList.map((t) => (
                  <option key={t?._id} value={t?._id}>
                    {t?.template_name}
                  </option>
                ))}
              </select>
              {errors.templateId && <p className="ap-error">{errors.templateId}</p>}
            </div>

            <div className="ap-field">
              <p className="ap-label">Start Date *</p>
              <DatePicker
                selected={templateDate}
                minDate={new Date()}
                onChange={(date) => {
                  if (!date) {
                    setTemplateDate(null);
                    return;
                  }
                  const d = new Date(date);
                  d.setHours(12, 0, 0, 0); // keep same calendar day across timezones
                  setTemplateDate(d);
                  setErrors((p) => ({ ...p, date: null }));
                }}
                dateFormat="MM/dd/yyyy"
                placeholderText="Select start date"
                customInput={<DateInput />}
                wrapperClassName="ant-range-wrap"
                popperPlacement="top-end"
                portalId="ant-datepicker-portal"
                popperClassName="ant-datepicker-popper"
              />
              {errors.date && <p className="ap-error">{errors.date}</p>}
            </div>
          </div>

          <div className="ap-actions">
            <button type="button" className="ap-cancel" onClick={close}>Cancel</button>
            <button type="submit" className="ap-submit" disabled={isLoading}>
              {isLoading ? "Assigning..." : "Assign"}
            </button>
          </div>
        </form>
      </div>
    </COffcanvas>
  );
};

export default AssignModal;
