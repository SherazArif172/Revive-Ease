import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { formatDateOnly } from "../../../../utils/dateUtils";
import DatePicker from "react-datepicker";
import { format } from "date-fns";
import { CModal, CModalBody } from "@coreui/react";
import { useAssignOutcomeMutation } from "../../../../redux/apis/allPatient_api";
import "./OutcomeCoach.scss";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEllipsis } from "@fortawesome/free-solid-svg-icons";
import { CDropdown, CDropdownItem, CDropdownMenu, CDropdownToggle } from "@coreui/react";
import { useUpdateRoleMutation } from "../../../../redux/apis/role_api";
import { toast } from "react-toastify";
import RightArrow from "../../../../assets/icons/chevron-right-orange.png";
import ScoreChartSheet from "./ScoreChartSheet";

// Outcomes a coach can assign (Figma "Assign Outcome" dropdown); the patient's own ones are added too.
const OUTCOME_OPTIONS = ["MIDAS", "MSQ", "PROMIS Global", "ODI", "NDI", "FAAM", "Quick DASH"];

// MIDAS grade: 0–5 I, 6–10 II, 11–20 III, 21+ IV (the backend's grade wins if it sends one).
const midasGrade = (item) => {
  const g = item?.grade ?? item?.midas_grade;
  if (g !== undefined && g !== null && g !== "") return String(g).replace(/^grade\s*/i, "");
  const v = Number(item?.value);
  if (item?.value === null || item?.value === undefined || item?.value === "" || Number.isNaN(v)) return null;
  return v <= 5 ? "I" : v <= 10 ? "II" : v <= 20 ? "III" : "IV";
};

// Card headline: "20 - Grade III" for MIDAS, "40%" for NDI/FAAM/ODI, else the score.
const scoreText = (name, item) => {
  if (!item) return "--";
  if (name === "PROMIS Global") return item.promis_global_overall ?? "--";
  if (["NDI", "FAAM", "ODI"].includes((name || "").toUpperCase())) return `${item.value}%`;
  if (/^midas/i.test(name || "")) {
    const g = midasGrade(item);
    return g ? `${item.value} - Grade ${g}` : item.value ?? "--";
  }
  return item.value ?? "--";
};

const OutcomeCoach = ({ patientId, refetch }) => {
  const messageData = useSelector( 
    (state) => state?.allPatients?.patient?.patientData
  );

  const [deleteSendQuestionnaireOutcome, { isSuccess: deleteSendQuestionnaireOutcomeSuccess }] = useUpdateRoleMutation();
  
  const actorId = useSelector((state) => state?.user?.id);
  const actorType = useSelector((state) => state?.user?.userType);
  const [chartFor, setChartFor] = useState(null); // questionnaire name whose Score Chart is open
  // Assign Outcome popup (opened by "Reassign"): null = closed.
  const [assign, setAssign] = useState(null); // { outcome, date, note }
  const [assignOutcome, { isLoading: assigning }] = useAssignOutcomeMutation();
  const submitAssign = async () => {
    if (!assign?.outcome) {
      toast.error("Select an outcome");
      return;
    }
    try {
      await assignOutcome({
        patientId,
        questionnaire_name: assign.outcome,
        requested_date: assign.date ? format(assign.date, "yyyy-MM-dd") : null,
        note: assign.note?.trim() || "",
      }).unwrap();
      toast.success("Outcome assigned");
      setAssign(null);
      refetch && refetch();
    } catch (err) {
      toast.error(err?.data?.message || "Couldn't assign the outcome");
    }
  };

  useEffect(() => {
    const refreshData = async () => {
      if (deleteSendQuestionnaireOutcomeSuccess) {
  
        // Wait a bit to ensure backend has processed the delete
        await new Promise(resolve => setTimeout(resolve, 500));
        // Refetch patient data to update the Redux store
        if (refetch && typeof refetch === 'function') {
          try {
           await refetch();
           
          } catch (error) {
            console.error("Error refetching patient data:", error);
            toast.error("Failed to refresh data. Please reload the page.");
          }
        } else {
          console.warn("Refetch function is not available");
        }
      }
    };
    refreshData();
  }, [deleteSendQuestionnaireOutcomeSuccess, refetch]);

  const handleDeleteOutcome = async (questionnaireName) => {
    // Debug: Log all values to see what's missing
    // console.log("Delete Outcome - Values:", {
    //   patientId,
    //   actorId,
    //   actorType,
    //   questionnaireName,
    // });

    if (!patientId) {
      toast.error("Patient ID is missing");
      return;
    }
    if (!actorId) {
      toast.error("Actor ID is missing");
      return;
    }
    if (!actorType) {
      toast.error("Actor Type is missing");
      return;
    }
    if (!questionnaireName) {
      toast.error("Questionnaire Name is missing");
      return;
    }


    

    try {
      const payload = {
        deleteSendQuestionnaireOutcome: {
          patient_id: patientId,
          actorId: actorId,
          actorType: actorType,
          deleteFromPatient: questionnaireName,
        },
      };


      await deleteSendQuestionnaireOutcome({
        id: actorId,
        payload: payload,
      });
    } catch (error) {
      toast.error("Failed to delete outcome");
      console.error("Delete outcome error:", error);
    }
  };

  // Helper function to format date-only values without timezone conversion

  const getUniqueQuestionnaireNames = () => {
    if (!messageData?.questionnaire?.questionnaire_scores) return [];

    const uniqueNames = [
      ...new Set(
        messageData.questionnaire.questionnaire_scores.map(
          (item) => item.questionnaire_name
        )
      ),
    ];
    return uniqueNames;
  };

  const getQuestionnaireDataByName = (questionnaireName) => {
    if (!messageData?.questionnaire?.questionnaire_scores) return [];

    return messageData.questionnaire.questionnaire_scores
      .filter((item) => item.questionnaire_name === questionnaireName)
      .sort((a, b) => {
        // Compare UTC dates (all backend dates are UTC)
        const dateA = a.date ? new Date(a.date) : new Date(0);
        const dateB = b.date ? new Date(b.date) : new Date(0);
        return dateB.getTime() - dateA.getTime(); // Sort by date, newest first
      });
  };

  const getUniqueUpcomingQuestionnaireNames =
    messageData?.questionnaire?.upcomingOutcomes;

  const completedNames = getUniqueQuestionnaireNames();
  const outcomeOptions = [...new Set([...OUTCOME_OPTIONS, ...completedNames])];
  const upcoming = getUniqueUpcomingQuestionnaireNames || [];
  const isCoach = actorType === "coach";

  // ⋮ menu on a card (Figma: one item).
  const menu = (items) => (
    <CDropdown variant="" direction="dropstart">
      <CDropdownToggle size="sm" caret={false} className="oc-menu-toggle" aria-label="More actions">
        <FontAwesomeIcon icon={faEllipsis} rotation={90} />
      </CDropdownToggle>
      <CDropdownMenu className="oc-menu">
        {items.map(([label, onClick]) => (
          <CDropdownItem key={label} onClick={onClick}>{label}</CDropdownItem>
        ))}
      </CDropdownMenu>
    </CDropdown>
  );

  return (
    <div className="oc">
      <p className="oc-heading">Completed Outcome</p>
      {completedNames.length ? (
        <div className="oc-cards">
          {completedNames.map((name) => {
            const latest = getQuestionnaireDataByName(name)[0];
            return (
              <div key={name} className="oc-card">
                <div className="oc-card-head">
                  <span>{name}</span>
                  {isCoach && menu([["Reassign", () => setAssign({ outcome: name, date: new Date(), note: "" })]])}
                </div>
                <button type="button" className="oc-card-body" onClick={() => setChartFor(name)} aria-label={`View ${name} score chart`}>
                  <span>
                    <strong>{scoreText(name, latest)}</strong>
                    <small>Score</small>
                  </span>
                  <img src={RightArrow} alt="" />
                </button>
                <p className="oc-card-date">Completed on: {latest?.date ? formatDateOnly(latest.date) : "--"}</p>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="oc-empty">No completed outcomes yet.</p>
      )}

      {upcoming.length > 0 && (
        <>
          <p className="oc-heading">Upcoming Outcome</p>
          <div className="oc-cards">
            {upcoming.map((item, index) => (
              <div key={item?.id || index} className="oc-card">
                <div className="oc-card-head">
                  <span>{item?.questionnaire_name}</span>
                  {isCoach && menu([["Delete", () => handleDeleteOutcome(item?.questionnaire_name)]])}
                </div>
                {item?.note && <p className="oc-card-note">{item.note}</p>}
                <p className="oc-card-date">Requested on: {formatDateOnly(item?.requested_date)}</p>
              </div>
            ))}
          </div>
        </>
      )}

      <ScoreChartSheet
        visible={!!chartFor}
        onClose={() => setChartFor(null)}
        title={chartFor || ""}
        scores={chartFor ? getQuestionnaireDataByName(chartFor) : []}
        scoreKey={chartFor === "PROMIS Global" ? "promis_global_overall" : "value"}
      />

      {/* Figma "Assign Outcome" */}
      <CModal alignment="center" visible={!!assign} onClose={() => setAssign(null)} className="oc-modal">
        <CModalBody>
          <h5 className="oc-modal-title">Assign Outcome</h5>
          <p className="oc-modal-sub">Select the outcome you want to assign to the patient</p>
          <label className="oc-modal-label">Outcome</label>
          <select
            className="oc-modal-input"
            value={assign?.outcome || ""}
            onChange={(e) => setAssign((a) => ({ ...a, outcome: e.target.value }))}
          >
            <option value="">Select Outcome</option>
            {outcomeOptions.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
          <label className="oc-modal-label">Date</label>
          <div className="oc-modal-date">
            <DatePicker
              selected={assign?.date || null}
              onChange={(d) => setAssign((a) => ({ ...a, date: d }))}
              dateFormat="MM/dd/yyyy"
              minDate={new Date()}
              className="oc-modal-input"
              onKeyDown={(e) => e.preventDefault()}
            />
            <svg width="16" height="16" viewBox="0 0 24 24" fill="#007E9E" aria-hidden="true">
              <path d="M7 2h2v2h6V2h2v2h3a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3V2Zm12 8H5v9h14v-9Z" />
            </svg>
          </div>
          <label className="oc-modal-label">Notes</label>
          <input
            className="oc-modal-input"
            value={assign?.note || ""}
            placeholder="Add a note"
            onChange={(e) => setAssign((a) => ({ ...a, note: e.target.value }))}
          />
          <div className="oc-modal-actions">
            <button type="button" className="oc-btn outline" onClick={() => setAssign(null)}>Cancel</button>
            <button type="button" className="oc-btn fill" disabled={assigning} onClick={submitAssign}>Assign</button>
          </div>
        </CModalBody>
      </CModal>
    </div>
  );
};

export default OutcomeCoach;
