import React, { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { useAddChillMutation, useUpdateChillMutation } from "../../../../redux/apis/chill_api";
import { useAddActivityMutation, useUpdateActivityMutation } from "../../../../redux/apis/activity_api";
import { useAddLearnMutation, useUpdateLearnMutation } from "../../../../redux/apis/learn_api";
import { useAddTipsMutation, useUpdateTipsMutation } from "../../../../redux/apis/tips_api";
import "./ResourceForm.scss";

// Figma "ADD New" / "ADD Tip" sheets for Patient Useful Resources.
//  chill:    Title*, Subtitle Title, Video URL, Embedded code, Hierarchy
//  activity: chill fields + Additional Body Text, Quoted Text, Quick Tip
//  learn:    Title*, Subtitle Title, Body Text, Hierarchy, Subpage,
//            [Add a Footer] Footer Text, CTA Label Text,
//            [Add a Video] Title*, Subtitle Title, Video URL, Embedded code
//  tips:     Title*, Subtitle Title, Body Text

const str = (v) => (v === undefined || v === null ? "" : String(v));
const bool = (v, dflt) => (v === undefined || v === null || v === "" ? dflt : v === true || v === "true");

const initialValues = (type, row) => ({
  title: str(row?.title),
  sub_title: str(row?.sub_title ?? row?.subtitle),
  video_url: str(row?.video_url),
  embedded_code: str(row?.embedded_code),
  hierarchy: str(row?.hierarchy),
  additional_body_text: str(row?.additional_body_text),
  quoted_text: str(row?.quoted_text),
  quick_tip: str(row?.quick_tip),
  body_text: str(row?.body_text),
  subpage: str(row?.subpage?._id ?? row?.subpage),
  add_footer: bool(row?.add_footer, type === "learn"),
  footer_text: str(row?.footer_text),
  cta_label: str(row?.cta_label),
  add_video: bool(row?.add_video, type === "learn"),
  video_title: str(row?.video_title),
  video_sub_title: str(row?.video_sub_title),
});

const Field = ({ label, hint, required, children, className = "" }) => (
  <div className={`rf-field ${className}`}>
    <label>
      {label}
      {required ? <span className="rf-req"> *</span> : null}
      {hint ? <span className="rf-hint">{hint}</span> : null}
    </label>
    {children}
  </div>
);

const ResourceForm = ({ type, row, hierarchyCount = 10, learnItems = [], onDone }) => {
  const actorId = useSelector((state) => state?.user?.id);
  const actorType = useSelector((state) => state?.user?.userType);
  const isEdit = !!row?._id;
  const [v, setV] = useState(() => initialValues(type, row));
  const [error, setError] = useState("");

  const [addChill, addChillState] = useAddChillMutation();
  const [updateChill, updateChillState] = useUpdateChillMutation();
  const [addActivity, addActivityState] = useAddActivityMutation();
  const [updateActivity, updateActivityState] = useUpdateActivityMutation();
  const [addLearn, addLearnState] = useAddLearnMutation();
  const [updateLearn, updateLearnState] = useUpdateLearnMutation();
  const [addTips, addTipsState] = useAddTipsMutation();
  const [updateTips, updateTipsState] = useUpdateTipsMutation();
  const saving = [addChillState, updateChillState, addActivityState, updateActivityState, addLearnState, updateLearnState, addTipsState, updateTipsState].some((s) => s.isLoading);

  const set = (key) => (e) => {
    const value = e?.target?.type === "checkbox" ? e.target.checked : e.target.value;
    setV((prev) => ({ ...prev, [key]: value }));
    setError("");
  };

  // Hierarchy = display position (1..n). Keeps the saved value selectable on edit.
  const hierarchyOptions = useMemo(() => {
    const n = Math.max(Number(hierarchyCount) || 0, Number(v.hierarchy) || 0, 1);
    return Array.from({ length: n }, (_, i) => String(i + 1));
  }, [hierarchyCount, v.hierarchy]);

  const subpageOptions = learnItems.filter((it) => it?._id && it._id !== row?._id);

  const input = (key, props = {}) => <input className="rf-input" value={v[key]} onChange={set(key)} {...props} />;
  const area = (key, rows = 3) => <textarea className="rf-input rf-area" rows={rows} value={v[key]} onChange={set(key)} />;
  const hierarchySelect = (
    <select className="rf-input rf-select" value={v.hierarchy} onChange={set("hierarchy")}>
      <option value="" />
      {hierarchyOptions.map((h) => (
        <option key={h} value={h}>{h}</option>
      ))}
    </select>
  );

  const submit = async () => {
    if (!v.title.trim()) return setError("Title is required.");
    if (type === "learn" && v.add_video && !v.video_title.trim()) return setError("Video title is required.");

    const base = { user_id: actorId, actorId, actorType, title: v.title.trim(), sub_title: v.sub_title };
    let body;
    if (type === "tips") {
      body = { ...base, body_text: v.body_text };
    } else {
      const fields =
        type === "learn"
          ? {
              body_text: v.body_text,
              hierarchy: v.hierarchy,
              subpage: v.subpage,
              add_footer: v.add_footer,
              ...(v.add_footer ? { footer_text: v.footer_text, cta_label: v.cta_label } : {}),
              add_video: v.add_video,
              ...(v.add_video
                ? { video_title: v.video_title, video_sub_title: v.video_sub_title, video_url: v.video_url, embedded_code: v.embedded_code }
                : {}),
            }
          : {
              video_url: v.video_url,
              embedded_code: v.embedded_code,
              hierarchy: v.hierarchy,
              ...(type === "activity"
                ? { additional_body_text: v.additional_body_text, quoted_text: v.quoted_text, quick_tip: v.quick_tip }
                : {}),
            };
      // These endpoints take multipart form data.
      body = new FormData();
      Object.entries({ ...base, ...fields }).forEach(([k, val]) => body.append(k, val ?? ""));
    }

    const call = {
      chill: isEdit ? () => updateChill({ data: body, id: row._id, status: "Edit" }) : () => addChill(body),
      activity: isEdit ? () => updateActivity({ data: body, id: row._id, status: "Edit" }) : () => addActivity(body),
      learn: isEdit ? () => updateLearn({ data: body, id: row._id, status: "Edit" }) : () => addLearn(body),
      tips: isEdit ? () => updateTips({ data: body, id: row._id, status: "Edit" }) : () => addTips(body),
    }[type];

    try {
      await call().unwrap();
      onDone && onDone();
    } catch (err) {
      // The API layer already shows a toast; keep a message here in case it didn't.
      if (!err?.status) toast.error("Couldn't save. Please try again.");
    }
  };

  const title = isEdit ? (type === "tips" ? "Edit Tip" : "Edit") : type === "tips" ? "ADD Tip" : "ADD New";

  return (
    <div className="rf">
      <span className="rf-handle" />
      <div className="rf-head">
        <h5>{title}</h5>
        <button type="button" className="rf-close" aria-label="Close" onClick={onDone}>
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
            <path d="M1 1l12 12M13 1L1 13" stroke="#3D4562" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <div className="rf-grid">
        <Field label="Title" required>{input("title")}</Field>
        <Field label="Subtitle Title" hint="(if any)">{input("sub_title")}</Field>

        {(type === "chill" || type === "activity") && (
          <>
            <Field label="Video URL">{input("video_url", { type: "url" })}</Field>
            <Field label="Embedded code">{input("embedded_code")}</Field>
            <Field label="Hierarchy">{hierarchySelect}</Field>
            <div />
          </>
        )}

        {type === "activity" && (
          <>
            <Field className="rf-wide" label="Additional Body Text" hint="Step guide on how to perform activity">{area("additional_body_text")}</Field>
            <Field className="rf-wide" label="Quoted Text" hint="(if any)">{area("quoted_text")}</Field>
            <Field className="rf-wide" label="Quick Tip" hint="(if any)">{area("quick_tip")}</Field>
          </>
        )}

        {(type === "learn" || type === "tips") && (
          <Field className="rf-wide" label="Body Text">{area("body_text", 4)}</Field>
        )}

        {type === "learn" && (
          <>
            <Field label="Hierarchy">{hierarchySelect}</Field>
            <Field label="Subpage" hint="(if any)" className={!v.hierarchy ? "rf-disabled" : ""}>
              <select className="rf-input rf-select" value={v.subpage} onChange={set("subpage")} disabled={!v.hierarchy}>
                <option value="" />
                {subpageOptions.map((it) => (
                  <option key={it._id} value={it._id}>{it.title}</option>
                ))}
              </select>
            </Field>

            <div className="rf-box rf-wide">
              <label className="rf-check">
                <input type="checkbox" checked={v.add_footer} onChange={set("add_footer")} /> Add a Footer
              </label>
              {v.add_footer && (
                <div className="rf-grid">
                  <Field label="Footer Text">{input("footer_text")}</Field>
                  <Field label="CTA Label Text">{input("cta_label")}</Field>
                </div>
              )}
            </div>

            <div className="rf-box rf-wide">
              <label className="rf-check">
                <input type="checkbox" checked={v.add_video} onChange={set("add_video")} /> Add a Video
              </label>
              {v.add_video && (
                <div className="rf-grid">
                  <Field label="Title" required>{input("video_title")}</Field>
                  <Field label="Subtitle Title" hint="(if any)">{input("video_sub_title")}</Field>
                  <Field label="Video URL">{input("video_url", { type: "url" })}</Field>
                  <Field label="Embedded code">{input("embedded_code")}</Field>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <div className="rf-actions">
        {error ? <span className="rf-error">{error}</span> : null}
        <button type="button" className="rf-cancel" onClick={onDone}>Cancel</button>
        <button type="button" className="rf-add" disabled={saving} onClick={submit}>
          {isEdit ? "UPDATE" : "ADD"}
        </button>
      </div>
    </div>
  );
};

export default ResourceForm;
