// Coach > Patient > "Edit Assigned Task" bottom sheet — same look as "Assign New Task"
// (Figma node 81:15560). Editing changes one task, so it has a single date.
import React, { useEffect, useMemo, useState } from "react";
import { COffcanvas } from "@coreui/react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import {
  useAssignTaskMutation,
  useGetVideoDataQuery,
} from "../../../../redux/apis/patient_coach_api";
import { convertLocalDateToUTC, parseUTCDateString } from "../../../../utils/dateUtils";
import { isIdTitle, RangeInput as DateInput } from "./AssignNewTaskCoach";
import CloseIcon from "../../../../assets/icons/figma/close-circle.svg";
import ChevronDown from "../../../../assets/icons/figma/chevron-down.svg";
import "../../admin/patients/AddPatient.scss";
import "./AssignNewTaskCoach.scss";

const CATEGORY_OPTIONS = ["Relax", "Chill", "Learn"];
const selectStyle = { backgroundImage: `url(${ChevronDown})` };
const EMPTY_FORM = { taskCategory: "", video_url: "", date: null };

const AssignedTaskEditCanva = ({
  editAssignTask,
  setEditAssignTaskCanva,
  rowEditData,
  patientId,
  detailRefetch,
  onClose,
  actorType,
  actorId,
}) => {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [updateAssignedTask, { isLoading }] = useAssignTaskMutation();

  // Fill the form from the task being edited.
  useEffect(() => {
    if (editAssignTask && rowEditData) {
      setForm({
        taskCategory: rowEditData?.category_name || "",
        video_url: rowEditData?.video_url || "",
        date: rowEditData?.date ? parseUTCDateString(rowEditData.date) : null,
      });
      setErrors({});
    }
  }, [rowEditData, editAssignTask]);

  const { data: videosData, isFetching: videosLoading } = useGetVideoDataQuery(
    {
      category: form.taskCategory,
      learningCategory: form.taskCategory === "Learn" ? "Revive_Edge" : undefined,
    },
    { skip: !form.taskCategory }
  );

  const videos = useMemo(() => {
    const list = Array.isArray(videosData?.data) ? videosData.data : [];
    const mapped = list
      .map((v) => ({ ...v, video_url: v?.video_url || v?.url || "", title: v?.title || v?.name || "" }))
      .filter((v) => v.video_url)
      .map((v, i) => ({ ...v, title: isIdTitle(v) ? `${form.taskCategory} Session ${i + 1}` : v.title }));
    // The task's current video may not be in this list (e.g. Chill tasks are saved as "Relax"):
    // keep it selectable so the form shows what is assigned now.
    if (form.video_url && !mapped.some((v) => v.video_url === form.video_url)) {
      const current = rowEditData?.video_url === form.video_url ? rowEditData : null;
      mapped.unshift({ video_url: form.video_url, title: current?.title || current?.video_title || "Current task" });
    }
    return mapped;
  }, [videosData, form.taskCategory, form.video_url, rowEditData]);

  const close = () => {
    setForm(EMPTY_FORM);
    setErrors({});
    setEditAssignTaskCanva(false);
    onClose?.();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!form.taskCategory) next.taskCategory = "Please select a task category";
    if (!form.video_url) next.video_url = "Please select a task";
    if (!form.date) next.date = "Please select a date";
    setErrors(next);
    if (Object.keys(next).length) return;

    const utc = convertLocalDateToUTC(form.date, true);
    if (!utc) {
      setErrors({ date: "Invalid date selected." });
      return;
    }

    try {
      await updateAssignedTask({
        id: patientId,
        data: {
          assignedTask: {
            task_id: rowEditData?._id,
            actorId,
            actorType,
            update: {
              date: utc,
              category_name: form.taskCategory,
              video_url: form.video_url,
              ...(() => {
                const v = videos.find((x) => x.video_url === form.video_url);
                return v?.content || v?.description
                  ? {
                      title: v.title || "",
                      description: v.description || v.content || "",
                      video_duration: v.video_duration || v.duration || "",
                      thumbnail: v.thumbnail || "",
                    }
                  : {};
              })(),
            },
          },
        },
      }).unwrap();
      detailRefetch?.();
      close();
    } catch {
      // The API already shows the server's error message.
    }
  };

  return (
    <COffcanvas
      className="add-patient-sheet assign-task-sheet"
      placement="bottom"
      backdrop="static"
      visible={editAssignTask}
      onHide={close}
    >
      <div className="ap-inner">
        <div className="ap-handle" />
        <div className="ap-head">
          <p className="ap-title">Edit Assigned Task</p>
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
              <p className="ap-label">Date *</p>
              <DatePicker
                selected={form.date}
                minDate={new Date()}
                onChange={(date) => {
                  // Keep the current time of day, same as Assign New Task.
                  const now = new Date();
                  setForm((p) => ({
                    ...p,
                    date: date
                      ? new Date(date.getFullYear(), date.getMonth(), date.getDate(), now.getHours(), now.getMinutes(), now.getSeconds())
                      : null,
                  }));
                  setErrors((p) => ({ ...p, date: null }));
                }}
                dateFormat="MM/dd/yyyy"
                placeholderText="Select date"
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
              {isLoading ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </div>
    </COffcanvas>
  );
};

export default AssignedTaskEditCanva;
