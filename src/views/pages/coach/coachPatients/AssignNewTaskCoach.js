// Coach > Patient > "Assign New Task" bottom sheet — layout per Figma node 81:15560.
// Figma fields → API:
//   Task Category      → category_name (Relax / Chill / Learn)
//   Task Sub-category  → the video for that category (video_url)
//   Date Range         → the task is assigned once for every day in the range
import React, { forwardRef, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { COffcanvas } from "@coreui/react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { useSelector } from "react-redux";
import {
  useAssignTaskMutation,
  useGetVideoDataQuery,
} from "../../../../redux/apis/patient_coach_api";
import { convertLocalDateToUTC } from "../../../../utils/dateUtils";
import CloseIcon from "../../../../assets/icons/figma/close-circle.svg";
import ChevronDown from "../../../../assets/icons/figma/chevron-down.svg";
import Dateicon from "../../../../assets/icons/calendar-new.png";
import "../../admin/patients/AddPatient.scss";
import "./AssignNewTaskCoach.scss";

const CATEGORY_OPTIONS = ["Relax", "Chill", "Learn"];
const MAX_RANGE_DAYS = 31;
const selectStyle = { backgroundImage: `url(${ChevronDown})` };

const EMPTY_FORM = { taskCategory: "", video_url: "", startDate: null, endDate: null };

// Some videos are saved with their YouTube id as the title (e.g. "U3ivQqmX6Ac" for
// youtube.com/shorts/u3ivQqmX6Ac). Those get a readable name instead.
export const isIdTitle = ({ title, video_url }) => {
  const t = String(title || "").trim();
  if (!t) return true;
  const id = (String(video_url).match(/(?:v=|shorts\/|youtu\.be\/|embed\/)([\w-]{6,})/) || [])[1];
  return (!!id && t.toLowerCase() === id.toLowerCase()) || /^[\w-]{10,12}$/.test(t) && !/\s/.test(t) && /\d|[A-Z].*[A-Z]/.test(t.slice(1));
};

// Each day from start to end (inclusive), keeping the current time of day.
const daysInRange = (start, end) => {
  if (!start) return [];
  const last = end || start;
  const now = new Date();
  const days = [];
  const d = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  while (d <= last && days.length < MAX_RANGE_DAYS) {
    days.push(new Date(d.getFullYear(), d.getMonth(), d.getDate(), now.getHours(), now.getMinutes(), now.getSeconds()));
    d.setDate(d.getDate() + 1);
  }
  return days;
};

// Date Range field: text + calendar icon, opens the picker, no typing.
export const RangeInput = forwardRef(({ value, onClick, placeholder }, ref) => (
  <button type="button" className="ap-input ant-range" onClick={onClick} ref={ref}>
    {/* Figma shows "12/08/2024 -12/10/2024" */}
    <span className={value ? "ant-range-value" : "ant-range-placeholder"}>{value ? value.replace(" - ", " -") : placeholder}</span>
    <img src={Dateicon} alt="" width={16} height={16} />
  </button>
));

RangeInput.displayName = "RangeInput";

const AssignTaskCanvas = ({ assignCanva, patientId, refetch, onClose }) => {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const userType = useSelector((state) => state?.user?.userType);
  const actorId = useSelector((state) => state?.user?.id);
  const [assignTask] = useAssignTaskMutation();

  // Videos for the chosen category. Learn videos need learning_category=Revive_Edge.
  const { data: videosData, isFetching: videosLoading } = useGetVideoDataQuery(
    {
      category: form.taskCategory,
      learningCategory: form.taskCategory === "Learn" ? "Revive_Edge" : undefined,
    },
    { skip: !form.taskCategory }
  );

  const videos = useMemo(() => {
    const d = videosData?.data ?? videosData?.videos ?? videosData;
    const list = Array.isArray(d) ? d : Array.isArray(d?.videos) ? d.videos : [];
    return list
      .map((v) => ({ ...v, video_url: v?.video_url || v?.url || "", title: v?.title || v?.name || "" }))
      .filter((v) => v.video_url)
      .map((v, i) => ({ ...v, title: isIdTitle(v) ? `${form.taskCategory} Session ${i + 1}` : v.title }));
  }, [videosData, form.taskCategory]);

  useEffect(() => {
    if (!assignCanva) {
      setForm(EMPTY_FORM);
      setErrors({});
    }
  }, [assignCanva]);

  const close = () => {
    setForm(EMPTY_FORM);
    setErrors({});
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!form.taskCategory) next.taskCategory = "Please select a task category";
    if (!form.video_url) next.video_url = "Please select a task";
    if (!form.startDate) next.date = "Please select a date range";
    setErrors(next);
    if (Object.keys(next).length) return;

    // Without a valid patient id the request goes to /updateroleuser/undefined ("Invalid ID format").
    if (!/^[a-f0-9]{24}$/i.test(String(patientId || ""))) {
      toast.error("Patient not found. Please open the patient again from the Patients list.");
      return;
    }

    // Send the video details too, so the Journey tab can show them even if the backend
    // can't look the video up by its URL.
    const video = videos.find((v) => v.video_url === form.video_url) || {};
    const details = {
      title: video.title || "",
      description: video.description || video.content || "",
      thumbnail: video.thumbnail || video.thumbnail_url || "",
      video_duration: video.video_duration || video.duration || "",
    };

    const days = daysInRange(form.startDate, form.endDate);
    setSubmitting(true);
    let assigned = 0;
    // The backend saves one day per request. The first response returns an assignment_id;
    // sending it with the other days links them into one Journey task.
    let assignmentId;
    try {
      for (const day of days) {
        const utc = convertLocalDateToUTC(day, true);
        const res = await assignTask({
          id: patientId,
          data: {
            assignedTask: {
              category_name: form.taskCategory,
              video_url: form.video_url,
              ...details,
              date: utc,
              assigned_date: utc,
              actorId,
              actorType: userType,
              ...(assignmentId ? { assignment_id: assignmentId } : {}),
            },
          },
        }).unwrap();
        assignmentId =
          assignmentId ||
          res?.assignment_id ||
          res?.data?.assignment_id ||
          res?.assignedTask?.assignment_id ||
          res?.data?.assignedTask?.assignment_id;
        assigned += 1;
      }
      refetch?.();
      close();
    } catch {
      // The API already shows the server's error message.
      if (assigned) {
        toast.info(`${assigned} of ${days.length} days were assigned before the error.`);
        refetch?.();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <COffcanvas
      className="add-patient-sheet assign-task-sheet"
      placement="bottom"
      backdrop="static"
      visible={assignCanva}
      onHide={close}
    >
      <div className="ap-inner">
        <div className="ap-handle" />
        <div className="ap-head">
          <p className="ap-title">Assign New Task</p>
          <button type="button" className="ap-close" aria-label="Close" onClick={close}>
            <img src={CloseIcon} alt="" />
          </button>
        </div>

        <form className="ap-form" onSubmit={handleSubmit} noValidate>
          <div className="ap-row">
            <div className="ap-field">
              <p className="ap-label">Task Category</p>
              <select
                className="ap-input"
                style={selectStyle}
                value={form.taskCategory}
                onChange={(e) => {
                  setForm((p) => ({ ...p, taskCategory: e.target.value, video_url: "" }));
                  setErrors((p) => ({ ...p, taskCategory: null }));
                }}
              >
                <option value="">Select Task</option>
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              {errors.taskCategory && <p className="ap-error">{errors.taskCategory}</p>}
            </div>

            <div className="ap-field">
              <p className="ap-label">Task Sub-category</p>
              <select
                className="ap-input"
                style={selectStyle}
                value={form.video_url}
                disabled={!form.taskCategory}
                onChange={(e) => {
                  setForm((p) => ({ ...p, video_url: e.target.value }));
                  setErrors((p) => ({ ...p, video_url: null }));
                }}
              >
                <option value="">
                  {videosLoading ? "Loading..." : form.taskCategory && !videos.length ? "No tasks found" : "Select Task"}
                </option>
                {videos.map((v) => (
                  <option key={v.video_url} value={v.video_url}>{v.title}</option>
                ))}
              </select>
              {errors.video_url && <p className="ap-error">{errors.video_url}</p>}
            </div>

            <div className="ap-field">
              <p className="ap-label">Date Range *</p>
              <DatePicker
                selectsRange
                startDate={form.startDate}
                endDate={form.endDate}
                minDate={new Date()}
                onChange={([start, end]) => {
                  setForm((p) => ({ ...p, startDate: start, endDate: end }));
                  setErrors((p) => ({ ...p, date: null }));
                }}
                dateFormat="MM/dd/yyyy"
                placeholderText="Select date range"
                customInput={<RangeInput />}
                wrapperClassName="ant-range-wrap"
                popperPlacement="top-end"
                // Render outside the sheet so the calendar isn't clipped by it.
                portalId="ant-datepicker-portal"
                popperClassName="ant-datepicker-popper"
              />
              {errors.date && <p className="ap-error">{errors.date}</p>}
            </div>
          </div>

          <div className="ap-actions">
            <button type="button" className="ap-cancel" onClick={close}>Cancel</button>
            <button type="submit" className="ap-submit" disabled={submitting}>
              {submitting ? "Assigning..." : "Assign"}
            </button>
          </div>
        </form>
      </div>
    </COffcanvas>
  );
};

export default AssignTaskCanvas;
