import React, { useEffect, useState, useRef, useCallback } from "react";
import ReactMarkdown from "react-markdown";
import { io } from "socket.io-client";
import { useSelector } from "react-redux";
import { formatDate } from "../../../../utils/dateUtils";
import { base_url } from "../../../../global/global";
import { ChatSkeleton } from "../../../../Components/Skeletons/Skeletons";
import { useNotifications } from "../../../../Components/header/Notifications";
import "./Communication.scss";

// Round avatar; falls back to the first letter of the name when there is no image or it fails.
const Avatar = ({ src, name }) => {
  const [broken, setBroken] = useState(false);
  return src && !broken ? (
    <img loading="lazy" src={src} alt={name} className="cm-avatar" onError={() => setBroken(true)} />
  ) : (
    <span className="cm-avatar cm-avatar--initial" aria-hidden="true">{(name || "?").charAt(0).toUpperCase()}</span>
  );
};

const Communication = ({ state }) => {
  const { markMessageChatAsRead } = useNotifications();
  const [isEdit, setIsEdit] = useState("md");
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [chatRoomIds, setChatRoomIds] = useState({ providerCoachChatId: null, patientCoachChatId: null });
  const [currentChatId, setCurrentChatId] = useState(state?.chatId || null);
  const loggedInUser = useSelector((state) => state?.user?.userData?.first_name);
  const userobject_id = useSelector((state) => state?.user?.id);
  const userTypeget = useSelector((state) => state?.user?.userType);
  const coachImage = useSelector((state) => state?.user?.profileData?.profile_img);
  const patientId = state?._id ? state?._id : state?.patientId;
  const patientImage = useSelector((state) => state?.allPatients?.patient?.patientData?.profile_img);
  const {
    senderProfileImage,
  } = state || {};
  const providerImage = useSelector((state) => state?.allPatients?.patient?.patientData?.provider?.profile_img);
  const socketRef = useRef();
  const currentChatIdRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);

  // Add timeout to prevent infinite loading
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (isLoading) {
        setIsLoading(false);
      }
    }, 10000); // 10 seconds timeout

    return () => clearTimeout(timeout);
  }, [isLoading]);
  const chatParticipantImage = isEdit === "md" ? providerImage || patientImage : patientImage;

  useEffect(() => {
    if (currentChatId) {
      markMessageChatAsRead(currentChatId);
    }
  }, []);

  useEffect(() => {
    // Initialize socket connection
    socketRef.current = io(process.env.REACT_APP_SOCKET_SERVER_URL || base_url, {
      // ngrok free plan: skip its browser-warning page on the polling transport.
      extraHeaders: { "ngrok-skip-browser-warning": "true" },
    });

    socketRef.current.on("connect", () => {

    });

    socketRef.current.on("disconnect", () => {

    });

    socketRef.current.on("room_created", (data) => {
      if (data.providerCoachChatId && data.patientCoachChatId) {
        setChatRoomIds({
          providerCoachChatId: data.providerCoachChatId,
          patientCoachChatId: data.patientCoachChatId,
        });

        const notificationChatId = state?.chatId;
        const targetChatId = notificationChatId
          ? notificationChatId
          : isEdit === "md" ? data.providerCoachChatId : data.patientCoachChatId;
        setCurrentChatId(targetChatId || null);
      } else {
        console.error("Missing room IDs in room_created event:", data);
      }
    });

    socketRef.current.on("error", (error) => {
      console.error("Socket error:", error);
    });

    socketRef.current.on("chatHistory", (fetchedMessages) => {
      setIsLoading(false);
      if (fetchedMessages.length > 0) {
        setMessages((prevMessages) => {
          const allMessages = [...prevMessages, ...fetchedMessages];
          const uniqueMessages = Array.from(new Map(allMessages.map((msg) => [msg._id, msg])).values());
          return uniqueMessages;
        });
      } else {
        console.log('📭 No messages in chat history');
      }
    });

    // Handle new messages
    socketRef.current.on("new_message", (message) => {
      if (message?.chatId && message.chatId === currentChatIdRef.current) {
        setMessages((prevMessages) => {
          const updated = [...prevMessages, message];
          return Array.from(new Map(updated.map((msg) => [msg._id, msg])).values());
        });
      } else {
        console.warn("Message not for the current chat room. Ignoring.");
      }
    });

    if (userobject_id && userTypeget && patientId) {
      socketRef.current.emit("getChatRooms", { userId: userobject_id, userType: userTypeget, patientId });

      socketRef.current.on("chatRooms", (data) => {
        if (data.error) {
          console.error('❌ ChatRooms error:', data.error);
          setIsLoading(false);
          return;
        }

        const providerCoachChatId = data.chatRooms?.find((room) => room.chatType === "Provider-Coach")?._id || null;
        const patientCoachChatId = data.chatRooms?.find((room) => room.chatType === "Patient-Coach")?._id || null;


        setChatRoomIds({ providerCoachChatId, patientCoachChatId });

        const notificationChatId = state?.chatId;
        const targetChatId = notificationChatId
          ? notificationChatId
          : isEdit === "md" ? providerCoachChatId : patientCoachChatId;

        setCurrentChatId(targetChatId || null);

        if (targetChatId) {
          socketRef.current.emit("getChat", targetChatId);
        }
      });
    }

    return () => {
      socketRef.current.disconnect();
    };
  }, [userobject_id, userTypeget, patientId]);

  useEffect(() => {
    if (chatRoomIds.providerCoachChatId === null || chatRoomIds.patientCoachChatId === null) {
      socketRef.current.emit("createRoom", {
        patientId,
        loggedInUserId: userobject_id,
        loggedInUserType: userTypeget === "coach" ? "CoachProviderModel" : userTypeget,
      });
    }
  }, [chatRoomIds, patientId, userobject_id, userTypeget]);

  // When arriving via notifications, ensure correct tab is selected based on chatId
  useEffect(() => {
    if (!state?.chatId) return;
    const { providerCoachChatId, patientCoachChatId } = chatRoomIds || {};
    if (state.chatId === patientCoachChatId) {
      setIsEdit("patient");
      setCurrentChatId(state.chatId);
    } else if (state.chatId === providerCoachChatId) {
      setIsEdit("md");
      setCurrentChatId(state.chatId);
    }
  }, [state?.chatId, chatRoomIds]);

  useEffect(() => {
    currentChatIdRef.current = currentChatId;
  }, [currentChatId]);

  // React to chatId changes from navigation state (e.g., switching notifications/patients)
  useEffect(() => {
    if (state?.chatId) {
      setCurrentChatId(state.chatId);
    }
  }, [state?.chatId]);

  useEffect(() => {
    const socket = socketRef.current;

    if (socket && socket.connected && currentChatId) {
      socket.emit("join_chat", currentChatId);
      socket.emit("getChat", currentChatId);
    }

    return () => {
      if (socket && socket.connected && currentChatId) {
        socket.emit("leave_chat", currentChatId);
      }
    };
  }, [currentChatId, userobject_id]);

  const handleSendMessage = useCallback(() => {
    const messageToSend = newMessage.trim();
    if (messageToSend && currentChatId) {
      const senderDetails = {
        first_name: loggedInUser || "Unknown",
      };

      const message = {
        chatId: currentChatId,
        sender: userobject_id,
        senderType: userTypeget,
        senderDetails,
        text: messageToSend,
        timestamp: new Date(),
        isPending: true,
      };

      socketRef.current.emit("sendMessage", message, (ack) => {
        if (ack.error) {
          console.error(`Message failed to send: ${ack.error}`);
        } else if (ack.messageDetails && ack.messageDetails._id) {
          setMessages((prevMessages) =>
            prevMessages.map((msg) =>
              msg.timestamp === message.timestamp
                ? { ...msg, ...ack.messageDetails, isPending: false }
                : msg
            )
          );
        }
      });

      setNewMessage("");
    }
  }, [newMessage, currentChatId, loggedInUser, userobject_id, userTypeget]);

  const toggle = (val) => {
    setIsEdit(val);

    const targetChatId = val === "md" ? chatRoomIds.providerCoachChatId : chatRoomIds.patientCoachChatId;
    setCurrentChatId(targetChatId);
  };

  const providerCoachMessages = messages.filter((msg) => msg.chatId === chatRoomIds.providerCoachChatId);
  const patientCoachMessages = messages.filter((msg) => msg.chatId === chatRoomIds.patientCoachChatId);

  const messagesEndRef = useRef(null);

  // Function to scroll to the bottom
  const scrollToBottom = () => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  };

  useEffect(() => {
    if (!currentChatId) return;
    // Whenever messages change, check for unread in current chat
    const unread = messages.some(msg => !msg.readBy?.includes(userobject_id) && msg.chatId === currentChatId);
    if (unread) {
      markMessageChatAsRead(currentChatId);
    }
  }, [messages, currentChatId, userobject_id]);
  // Scroll to the bottom when messages change
  useEffect(() => {
    scrollToBottom();
  }, [isEdit, providerCoachMessages, patientCoachMessages]);

  // Avatar URL: absolute URLs as-is, server paths prefixed with base_url; null = show initials.
  const imageUrl = (path) => (!path ? null : /^https?:\/\//.test(path) ? path : base_url + path);
  const nameOf = (msg) =>
    [msg.senderDetails?.first_name, msg.senderDetails?.last_name].filter(Boolean).join(" ") || "Unknown";
  // Figma shows "12:00am"; older messages also get the date so the day isn't lost.
  const timeOf = (ts) => {
    if (!ts) return "";
    const d = new Date(ts);
    const time = formatDate(d, "hh:mma").toLowerCase();
    return d.toDateString() === new Date().toDateString() ? time : `${formatDate(d, "MM/dd/yyyy")} ${time}`;
  };
  const shown = isEdit === "md" ? providerCoachMessages : patientCoachMessages;
  const send = () => {
    if (!newMessage.trim()) return;
    handleSendMessage();
    setTimeout(scrollToBottom, 100);
  };

  // Figma "Communication_MD" / "Communication_Patient": the coach's own messages on the left
  // (yellow in MD chat, grey in patient chat), the other person's on the right in green.
  return (
    <div className="default-container mt-3 bg-white cm">
      <div className="cm-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={isEdit === "md"} className={isEdit === "md" ? "active" : ""} onClick={() => toggle("md")}>
          MD Chat Log
        </button>
        <button type="button" role="tab" aria-selected={isEdit === "patient"} className={isEdit === "patient" ? "active" : ""} onClick={() => toggle("patient")}>
          Patient Chat Log
        </button>
      </div>

      {isLoading ? (
        <ChatSkeleton />
      ) : shown.length > 0 ? (
        <div className="cm-list">
          {shown.map((msg, index) => {
            const mine = msg.sender === userobject_id;
            const name = nameOf(msg);
            const avatar = mine ? imageUrl(coachImage) : senderProfileImage || imageUrl(chatParticipantImage);
            return (
              <div key={msg._id || index} className={`cm-msg ${mine ? "is-mine" : "is-theirs"}`}>
                <div className="cm-meta">
                  <Avatar src={avatar} name={name} />
                  <b>{name}</b>
                  <span className="cm-dot" />
                  <span className="cm-time">{timeOf(msg.timestamp || msg.createdAt)}</span>
                </div>
                <div className={`cm-bubble ${mine ? (isEdit === "md" ? "is-md" : "is-patient") : ""}`}>
                  <div className="markdown-container">
                    <ReactMarkdown>{msg.text || ""}</ReactMarkdown>
                  </div>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>
      ) : (
        <div className="text-center my-5">No messages yet. Start the conversation!</div>
      )}

      <div className="cm-composer">
        <input
          key={isEdit}
          type="text"
          placeholder="Write Your Message Here"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") send();
          }}
        />
        <button type="button" className="cm-send" aria-label="Send message" disabled={!newMessage.trim() || !currentChatId} onClick={send}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#F88200" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 2 11 13" />
            <path d="M22 2 15 22l-4-9-9-4 20-7Z" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default Communication;
