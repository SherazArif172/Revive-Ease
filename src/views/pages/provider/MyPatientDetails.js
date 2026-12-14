import {
  CAvatar,
  CBreadcrumb,
  CBreadcrumbItem,
  CCloseButton,
  CDropdown,
  CDropdownDivider,
  CDropdownItem,
  CDropdownMenu,
  CDropdownToggle,
  COffcanvas,
  COffcanvasBody,
  COffcanvasHeader,
  COffcanvasTitle,
} from "@coreui/react";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Badge,
  Checkbox,
  FormControlLabel,
  Typography
} from "@mui/material";
import Box from "@mui/material/Box";
import { formatDate } from "../../../utils/dateUtils";
import React, { useEffect, useState } from "react";
import PasswordStrengthBar from "react-password-strength-bar";
import { useSelector } from "react-redux";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import ApproveModal from "../../../Components/Modal/ApproveModal";
import useSelectedRole from "../../../SelectedRole";
import BackArrow from "../../../assets/icons/backArrow.png";
import DragIndicator from "../../../assets/icons/dragIndicator.png";
import MessageIcon from "../../../assets/icons/message-orange.png";
import IconCustomize from "../../../assets/icons/sidebar.png";
import CrossBtn from "../../../assets/icons/x-circle.png";
import RightArrow from "../../../assets/icons/chevron-right-orange.png";
import { base_url } from "../../../global/global";
import {
  useAssignCoachProviderToPatientMutation,
  useGetPatientByIdQuery,
  useGetMigraineMonitoringQuery,
  useGetMigraineDaysByPeriodQuery,
  useGetWatchListedPatientsQuery,
} from "../../../redux/apis/allPatient_api";
import { useUpdateClinicUserMutation } from "../../../redux/apis/clinic_api";
import { usePostMdNotesMutation } from "../../../redux/apis/md_notes_api";
import { toScoreList, calculatePercentageChange, getDaysInMonthPatientReport, getCurrentWeekPatientReport, getTillDatePatientReport, extractGraphData, extractWeeklyGraphData } from "../../../utils/PercentageHandler";
import EngagementMedicineReport from "../coach/coachPatients/EngagemenetMedicineReport";
import PatientEngagement from "../coach/coachPatients/PatientEngagement";
import EngagementPatientReport from "../coach/coachPatients/EngagementPatientReport";
import Charts from "./Charts";
import MDNotes from "./MDNotes";
import MdNotesCanva from "./MDNotesCanva";
import WatchlistCanva from "./WatchlistCanva";
import AddMdNotesCanva from "./AddMdNotesCanva";
import AddIcon from "../../../assets/icons/plus.png";
import MonitoringHistory from "./MonitoringHistory";
import { resolveAvatar, onAvatarError } from "../../../utils/avatar";
import { BlockSkeleton, GaugeCardSkeleton, TextSkeleton } from "../../../Components/Skeletons/Skeletons";

// Monitoring cards per product. The first key is the large card and is not customisable.
const PAIN_APP_KEYS = ["Pain Score", "Pain", "Sleep", "Mood", "Work/Activity", "Medication"];
const MIGRAINE_APP_KEYS = ["Migraine Score", "Migraine Days", "Pain", "Sleep", "Mood", "Work Life"];

const MyPatientDetails = () => {
  const navigate = useNavigate();
  const routes = useSelectedRole();
  const location = useLocation();
  const { patient_id } = location.state;
  const patientId = patient_id;
  const actorType = useSelector((state) => state?.user?.userType);
  const providerId = useSelector((state) => state?.user?.id);
  const mdNotesData = useSelector(
    (state) => state?.allPatients?.patient?.patientData?.mdnotes
  );
  const pagination = useSelector(
    (state) => state?.allPatients?.patient?.pagination
  );

  const messageData = useSelector(
    (state) => state?.allPatients?.patient?.patientData
  );
  const [continueTracking, setContinueTracking] = useState(true);
  const [comments, setComments] = useState("");
  const [bottomCanva, setBottomCanva] = useState(false);
  const [mdNotesCanva, setMdNotesCanva] = useState(false);
  const [watchlistCanva, setWatchlistCanva] = useState(false);
  const [addMdNotesCanva, setAddMdNotesCanva] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [lastAction, setLastAction] = useState(null);
  const [title, setTitle] = useState("");
  const [confirmationPopup, setOpenConfirmation] = useState(false);
  const [edit, setEdit] = useState(false);
  const [btnDisable, setBtnDisable] = useState(false);
  const [rowData, setRowData] = useState(null);
  const [activeItems, setActiveItems] = useState([
    "Pain Score",
    "Pain",
    "Sleep",
    "Mood",
    "Work/Activity",
    "Medication",
  ]);
  const [disabledItems, setDisabledItems] = useState([]);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // State for Pain Trend / EngagementPatientReport
  const [patientReport, setPatientReport] = useState("weekly");
  const [selectedCategory, setSelectedCategory] = useState("overall");
  const [currentMonthDatePatient, setCurrentMonthDatePatient] = useState(new Date());
  const [currentTillDateMonth, setCurrentTillDateMonth] = useState(new Date());
  const getCurrentWeekStart = () => {
    const today = new Date();
    const dayOfWeek = today.getDay();
    const diff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const start = new Date(today);
    start.setDate(start.getDate() + diff);
    return start;
  };
  const [currentWeekStartPatientReport, setCurrentWeekStartPatientReport] = useState(getCurrentWeekStart());

  const patientCreatedAt = messageData?.createdAt ? new Date(messageData.createdAt) : new Date();
  // const minDate = patientCreatedAt;
  const maxDate = new Date();

  const hasCoachAssigned = !!messageData?.coach;
  // True only once the data in the store belongs to the patient being opened
  // (avoids showing the previous patient's data or a wrong product layout).
  const patientReady = !!messageData && String(messageData?._id || messageData?.id) === String(patientId);
  // eslint-disable-next-line no-unused-vars
  const { data: patientDatas,
    refetch,
    isLoading: isLoadingPatientData,
  } = useGetPatientByIdQuery({
    id: patientId,
    page: page,
    rowsPerPage: rowsPerPage,
    graphType: "Login_data",
    actorId: providerId,
    actorType: actorType,
    patientInfoTab : "patientInfo",
  });
  // eslint-disable-next-line no-unused-vars
  // const { data } = useGetAllPatientQuery({
  //   filterText: "",
  //   filter: "",
  //   providerId: providerId,
  //   page: page,
  //   rowsPerPage: rowsPerPage,
  //   currentTab: currentTab,
  // });
  const [
    addMDNotes,
    {
      isLoading: loadingMdNotes,
      isError: errorMdNotes,
      isSuccess: addMDNotesSuccess,
    },
  ] = usePostMdNotesMutation();
  const [assignProviderToPatient] = useAssignCoachProviderToPatientMutation();
  const [updateUserRole, { isSuccess: updateUserRoleSuccess }] =
    useUpdateClinicUserMutation();

  // eslint-disable-next-line no-unused-vars
  const { data: watchlistedPatiens, refetch: refechWatchlistedpatient } =
    useGetWatchListedPatientsQuery({ id: providerId }, { skip: !providerId });

  const scores = toScoreList(messageData?.total_pain_score);

  const totalPainScore = Number(scores?.[0]?.value ?? 0);

  // Get initial pain score from Redux store
  const initialPainScore = useSelector(
    (state) =>
      state?.allPatients?.patient?.patientData?.initials?.calculated_initial_pain ?? null
  );


  const MAX_COMMENT_LENGTH = 150;

  // For Pain Function Score, compare with initial pain score instead of previous non-zero
  const initialPainScoreNum = initialPainScore !== null ? Number(initialPainScore) : null;
  const percentageChangeTotalPainScore = initialPainScoreNum !== null && initialPainScoreNum > 0
    ? calculatePercentageChange(totalPainScore, initialPainScoreNum)
    : null;


  const moodScore = messageData?.mood_score?.[0]?.value ?? 0;
  const moodScorePrevious = messageData?.mood_score?.[1]?.value ?? 0;
  const percentageChangeMood = calculatePercentageChange(
    moodScore,
    moodScorePrevious
  );

  const sleepScore = messageData?.sleep_score?.[0]?.value ?? 0;
  const sleepScorePrev = messageData?.sleep_score?.[1]?.value ?? 0;
  const percentageChangeSleep = calculatePercentageChange(
    sleepScore,
    sleepScorePrev
  );

  const worklifeScore = messageData?.worklife_score?.[0]?.value ?? 0;
  const worklifescorePrev = messageData?.worklife_score?.[1]?.value ?? 0;
  const percentageChangeWorklife = calculatePercentageChange(
    worklifeScore,
    worklifescorePrev
  );

  const activityScore = messageData?.activity_score?.[0]?.value ?? 0;
  const activityScorePrev = messageData?.activity_score?.[1]?.value ?? 0;
  const percentageActivityScorePrev = calculatePercentageChange(
    activityScore,
    activityScorePrev
  );

  // migraine_score / migraine_days / medication_score may be a plain number or a history list.
  const migraineScoreList = toScoreList(messageData?.migraine_score);
  const migraineDaysList = toScoreList(messageData?.migraine_days);
  const medicationList = toScoreList(messageData?.medication_score);
  // Medication card (Pain App). Backend doesn't send medication_score yet -> shows 0.
  const medicationScore = medicationList[0]?.value ?? 0;
  const medicationScorePrev = medicationList[1]?.value ?? 0;
  const percentageChangeMedication = calculatePercentageChange(medicationScore, medicationScorePrev);

  const painScore = messageData?.pain_score?.[0]?.value ?? 0;
  const painScorePrev = messageData?.pain_score?.[1]?.value ?? 0;
  const percentageChangePainScore = calculatePercentageChange(
    painScore,
    painScorePrev
  );

  // Migraine App patients get a different set of monitoring cards and "Migraine Trends".
  // Layout follows the backend's `product` only (no guessing from diagnosis).
  const isMigraine = /migraine/i.test(messageData?.product || "");
  // Backend sends "migraine" / "pain"; show the Figma labels. Nothing sent -> "--".
  const productName = /migraine/i.test(messageData?.product || "")
    ? "Migraine App"
    : /pain/i.test(messageData?.product || "")
      ? "Pain App"
      : messageData?.product || "--";
  // Migraine monitoring endpoint: { monitoring: { key: { value, previous_value, change_percent, source } } }.
  const { data: migraineMonitoringRes } = useGetMigraineMonitoringQuery(patientId, {
    skip: !patientId || !isMigraine,
  });
  const migraineMonitoring = migraineMonitoringRes?.monitoring || migraineMonitoringRes?.data?.monitoring || null;
  // "Migraine days" card period: this_month (default, from the call above), last_month or last_3_months.
  const [migraineDaysPeriod, setMigraineDaysPeriod] = useState("this_month");
  const { data: migraineDaysPeriodRes, isFetching: migraineDaysPeriodLoading } = useGetMigraineDaysByPeriodQuery(
    { patientId, period: migraineDaysPeriod },
    { skip: !patientId || !isMigraine || migraineDaysPeriod === "this_month" }
  );
  // Only trust the response if the backend echoes the period back; otherwise show "--"
  // rather than this month's number under a "last month" label.
  const migraineDaysForPeriod = (() => {
    const m = (migraineDaysPeriodRes?.monitoring || migraineDaysPeriodRes?.data?.monitoring)?.migraine_days;
    if (!m || m.period !== migraineDaysPeriod) return { value: null, increaseBy: null };
    const value = m.value === null || m.value === undefined || m.value === "" ? null : Number(m.value);
    const change = m.change_percent === null || m.change_percent === undefined ? null : Number(m.change_percent);
    return { value: Number.isNaN(value) ? null : value, increaseBy: Number.isNaN(change) ? null : change };
  })();
  // Returns { value, increaseBy } from the monitoring endpoint for the first key it has, else null.
  const fromMonitoring = (...keys) => {
    const k = keys.find((key) => {
      const v = migraineMonitoring?.[key];
      return (v && typeof v === "object") || typeof v === "number";
    });
    if (!k) return null;
    const m = migraineMonitoring[k];
    // Some keys (e.g. migraine_days without ?period) come back as a plain number:
    // use it as the value and keep the change % from patient details.
    if (typeof m === "number") return { value: m };
    const value = m.value === null || m.value === undefined || m.value === "" ? null : Number(m.value);
    const change = m.change_percent === null || m.change_percent === undefined ? null : Number(m.change_percent);
    return { value: Number.isNaN(value) ? null : value, increaseBy: Number.isNaN(change) ? null : change };
  };
  const cardKeys = isMigraine ? MIGRAINE_APP_KEYS : PAIN_APP_KEYS;
  const mainCardKey = cardKeys[0];
  const trendsTitle = isMigraine ? "Migraine Trends" : "Pain Trends";

  const migraineScore = migraineScoreList[0]?.value ?? 0;
  const migraineScorePrev = migraineScoreList[1]?.value ?? 0;
  const percentageChangeMigraineScore = calculatePercentageChange(migraineScore, migraineScorePrev);

  const migraineDays = migraineDaysList[0]?.value ?? 0;
  const migraineDaysPrev = migraineDaysList[1]?.value ?? 0;
  const percentageChangeMigraineDays = calculatePercentageChange(migraineDays, migraineDaysPrev);

  //   // 🔹 Total Pain Score
  // const totalPainScore= messageData?.total_pain_score?.[0]?.value ?? 0;
  // const totalPainScorePrevious =
  //   messageData?.total_pain_score?.[messageData.total_pain_score.length - 1]?.value ?? 0;
  // const percentageChangeTotalPainScore = calculatePercentageChange(
  //   totalPainScore,
  //   totalPainScorePrevious
  // );

  // // 🔹 Mood Score
  // const moodScore = messageData?.mood_score?.[0]?.value ?? 0;
  // const moodScorePrevious =
  //   messageData?.mood_score?.[messageData.mood_score.length - 1]?.value ?? 0;
  // const percentageChangeMood = calculatePercentageChange(
  //   moodScore,
  //   moodScorePrevious
  // );

  // // 🔹 Sleep Score
  // const sleepScore = messageData?.sleep_score?.[0]?.value ?? 0;
  // const sleepScorePrev =
  //   messageData?.sleep_score?.[messageData.sleep_score.length - 1]?.value ?? 0;
  // const percentageChangeSleep = calculatePercentageChange(
  //   sleepScore,
  //   sleepScorePrev
  // );

  // // 🔹 Worklife Score
  // const worklifeScore = messageData?.worklife_score?.[0]?.value ?? 0;
  // const worklifescorePrev =
  //   messageData?.worklife_score?.[messageData.worklife_score.length - 1]?.value ?? 0;
  // const percentageChangeWorklife = calculatePercentageChange(
  //   worklifeScore,
  //   worklifescorePrev
  // );

  // // 🔹 Activity Score
  // const activityScore = messageData?.activity_score?.[0]?.value ?? 0;
  // const activityScorePrev =
  //   messageData?.activity_score?.[messageData.activity_score.length - 1]?.value ?? 0;
  // const percentageChangeActivity = calculatePercentageChange(
  //   activityScore,
  //   activityScorePrev
  // );

  // // 🔹 Pain Score
  // const painScore = messageData?.pain_score?.[0]?.value ?? 0;
  // const painScorePrev =
  //   messageData?.pain_score?.[messageData.pain_score.length - 1]?.value ?? 0;
  // const percentageChangePainScore = calculatePercentageChange(
  //   painScore,
  //   painScorePrev
  // );

  // eslint-disable-next-line no-unused-vars

  const handleDisabledItems = (e, items) => {
    e.stopPropagation();
    setActiveItems(activeItems.filter((i) => i !== items));
    setDisabledItems([...disabledItems, items]);
  };

  const handleMoveToActive = (item) => {
    setDisabledItems((prevDisabledItems) =>
      prevDisabledItems.filter((i) => i !== item)
    );
    setActiveItems((prevActiveItems) => [...prevActiveItems, item]);
  };

  const handleOpenOffcanvas = (newTitle) => {

    // if ((newTitle === "Message Coach" || newTitle === "Coach Report Summary") && !hasCoachAssigned) {
    //   return;
    // }

    if (newTitle === "Message Coach") {
      navigate("/messages", { state: { patientId: patientId } });
    }
    setTitle(newTitle);
    setBottomCanva(true);
  };

  const onClosePopup = () => {
    setOpenConfirmation(false);
  };

  useEffect(() => {
    if (page || rowsPerPage) {
      refetch();
    }
  }, [page, rowsPerPage]);

  const handleChangePage = (_, newPage) => {
    setPage(newPage + 1);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(1);
  };

  useEffect(() => {
    if (addMDNotesSuccess) {
      setBtnDisable(false);
      setComments("");
      setBottomCanva(false);
      refetch();
    }
    if (errorMdNotes) {
      setBtnDisable(false);
    }
    if (loadingMdNotes) {
      setBtnDisable(true);
    }
  }, [addMDNotesSuccess, loadingMdNotes, errorMdNotes]);

  useEffect(() => {
    if (page > 0 || rowsPerPage) {
      refetch();
    }
  }, [page, rowsPerPage]);

  useEffect(() => {
    if (updateUserRoleSuccess && lastAction == "watchlist") {
      setIsOpen(false);
      refetch();
      refechWatchlistedpatient();
      onClosePopup();
      if (messageData?.iswatchlisted === false) {
        toast?.success("Patient added to watchlist successfully!");
      } else if (messageData?.iswatchlisted === true) {
        toast?.success("Patient removed from your watchlist successfully!");
      }
    } else if (updateUserRoleSuccess && lastAction == "customiseCard") {
      setIsOpen(false);
      refetch();
      toast?.success("Patient customise updated successfully!");
    }
  }, [updateUserRoleSuccess]);

  useEffect(() => {
    if (patientId !== null) {
      refetch();
    }
  }, [patientId]);

  useEffect(() => {
    if (messageData) {
      // Older saved layouts used "Work Life" / "Activity"; on the Pain App these are
      // now one "Work/Activity" card (Figma).
      const rawSaved = messageData?.customize_keys || cardKeys;
      const isLegacyPainLayout = rawSaved.some((k) => k === "Work Life" || k === "Activity");
      const saved = isMigraine
        ? rawSaved
        : [
            ...new Set([
              ...rawSaved.map((k) => (k === "Work Life" || k === "Activity" ? "Work/Activity" : k)),
              // Old layouts predate the Medication card, so show it by default.
              ...(isLegacyPainLayout ? ["Medication"] : []),
            ]),
          ];
      // Keys that belong to this product only; if nothing saved matches, show every card.
      // If the saved layout belongs to the other product (e.g. a Pain App layout on a
      // Migraine App patient), ignore it and show this product's Figma layout.
      // A saved layout belongs to the Migraine App only if it has a migraine card;
      // to the Pain App only if it has no migraine card.
      const MIGRAINE_ONLY_KEYS = ["Migraine Score", "Migraine Days"];
      const savedHasMigraineCards = saved.some((k) => MIGRAINE_ONLY_KEYS.includes(k));
      const savedForThisProduct = isMigraine ? savedHasMigraineCards : !savedHasMigraineCards;
      const active = savedForThisProduct ? saved.filter((item) => cardKeys.includes(item)) : [];
      // The main (large) card is not customisable, so it is always shown.
      if (active.length && !active.includes(mainCardKey)) active.unshift(mainCardKey);
      const finalActive = active.length ? active : cardKeys;
      setActiveItems(finalActive);
      setDisabledItems(cardKeys.filter((item) => !finalActive.includes(item)));
    }
  }, [messageData, isMigraine]);

  // Initialize dates for Pain Trend based on patient's createdAt
  useEffect(() => {
    if (messageData?.createdAt) {
      const createdAt = new Date(messageData.createdAt);
      setCurrentTillDateMonth(createdAt);
      setCurrentWeekStartPatientReport(getCurrentWeekStart());
    }
  }, [messageData?.createdAt]);

  const handleOpenConfirmation = () => {
    setOpenConfirmation(true);
  };

  const handleWatchedList = (id) => {
    setLastAction("watchlist");
    let payload = {
      watchlisted: {
        patient_id: id,
        value: messageData?.iswatchlisted === true ? false : true,
        actorId: providerId,
        actorType: actorType,
      },
    };
    updateUserRole({ userId: providerId, updateData: payload });
  };

  const pathSegments = location.pathname.split("/").filter(Boolean);
  const segmentNames = pathSegments.map((segment, index) => {
    const path = `/${pathSegments.slice(0, index + 1).join("/")}`;
    const matchedRoute = routes.find((route) => route.path === path);

    const routeName = matchedRoute
      ? matchedRoute.name
      : segment.charAt(0).toUpperCase() + segment.slice(1);
    return matchedRoute && matchedRoute.badge ? (
      <>
        {routeName}{" "}
        <Badge eolor="primary" pill>
          {matchedRoute.badge}
        </Badge>
      </>
    ) : (
      routeName
    );
  });

  const handleCommentsChange = (e) => {
    const value = e.target.value;
    if (value.length <= MAX_COMMENT_LENGTH) {
      setComments(value);
    }
  };

  const handleSubmit = async (e, type) => {
    e.preventDefault();

    if (comments.length > MAX_COMMENT_LENGTH) {
      toast.error(`Comments cannot exceed ${MAX_COMMENT_LENGTH} characters`);
      return;
    }

    // POST /createmdnotes
    // { task_name: "Migraine Follow-up", description, user_id, actorId, actorType, shareWithCoach: false }
    const taskNameMap = {
      "Continue-Tracking": continueTracking ? "Migraine Follow-up" : "",
    };

    if (taskNameMap[type]) {
      const payload = {
        task_name: taskNameMap[type],
        description: comments.trim(),
        user_id: patientId,
        actorId: providerId,
        actorType: actorType,
        shareWithCoach: false,
      };

      // The backend rejects notes with "No provider assigned to this patient".
      // Clinic patients may have no provider yet, so assign this provider first:
      // PUT /updateroleuser/<patient_id> { actorId, actorType, assignCoachProvider: { provider_id } }
      const assignedProviderId = messageData?.provider?._id || messageData?.provider;
      const currentCoachId = messageData?.coach?._id || messageData?.coach;
      if (!assignedProviderId) {
        try {
          setBtnDisable(true);
          await assignProviderToPatient({
            patientId,
            payload: {
              actorId: providerId,
              actorType: actorType,
              // Keep the patient's currently assigned coach, if any.
              assignCoachProvider: {
                provider_id: providerId,
                ...(currentCoachId ? { coach_id: currentCoachId } : {}),
              },
            },
          }).unwrap();
        } catch (err) {
          setBtnDisable(false);
          toast.error(err?.data?.message || "Could not assign you as this patient's provider.");
          return;
        }
      }

      addMDNotes(payload);
    }
  };

  const handleCancel = () => {
    setIsOpen(false);
  };

  const handleSave = () => {
    setLastAction("customiseCard");
    let payload = {
      actorId: providerId,
      actorType: actorType,
      setcustom_keys: activeItems,
    };
    updateUserRole({ userId: patientId, updateData: payload });
  };

  // Pain Progress bar input on a 0–10 scale. total_pain_score may be 0–100.
  const toTen = (v) => (Number(v) > 10 ? Number(v) / 10 : Number(v) || 0);
  const progressScore = Math.round(
    toTen(isMigraine ? (fromMonitoring("migraine_score")?.value ?? migraineScore) || painScore : totalPainScore || painScore)
  );

  const getScore = (score) => {
    if (score >= 1 && score <= 2) return "Dummy@gmail.com"; //strong
    if (score >= 3 && score <= 5) return "Dummy@gmail"; //good
    if (score >= 6 && score <= 8) return "Dummmyy"; //okay
    if (score >= 9 && score <= 10) return "Dummmy"; //worse
    return 0;
  };

  const formatTime = (seconds) => {
    if (!seconds || isNaN(seconds)) return "0 min";

    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);

    if (hrs > 0 && mins > 0) {
      return `${hrs} hr ${mins} min`;
    } else if (hrs > 0) {
      return `${hrs} hr`;
    } else {
      return `${mins} min`;
    }
  };

  // const getTotalVideoDuration = (tasks) => {
  //   if (!Array.isArray(tasks)) return 0;

  //   let totalSeconds = 0;

  //   tasks
  //     .filter((task) => task.value === true)
  //     .forEach((task) => {
  //       const durationStr = task.video_duration || "";
  //       const minsMatch = durationStr.match(/(\d+)\s*mins?/i);
  //       const secsMatch = durationStr.match(/(\d+)\s*sec/i);

  //       const minutes = minsMatch ? parseInt(minsMatch[1], 10) : 0;
  //       const seconds = secsMatch ? parseInt(secsMatch[1], 10) : 0;

  //       totalSeconds += minutes * 60 + seconds;
  //     });

  //   return totalSeconds;
  // };

  // Filter and group questionnaire data by questionnaire_name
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

  // MIDAS grade (Figma: 0–5 I, 6–10 II, 11–20 III, 21+ IV); the backend's grade wins if it sends one.
  const midasGrade = (item) => {
    const g = item?.grade ?? item?.midas_grade;
    if (g !== undefined && g !== null && g !== "") return String(g).replace(/^grade\s*/i, "");
    const v = Number(item?.value);
    if (item?.value === null || item?.value === undefined || item?.value === "" || Number.isNaN(v)) return null;
    return v <= 5 ? "I" : v <= 10 ? "II" : v <= 20 ? "III" : "IV";
  };
  const isMidas = (name) => /^midas/i.test(name || "");
  // Report > Outcomes: the Migraine App shows only the MIDAS Score card (Figma).
  const getReportQuestionnaireNames = () => {
    const names = getUniqueQuestionnaireNames();
    return isMigraine ? names.filter(isMidas) : names;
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

  // Handler functions for Pain Trend / EngagementPatientReport
  const handleClickPatientReport = (type) => {
    setPatientReport(type);
  };

  const handleCategoryClick = (category) => {
    setSelectedCategory(category);
  };

  const handlePrevMonthPatientReport = () => {
    const newDate = new Date(currentMonthDatePatient.getFullYear(), currentMonthDatePatient.getMonth() - 1, 1);
    setCurrentMonthDatePatient(newDate);
  };

  const handleNextMonthPatientReport = () => {
    const newDate = new Date(currentMonthDatePatient.getFullYear(), currentMonthDatePatient.getMonth() + 1, 1);
    setCurrentMonthDatePatient(newDate);
  };

  const handlePrevFiveMonthPatientReport = () => {
    const newDate = new Date(currentTillDateMonth.getFullYear(), currentTillDateMonth.getMonth() - 1, 1);
    setCurrentTillDateMonth(newDate);
  };

  const handleNextFiveMonthPatientReport = () => {
    const newDate = new Date(currentTillDateMonth.getFullYear(), currentTillDateMonth.getMonth() + 1, 1);
    setCurrentTillDateMonth(newDate);
  };

  const handlePrevWeekPatientReport = () => {
    const newStart = new Date(currentWeekStartPatientReport);
    newStart.setDate(newStart.getDate() - 7);
    setCurrentWeekStartPatientReport(newStart);
  };

  const handleNextWeekPatientReport = () => {
    const newStart = new Date(currentWeekStartPatientReport);
    newStart.setDate(newStart.getDate() + 7);
    setCurrentWeekStartPatientReport(newStart);
  };

  const getWeeklyRange = (week) => {
    const weekStart = new Date(week);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    return `${formatDate(weekStart)} - ${formatDate(weekEnd)}`;
  };

  // Calculate data for EngagementPatientReport
  const monthData = getDaysInMonthPatientReport(
    currentMonthDatePatient.getFullYear(),
    currentMonthDatePatient.getMonth(),
    toScoreList(messageData?.total_pain_score).filter((e) => e?.date),
    currentMonthDatePatient
  );
  const weeklyData = getCurrentWeekPatientReport(
    currentMonthDatePatient.getFullYear(),
    toScoreList(messageData?.total_pain_score).filter((e) => e?.date),
    currentWeekStartPatientReport
  );
  const tillDateData = getTillDatePatientReport(
    messageData,
    maxDate,
    patientCreatedAt,
    selectedCategory
  );
  const dataLine = extractGraphData(messageData, currentMonthDatePatient);
  const dataLineWeekly = extractWeeklyGraphData(messageData, currentWeekStartPatientReport).map((entry, index, array) =>
    index === array.length - 1 ? { ...entry, name: "" } : entry
  );

  return (
    <>
      <div className="main-container mt-3">
        <div>
          <CBreadcrumb>
            {pathSegments.map((segment, index) => {
              const path = `/${pathSegments.slice(0, index + 1).join("/")}`;
              const isLastSegment = index === pathSegments.length - 1;

              return (
                <CBreadcrumbItem key={path} active={isLastSegment}>
                  {isLastSegment ? (
                    segmentNames[index] || segment
                  ) : (
                    <NavLink to={path}>
                      {segmentNames[index] || segment}
                    </NavLink>
                  )}
                </CBreadcrumbItem>
              );
            })}
          </CBreadcrumb>
        </div>
        <div className="d-flex flex-column user-sm-container bg-white flex-md-row align-items-center justify-content-between me-1">
          <div className="d-flex ps-3 py-3">
            <div
              className="pointer px-2"
              onClick={() => {
                navigate(-1);
              }}
            >
              <img
                loading="lazy"
                className=""
                src={BackArrow}
                height={16}
                width={9.6}
              />
            </div>
            <div>
              <div className="d-flex align-items-center">
                <CAvatar
                  textColor="white"
                  className="ms-2"
                  height={30}
                  src={resolveAvatar(base_url, messageData?.profile_img)}
                  onError={onAvatarError}
                ></CAvatar>
              </div>
            </div>
            {!patientReady ? (
              <div className="d-flex align-items-center gap-3 ms-2">
                <TextSkeleton width={120} />
                <TextSkeleton width={180} />
                <TextSkeleton width={140} />
                <TextSkeleton width={140} />
              </div>
            ) : (
              <>
                <div className="profile-name">
                  {[messageData?.first_name, messageData?.last_name].filter(Boolean).join(" ") || "--"}
                </div>{" "}
                <span id="divider" className="mx-2" style={{ height: "20px" }}>
                  |
                </span>
                <div>
                  <img loading="lazy" src={MessageIcon} height={18} width={20} />{" "}
                  <span>{messageData?.email || "--"}</span>
                </div>
                <div className="px-2">
                  | <strong className="font-theme-color">Diagnosis:</strong>{" "}
                  {messageData?.diagnosis || "--"}
                </div>
                <div className="px-2">
                  | <strong className="font-theme-color">Product:</strong>{" "}
                  {productName}
                </div>
              </>
            )}
          </div>
        </div>
        <div className="default-container ps-4 mt-4 bg-white">
          <div>
            <strong className="fs-20">Monitoring</strong>
          </div>
          <div className="row">
            <div className="col-md-12 d-flex justify-content-between p-2">
              <div className="col-md-4">
                <div className="d-flex">
                  <p className="fw-bold mx-2 fs-14 text-nowrap">Pain Progress:</p>
                  <PasswordStrengthBar
                    password={getScore(progressScore)}
                    scoreWords={["worse", "worse", "okay", "good", "strong"]}
                    className="custom-password-strength-bar"
                    scoreWordClassName="scoreWord pe-2"
                    // Word takes the colour of its bar (worse = red, as in Figma)
                    scoreWordStyle={{
                      color:
                        progressScore >= 9 ? "#ef4836" : progressScore >= 6 ? "#f6b44b" : progressScore >= 3 ? "#2b90ef" : "#25c281",
                    }}
                    shortScoreWord=""
                  />
                </div>
              </div>
              <div>
                <CDropdown
                  visible={isOpen}
                  variant=""
                  direction="dropstart"
                  autoClose="outside"
                  alignment={{ xs: "end", lg: "start" }}
                >
                  <CDropdownToggle size="sm" onClick={() => setIsOpen(!isOpen)}>
                    <img loading="lazy" src={IconCustomize} alt="Customize" />
                    <span className="pointer fs-14 customize-btn">
                      Customise
                    </span>
                  </CDropdownToggle>
                  <CDropdownMenu style={{ width: "230px" }}>
                    <div className="fw-bold fs-16 ps-3 p-2">
                      Customise Cards
                    </div>
                    {activeItems
                      .filter((item) => item !== mainCardKey)
                      .map((item, index) => (
                        <React.Fragment key={index}>
                          <CDropdownItem>
                            <div className="d-flex justify-content-between">
                              <div>
                                <img
                                  loading="lazy"
                                  src={DragIndicator}
                                  className="me-2"
                                  alt="Drag Indicator"
                                />
                                {item}
                              </div>
                              <img
                                loading="lazy"
                                onClick={(e) => handleDisabledItems(e, item)}
                                src={CrossBtn}
                                alt="Cross Icon"
                                width={18}
                              />
                            </div>
                          </CDropdownItem>
                          {index !==
                            activeItems.filter((i) => i !== mainCardKey)
                              .length -
                            1 && <CDropdownDivider />}
                        </React.Fragment>
                      ))}
                    <div>
                      {disabledItems?.length > 0 && (
                        <>
                          <div className="p-2 ms-2 me-2 border-bottom border-secondary mb-2" />
                          <div>
                            {disabledItems?.map((item, index) => (
                              <React.Fragment key={index}>
                                <CDropdownItem
                                  key={index}
                                  className="text-muted"
                                >
                                  <div className="d-flex justify-content-between">
                                    <div>
                                      <img
                                        loading="lazy"
                                        src={DragIndicator}
                                        className="me-2"
                                        alt="Drag Indicator"
                                        onClick={() => handleMoveToActive(item)}
                                      />
                                      {item}
                                    </div>
                                  </div>
                                </CDropdownItem>
                              </React.Fragment>
                            ))}
                          </div>
                        </>
                      )}
                    </div>

                    <div className="row pt-2 my-2">
                      <div className="col-md-12 text-center">
                        <button
                          className="btn btn-cancel-customize"
                          onClick={handleCancel}
                        >
                          Cancel
                        </button>
                        <button
                          className="btn btn-save-customize ms-2 text-white"
                          onClick={handleSave}
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  </CDropdownMenu>
                </CDropdown>
              </div>
            </div>
          </div>
          {(() => {
            // Monitoring cards (Figma): large main card on the left; on the right,
            // 2 cards on the top row and up to 3 on the bottom row.
            const cardDefs = {
              "Pain Score": { title: "Pain Function Score", value: messageData?.total_pain_score?.length ? totalPainScore : null, increaseBy: percentageChangeTotalPainScore !== null ? Number(percentageChangeTotalPainScore) : null },
              "Migraine Score": { title: "Migraine Score", value: migraineScoreList.length ? migraineScore : null, increaseBy: percentageChangeMigraineScore },
              "Migraine Days": { title: "Migraine days this month", value: migraineDaysList.length ? migraineDays : null, increaseBy: percentageChangeMigraineDays },
              Pain: { title: "Pain", value: messageData?.pain_score?.length ? painScore : null, increaseBy: percentageChangePainScore },
              Sleep: { title: "Sleep", value: messageData?.sleep_score?.length ? sleepScore : null, increaseBy: percentageChangeSleep },
              Mood: { title: "Mood", value: messageData?.mood_score?.length ? moodScore : null, increaseBy: percentageChangeMood },
              "Work Life": { title: "Work/Life", value: messageData?.worklife_score?.length ? worklifeScore : null, increaseBy: percentageChangeWorklife },
              "Work/Activity": {
                title: "Work/Activity",
                value: messageData?.worklife_score?.length ? worklifeScore : messageData?.activity_score?.length ? activityScore : null,
                increaseBy: messageData?.worklife_score?.length ? percentageChangeWorklife : percentageActivityScorePrev,
              },
              Medication: { title: "Medication", value: medicationList.length ? medicationScore : null, increaseBy: percentageChangeMedication },
            };
            // Migraine App: values from the migraine monitoring endpoint win over the patient-details ones.
            if (isMigraine && migraineMonitoring) {
              const overrides = {
                "Migraine Score": fromMonitoring("migraine_score"),
                "Migraine Days": fromMonitoring("migraine_days"),
                Pain: fromMonitoring("pain_score", "pain"),
                Sleep: fromMonitoring("sleep_score", "sleep"),
                Mood: fromMonitoring("mood_score", "mood"),
                "Work Life": fromMonitoring("worklife_score", "work_life", "worklife"),
              };
              Object.entries(overrides).forEach(([k, o]) => {
                if (o && cardDefs[k]) cardDefs[k] = { ...cardDefs[k], ...o };
              });
            }
            // Migraine days: gauge out of the days in the period (not 0–10), with
            // "This month" / "Last month" / "Past 3 months" toggles.
            if (cardDefs["Migraine Days"]) {
              const now = new Date();
              const daysIn = (y, m) => new Date(y, m + 1, 0).getDate();
              const periods = {
                this_month: { label: "This month", info: "Number of days with a migraine this month.", max: daysIn(now.getFullYear(), now.getMonth()) },
                last_month: { label: "Last month", info: "Number of days with a migraine last month.", max: daysIn(now.getFullYear(), now.getMonth() - 1) },
                last_3_months: { label: "3 months", info: "Number of days with a migraine in the past 3 months (90 days).", max: 90 },
              };
              const p = periods[migraineDaysPeriod];
              const periodValues =
                migraineDaysPeriod === "this_month"
                  ? {}
                  : migraineDaysPeriodLoading
                    ? { value: null, increaseBy: null }
                    : migraineDaysForPeriod;
              // Segmented control: the period lives here, so the title stays short and never truncates.
              const toggle = (key) => {
                const active = migraineDaysPeriod === key;
                return (
                  <button
                    key={key}
                    type="button"
                    className={`mon-period-btn${active ? " active" : ""}`}
                    aria-pressed={active}
                    title={key === "last_3_months" ? "Past 3 months" : periods[key].label}
                    onClick={() => setMigraineDaysPeriod(key)}
                  >
                    {periods[key].label}
                  </button>
                );
              };
              cardDefs["Migraine Days"] = {
                ...cardDefs["Migraine Days"],
                ...periodValues,
                title: "Migraine days",
                info: p.info,
                max: p.max,
                extra: (
                  <div className="mon-period mx-3" role="group" aria-label="Migraine days period">
                    {["this_month", "last_month", "last_3_months"].map(toggle)}
                  </div>
                ),
              };
            }
            const main = activeItems.includes(mainCardKey) ? cardDefs[mainCardKey] : null;
            const others = activeItems.filter((k) => k !== mainCardKey && cardDefs[k]).map((k) => ({ key: k, ...cardDefs[k] }));
            // Layout follows how many cards are shown: up to 3 small cards share one
            // full-height row; 4–5 split into 2 on top and the rest below (Figma).
            const singleRow = others.length <= 3;
            const topRow = singleRow ? others : others.slice(0, 2);
            const bottomRow = singleRow ? [] : others.slice(2);
            const card = (c) => (
              <div key={c.key} className="box-2_Chart mon-card">
                <Charts title={c.title} value={c.value} increaseBy={c.increaseBy} max={c.max} info={c.info} extra={c.extra} />
              </div>
            );
            if (!patientReady) {
              return (
                <div className="mon-grid">
                  <div className="box-1_Chart mon-main"><GaugeCardSkeleton large /></div>
                  <div className="mon-side">
                    <div className="mon-row" style={{ "--cols": 2 }}>{[0, 1].map((i) => <div key={i} className="box-2_Chart mon-card"><GaugeCardSkeleton /></div>)}</div>
                    <div className="mon-row" style={{ "--cols": 3 }}>{[0, 1, 2].map((i) => <div key={i} className="box-2_Chart mon-card"><GaugeCardSkeleton /></div>)}</div>
                  </div>
                </div>
              );
            }
            return (
              <div className={`mon-grid${main && others.length ? "" : " mon-grid--no-main"}`}>
                {main && (
                  <div className="box-1_Chart mon-main">
                    <Charts title={main.title} value={main.value} increaseBy={main.increaseBy} large />
                  </div>
                )}
                {others.length > 0 && <div className={`mon-side${singleRow ? " mon-side--single" : ""}`}>
                  {topRow.length > 0 && <div className="mon-row" style={{ "--cols": topRow.length }}>{topRow.map(card)}</div>}
                  {bottomRow.length > 0 && <div className="mon-row" style={{ "--cols": bottomRow.length }}>{bottomRow.map(card)}</div>}
                </div>}
              </div>
            );
          })()}
        </div>
        <div className="detail-container mt-2 bg-white">
          <div className="default-container">
            {!patientReady ? (
              <div className="row gx-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="col"><BlockSkeleton height={52} title={false} /></div>
                ))}
              </div>
            ) : (() => {
              // Action tiles, laid out per product as in Figma.
              const watchlistLabel = messageData?.iswatchlisted == true ? "Remove from Watchlist" : "Add to Watchlist";
              const tiles = isMigraine
                ? [
                    [
                      { label: "Continue Tracking", onClick: () => handleOpenOffcanvas("Tracking") },
                      { label: watchlistLabel, onClick: () => setWatchlistCanva(true) },
                      { label: trendsTitle, onClick: () => handleOpenOffcanvas(trendsTitle) },
                    ],
                    [
                      hasCoachAssigned && { label: "Coach Report Summary", onClick: () => handleOpenOffcanvas("Coach Report Summary") },
                      hasCoachAssigned && { label: "Coach Messages", onClick: () => handleOpenOffcanvas("Message Coach") },
                      { label: "Reports", onClick: () => handleOpenOffcanvas("Report") },
                    ],
                  ]
                : [
                    [
                      { label: "Continue Tracking", onClick: () => handleOpenOffcanvas("Tracking") },
                      // No separate Specific Monitoring screen exists; it opens the Reports panel.
                      { label: "Specific Monitoring", onClick: () => handleOpenOffcanvas("Report") },
                      { label: trendsTitle, onClick: () => handleOpenOffcanvas(trendsTitle) },
                    ],
                    [
                      hasCoachAssigned && { label: "Coach Report Summary", onClick: () => handleOpenOffcanvas("Coach Report Summary") },
                      hasCoachAssigned && { label: "Message Coach", onClick: () => handleOpenOffcanvas("Message Coach") },
                      { label: watchlistLabel, onClick: () => setWatchlistCanva(true) },
                    ],
                  ];
              return tiles.map((row, r) => (
                <div key={r} className="action-tile-row">
                  {row.filter(Boolean).map((tile) => (
                    <div
                      key={tile.label}
                      className="action-tile"
                      role="button"
                      tabIndex={0}
                      onClick={tile.onClick}
                      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && tile.onClick()}
                    >
                      <span className="action-tile-bar" />
                      <span className="action-tile-label">{tile.label}</span>
                      <img src={RightArrow} alt="" className="action-tile-chevron" />
                    </div>
                  ))}
                </div>
              ));
            })()}
          </div>
          <div className="">
            <Box className="px-3">
              <Accordion defaultExpanded disableGutters square
                elevation={0}
              >
                <AccordionSummary
                  className="header-reports rounded"
                  expandIcon={<ExpandMoreIcon />}
                  aria-controls="revive-content"
                  id="revive-header"
                >
                  <Typography variant="h6" className="fw-bold text-white">
                    MD Notes
                  </Typography>
                </AccordionSummary>

                <AccordionDetails>
                  <div className="d-flex justify-content-end mb-3">
                    <button
                      className="add-practice flex-items-center"
                      style={{ width: "auto", padding: "0 16px" }}
                      onClick={() => setAddMdNotesCanva(true)}
                    >
                      <img loading="lazy" src={AddIcon} height={14} width={14} alt="" />
                      <span className="ms-2">Add MD Notes</span>
                    </button>
                  </div>
                  <MDNotes
                    mdNotesData={mdNotesData}
                    refetch={refetch}
                    setMdNotesCanva={setMdNotesCanva}
                    setRowData={setRowData}
                    rowData={rowData}
                    setEdit={setEdit}
                    pagination={pagination}
                    page={page}
                    handleChangePagess={handleChangePage}
                    handleChangeRowsPerPagess={handleChangeRowsPerPage}
                    rowsPerPages={rowsPerPage}
                    isLoadingPatientData={isLoadingPatientData}
                  />
                </AccordionDetails>
              </Accordion>

              <Accordion className=" mt-2" disableGutters square elevation={0}>
                <AccordionSummary
                  className="header-reports rounded"
                  expandIcon={<ExpandMoreIcon />}
                  aria-controls="revive-content"
                  id="revive-header"
                >
                  <Typography variant="h6" className="fw-bold text-white">
                    Monitoring History
                  </Typography>
                </AccordionSummary>

                <AccordionDetails>
                  <MonitoringHistory
                    messageData={messageData}
                    patientId={patientId}
                    refetch={refetch}
                    isLoadingPatientData={isLoadingPatientData}
                  />
                </AccordionDetails>
              </Accordion>
            </Box>
          </div>
        </div>
      </div>
      <MdNotesCanva
        mdNotesCanva={mdNotesCanva}
        setMdNotesCanva={setMdNotesCanva}
        patientId={patientId}
        refetch={refetch}
        edit={edit}
        mdNotesData={rowData}
        setEdit={setEdit}
        onclose={() => setMdNotesCanva(false)}
      />
      <>
        <COffcanvas
          className="ps-3  pt-3 default_offcanvas_add bg-white"
          backdrop="static"
          placement="bottom"
          visible={bottomCanva}
          style={{ height: "auto" }}
          onHide={() => setBottomCanva(false)}
        >
          {title === "Migraine Trends" && (
            // Drag handle shown at the top of the sheet in the Figma design.
            <div
              style={{
                position: "absolute",
                top: "20px",
                left: "50%",
                transform: "translateX(-50%)",
                width: "64px",
                height: "8px",
                borderRadius: "24px",
                backgroundColor: "#D6D8E7",
              }}
            />
          )}
          <COffcanvasHeader>
            <COffcanvasTitle className={title === "Report" ? "rpt-sheet-title" : ""}>{title}</COffcanvasTitle>
            <CCloseButton
              className="text-reset modal-close-cross me-3"
              onClick={() => {
                setBottomCanva(false);
                setComments("");
              }}
            />
          </COffcanvasHeader>
          <div
            style={{ borderBottom: "1px solid #F5F5F5", marginBottom: "1px" }}
          ></div>

          <COffcanvasBody>
            {title === "Tracking" ? (
              <div>
                <div>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={continueTracking}
                        onChange={(e) => setContinueTracking(e.target.checked)}
                      />
                    }
                    label="Continue tracking"
                  />
                </div>
                {continueTracking === true ? (
                  <div>
                    <textarea
                      className="form-control px-3 py3 mt-4"
                      aria-label="minimum height"
                      rows={3}
                      placeholder="Enter your comments here"
                      value={comments}
                      onChange={handleCommentsChange}
                      maxLength={MAX_COMMENT_LENGTH}
                    />
                    <div className={`form-text text-end ${comments.length >= MAX_COMMENT_LENGTH ? "text-danger" : "text-muted"}`}>
                      {comments.length}/{MAX_COMMENT_LENGTH} characters
                    </div>
                  </div>
                ) : null}
                <div className="col-md-12 mt-4">
                  <div className="row pt-2">
                    <div className="col-md-12 text-end">
                      <button
                        type="submit"
                        className="btn btn-save ms-2 text-white fw-bold"
                        onClick={(e) => {
                          // comments are cleared on success (see addMDNotesSuccess effect)
                          handleSubmit(e, "Continue-Tracking");
                        }}
                        disabled={btnDisable === true}
                      >
                        Submit
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : title === "Pain Trends" || title === "Migraine Trends" ? (
              <>
                <EngagementPatientReport
                  patientReport={patientReport}
                  handleClickPatientReport={handleClickPatientReport}
                  providerReportGraph={false}
                  monthData={monthData}
                  weeklyData={weeklyData}
                  tillDateData={tillDateData}
                  dataLine={dataLine}
                  dataLineWeekly={dataLineWeekly}
                  handlePrevMonthPatientReport={handlePrevMonthPatientReport}
                  handleNextMonthPatientReport={handleNextMonthPatientReport}
                  handlePrevFiveMonthPatientReport={handlePrevFiveMonthPatientReport}
                  handleNextFiveMonthPatientReport={handleNextFiveMonthPatientReport}
                  handleNextWeekPatientReport={handleNextWeekPatientReport}
                  handlePrevWeekPatientReport={handlePrevWeekPatientReport}
                  handleCategoryClick={handleCategoryClick}
                  selectedCategory={selectedCategory}
                  currentMonthDatePatient={currentMonthDatePatient}
                  currentWeekStartPatientReport={currentWeekStartPatientReport}
                  getWeeklyRange={getWeeklyRange}
                  maxDate={maxDate}
                  patientCreatedAt={patientCreatedAt}
                  showMigraineDays={title === "Migraine Trends"}
                />
              </>
            ) : title === "Coach Report Summary" ? (
              <div className="mb-5 pb-4">
                <p>
                  <strong>Date :-</strong>{" "}
                  <span>
                    {messageData?.coach_to_mdreport?.[0]?.created_on
                      ? formatDate(
                        messageData.coach_to_mdreport[0].created_on,
                        "MM/dd/yyyy"
                      )
                      : "N/A"}
                  </span>
                </p>

                <p>
                  <strong>Comment :-</strong>{" "}
                  {messageData?.coach_to_mdreport[0]?.description}
                </p>
              </div>
            ) : title === "Report" ? (
              <div className="text-left provider-report">
                {isLoadingPatientData ? (
                  <><BlockSkeleton height={46} title={false} /><BlockSkeleton height={46} title={false} /><BlockSkeleton height={260} title={false} /></>
                ) : (
                  <>
                    {/* Outcomes Accordion */}
                    <Accordion
                      defaultExpanded={false}
                      className="rounded-1 accordion-spacing"
                    >
                      <AccordionSummary
                        className="header-reports"
                        expandIcon={<ExpandMoreIcon />}
                        aria-controls="outcomes-content"
                        id="outcomes-header"
                      >
                        <Typography variant="h6" className="fw-bold text-white">
                          Outcomes
                        </Typography>
                      </AccordionSummary>
                      <AccordionDetails>
                        {/* Figma: forms-reviewed box, divider, then 2 questionnaire cards per row */}
                        <div className="rpt-forms-box">
                          <span className="rpt-forms-label">Outcome Forms Reviewed</span>
                          <span className="rpt-forms-count">{getReportQuestionnaireNames().length}</span>
                        </div>

                        {getReportQuestionnaireNames().length > 0 && (
                          <>
                            <hr className="rpt-divider" />
                            <div className={`rpt-cards${getReportQuestionnaireNames().length === 1 ? " rpt-cards--single" : ""}`}>
                              {getReportQuestionnaireNames().map((questionnaireName) => (
                                <div key={questionnaireName} className="rpt-card">
                                  <div className="rpt-card-title">
                                    {isMidas(questionnaireName) && !/score/i.test(questionnaireName) ? `${questionnaireName} Score` : questionnaireName}
                                  </div>
                                  <hr className="rpt-card-divider" />
                                  <div className="rpt-values">
                                    {getQuestionnaireDataByName(questionnaireName)
                                      .slice(0, 4)
                                      .map((item, index) => {
                                        let score;
                                        if (questionnaireName === "PROMIS Global") {
                                          score = item.promis_global_overall ?? "-";
                                        } else if (
                                          ["NDI", "FAAM", "ODI"].includes(
                                            (questionnaireName || "").toUpperCase()
                                          )
                                        ) {
                                          score = `${item.value}%`;
                                        } else if (isMidas(questionnaireName)) {
                                          // Figma: "20- Grade III"
                                          const grade = midasGrade(item);
                                          score = grade ? `${item.value}- Grade ${grade}` : item.value ?? "-";
                                        } else {
                                          score = item.value;
                                        }

                                        return (
                                          <div key={index} className="rpt-value">
                                            <div className="rpt-value-number">{score}</div>
                                            <div className="rpt-value-date">
                                              {formatDate(item.date, "M/dd/yyyy")}
                                            </div>
                                          </div>
                                        );
                                      })}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </>
                        )}
                      </AccordionDetails>
                    </Accordion>

                    {/* Medicine Details Accordion */}
                    <Accordion
                      defaultExpanded={false}
                      className="rounded-1 accordion-spacing"
                    >
                      <AccordionSummary
                        className="header-reports"
                        expandIcon={<ExpandMoreIcon />}
                        aria-controls="medicine-content"
                        id="medicine-header"
                      >
                        <Typography variant="h6" className="fw-bold text-white">
                          Medicine Details
                        </Typography>
                      </AccordionSummary>
                      <AccordionDetails>
                        <EngagementMedicineReport patientData={messageData} />
                      </AccordionDetails>
                    </Accordion>

                    {/* Engagement Reports Accordion */}
                    <Accordion
                      expanded={true} // Force always expanded
                      className="rounded-1 accordion-spacing"
                    >
                      <AccordionSummary
                        className="header-reports"
                        aria-controls="engagement-content"
                        id="engagement-header"
                        // Remove click handler to prevent collapsing
                        onClick={(e) => e.preventDefault()}
                        style={{ cursor: "default" }} // Remove pointer cursor
                      >
                        <Typography variant="h6" className="fw-bold text-white">
                          Engagement Reports
                        </Typography>
                      </AccordionSummary>
                      <AccordionDetails>
                        <PatientEngagement
                          patientId={patientId}
                          providerReportGraph={true}
                        />
                      </AccordionDetails>
                    </Accordion>

                    {/* Revive Engagement Accordion */}
                    <Accordion
                      defaultExpanded={false}
                      className="rounded-1 accordion-spacing"
                    >
                      <AccordionSummary
                        className="header-reports rounded"
                        expandIcon={<ExpandMoreIcon />}
                        aria-controls="revive-content"
                        id="revive-header"
                      >
                        <Typography variant="h6" className="fw-bold text-white">
                          Revive Engagement
                        </Typography>
                      </AccordionSummary>
                      <AccordionDetails>
                        <div className="d-flex flex-wrap">
                          <div className="report-layout d-flex align-items-center mt-2 me-4">
                            <div className="outcome-card-header-cancat-orange me-2"></div>
                            <div className="main-outcome-div">
                              <span className="text-secondary">
                                Monitoring Time
                              </span>
                              <span className="fw-bold font-theme-color ms-2">
                                {" "}
                                {formatTime(
                                  messageData?.session_ids?.reduce(
                                    (sum, billing) =>
                                      sum +
                                      (billing?.sessions?.reduce(
                                        (sessionSum, session) =>
                                          sessionSum +
                                          (session?.total_time || 0),
                                        0
                                      ) || 0),
                                    0
                                  )
                                )}
                              </span>
                            </div>
                          </div>
                          

                          <div className="report-layout d-flex align-items-center mt-2 me-4">
                            <div className="outcome-card-header-cancat-orange me-2"></div>
                            <div className="main-outcome-div">
                              <span className="text-secondary">
                                Email Communications
                              </span>
                              <span className="fw-bold font-theme-color ms-2">
                                {(() => {
                                  // coach_email_count: list of emails sent (or count entries)
                                  const list = messageData?.coach_email_count || [];
                                  const n = list.reduce(
                                    (sum, x) => sum + (typeof x === "number" ? x : Number(x?.count) || 1),
                                    0
                                  );
                                  return `${n} ${n === 1 ? "email" : "emails"}`;
                                })()}
                              </span>
                            </div>
                          </div>

                          <div className="report-layout d-flex align-items-center mt-2 me-4">
                            <div className="outcome-card-header-cancat-orange me-2"></div>
                            <div className="main-outcome-div">
                              <span className="text-secondary">
                                Internal Messaging{" "}
                              </span>
                              <span className="fw-bold font-theme-color ms-2">
                                {`${messageData?.messageCount || 0} ${messageData?.messageCount === 1 ? "message" : "messages"}`}
                              </span>
                            </div>
                          </div>
                        </div>
                      </AccordionDetails>
                    </Accordion>
                  </>
                )}
              </div>
            ) : (
              ""
            )}
          </COffcanvasBody>
        </COffcanvas>
      </>
      <AddMdNotesCanva
        visible={addMdNotesCanva}
        onClose={() => setAddMdNotesCanva(false)}
        patientId={patientId}
        refetch={refetch}
      />
      <WatchlistCanva
        visible={watchlistCanva}
        onClose={() => setWatchlistCanva(false)}
        isWatchlisted={messageData?.iswatchlisted === true}
        onToggleWatchlist={() => {
          setWatchlistCanva(false);
          handleOpenConfirmation();
        }}
      />
      <ApproveModal
        approveModal={confirmationPopup}
        content={
          messageData?.iswatchlisted === true
            ? "Do you want to remove this from watchlist?"
            : "Do you want to add this to watchlist?"
        }
        onClose={onClosePopup}
        selectedRowId={patientId}
        onConfirm={handleWatchedList}
        messageData={messageData}
        watchList={"true"}
      />
    </>
  );
};

export default MyPatientDetails;
