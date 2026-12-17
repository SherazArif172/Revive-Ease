// Coach > Patient > "Send Alert" side sheet — layout per Figma node 81:15248.
// Figma has one "Receiver" dropdown; its options keep the old choices (patient, provider or both).
import React, { useEffect, useState } from "react";
import { COffcanvas } from "@coreui/react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { useSendAlertMsgMutation } from "../../../../redux/apis/patient_coach_api";
import CloseIcon from "../../../../assets/icons/figma/close-circle.svg";
import ChevronDown from "../../../../assets/icons/figma/chevron-down.svg";
import "./SendAlertCanva.scss";

const MAX_MESSAGE_LENGTH = 150;
const selectStyle = { backgroundImage: `url(${ChevronDown})` };
const fullName = (p) => [p?.first_name, p?.last_name].filter(Boolean).join(" ");

const AlertCanva = ({ sendAlertCanva, setSendAlertCanva, onClose, error, setError }) => {
  const coach_id = useSelector((state) => state?.user?.id);
  const patientData = useSelector((state) => state?.allPatients?.patient?.patientData);
  const [message, setMessage] = useState("");
  const [receiver, setReceiver] = useState(""); // "patient" | "provider" | "both"
  const [sendAlertMsg, { isLoading }] = useSendAlertMsgMutation();

  const hasProvider = !!patientData?.provider?._id;
  const patientLabel = `${fullName(patientData) || "Patient"} (Patient)`;
  const providerLabel = `${fullName(patientData?.provider) || "Provider"} (Provider)`;

  const reset = () => {
    setMessage("");
    setReceiver("");
    setError?.("");
  };

  useEffect(() => {
    if (!sendAlertCanva) {
      setMessage("");
      setReceiver("");
    }
  }, [sendAlertCanva]);

  const close = () => {
    reset();
    setSendAlertCanva(false);
    onClose?.();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!message.trim()) {
      setError?.("Please enter a message.");
      return;
    }
    if (!receiver) {
      setError?.("Please select a receiver.");
      return;
    }

    try {
      await sendAlertMsg({
        coach_id,
        message: message.trim(),
        patient_id: patientData?._id || "",
        provider_id: patientData?.provider?._id || "",
        sendToPatient: receiver === "patient" || receiver === "both",
        sendToProvider: receiver === "provider" || receiver === "both",
      }).unwrap();
      close();
    } catch (err) {
      setError?.(err?.data?.message || "Failed to send alert. Please try again.");
      toast.error(err?.data?.message || "Failed to send alert.");
    }
  };

  return (
    <COffcanvas
      className="send-alert-sheet"
      placement="end"
      backdrop="static"
      visible={sendAlertCanva}
      onHide={close}
    >
      <form className="sa-inner" onSubmit={handleSubmit} noValidate>
        <div className="sa-top">
          <div className="sa-head">
            <p className="sa-title">Alert</p>
            <button type="button" className="sa-close" aria-label="Close" onClick={close}>
              <img src={CloseIcon} alt="" />
            </button>
          </div>

          <div className="sa-field">
            <p className="sa-label">Message</p>
            <textarea
              className="sa-message"
              value={message}
              maxLength={MAX_MESSAGE_LENGTH}
              placeholder="Type your message"
              onChange={(e) => {
                setMessage(e.target.value);
                setError?.("");
              }}
            />
          </div>

          <div className="sa-field">
            <p className="sa-label">Receiver</p>
            <select
              className={`sa-select ${receiver ? "" : "sa-select--empty"}`}
              style={selectStyle}
              value={receiver}
              onChange={(e) => {
                setReceiver(e.target.value);
                setError?.("");
              }}
            >
              <option value="">Select Receiver</option>
              <option value="patient">{patientLabel}</option>
              {hasProvider && <option value="provider">{providerLabel}</option>}
              {hasProvider && <option value="both">{`${fullName(patientData) || "Patient"} & ${fullName(patientData?.provider) || "Provider"}`}</option>}
            </select>
          </div>

          {error && <p className="sa-error">{error}</p>}
        </div>

        <div className="sa-actions">
          <button type="button" className="sa-cancel" onClick={close}>Cancel</button>
          <button type="submit" className="sa-send" disabled={isLoading}>
            {isLoading ? "Sending..." : "Send"}
          </button>
        </div>
      </form>
    </COffcanvas>
  );
};

export default AlertCanva;
