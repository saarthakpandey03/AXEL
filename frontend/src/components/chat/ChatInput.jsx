import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import {
  Plus,
  Mic,
  ArrowUp,
  FileText,
  Image as ImageIcon,
  X,
  ChevronDown,
  Sparkles,
  AudioLines,
  VolumeX,
  Square,
  X as CloseIcon,
} from "lucide-react";

import { getSessionId, sendMessage } from "../../services/chatApi";
import api from "../../services/api";
import { generateImage } from "../../services/imageApi";
import { useSettings } from "../../context/SettingsContext";
import { cancelSpeech, speakResponse } from "../../utils/speechSynthesis";

const currentTimestamp = () => Date.now();

const ChatInput = ({
  setMessages,
  isTyping,
  setChatLoading,
  setRecentChats,
  setActiveChatId,
  activeChatId,
  activeChatIdRef,
  chatGeneration,
  onManageApiKeys,
}) => {
  // =====================================================
  // MESSAGE STATE
  // =====================================================
  const {
    enterToSend,
    notify,
    speechPreferences,
} = useSettings();

  const [message, setMessage] = useState("");
  const [usage, setUsage] = useState(null);
  const [isListening, setIsListening] = useState(false);
  const [voiceMode, setVoiceMode] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState("idle");
  const [voiceMuted, setVoiceMuted] = useState(false);
  const voiceModeRef = useRef(false);
  const startingRecordingRef = useRef(false);
  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const audioContextRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const audioChunksRef = useRef([]);
  const draftBeforeSpeechRef = useRef("");
  const voiceDraftRef = useRef(false);
  const messageEditVersionRef = useRef(0);
  const composerConversationRef = useRef(
    activeChatId || `new:${chatGeneration}`
  );
  const activeConversationRef = useRef(activeChatId);
  const requestIdsByConversationRef = useRef(new Map());

  const markActiveChat = (sessionId) => {
    if (!sessionId) return;
    localStorage.setItem("active_chat_id", sessionId);
    localStorage.setItem("session_id", sessionId);
    activeConversationRef.current = sessionId;
    if (activeChatIdRef) activeChatIdRef.current = sessionId;
    setActiveChatId?.(sessionId);
  };

  const [showUploadMenu, setShowUploadMenu] = useState(false);

  const [selectedFile, setSelectedFile] = useState(null);
  const previewUrlRef = useRef(null);

  const [uploadingByChatId, setUploadingByChatId] = useState({});
  const uploading = Boolean(uploadingByChatId[activeChatId]);

  const setConversationUploading = (chatId, value) => {
    if (!chatId) return;
    setUploadingByChatId((previous) => {
      if (Boolean(previous[chatId]) === Boolean(value)) return previous;
      const next = { ...previous };
      if (value) next[chatId] = true;
      else delete next[chatId];
      return next;
    });
  };

  const [previewUrl, setPreviewUrl] = useState(null);

  // =====================================================
  // AI MODEL STATE
  // =====================================================

  const [selectedProvider, setSelectedProvider] = useState(() => {
    return localStorage.getItem("axel_provider") || "gemini";
  });

  const [selectedModel, setSelectedModel] = useState(() => {
    return localStorage.getItem("axel_model") || "gemini-3.5-flash";
  });

    const [imageMode, setImageMode] = useState(false);

    const [imageAspectRatio] = useState("1:1");

    const [imageSize] = useState("1K");


  // =====================================================
  // MODEL OPTIONS
  // =====================================================

  const models = {
    gemini: [
      {
        label: "Gemini Flash",
        value: "gemini-3.5-flash",
      },
    ],

    groq: [
      {
          label: "GPT OSS 120B",
          value: "openai/gpt-oss-120b"
      },
    ],
  };

  // =====================================================
  // REFS
  // =====================================================

  const fileInputRef = useRef(null);

  const setFilePreview = (file) => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    const nextUrl = file?.type?.startsWith("image/")
      ? URL.createObjectURL(file)
      : null;
    previewUrlRef.current = nextUrl;
    setPreviewUrl(nextUrl);
  };

  const composerConversationKey = activeChatId || `new:${chatGeneration}`;

  const refreshUsage = useCallback(async () => {
    const sessionId = activeChatIdRef?.current || activeConversationRef.current || activeChatId || getSessionId();
    if (!sessionId) return;
    try {
      const { data } = await api.get(`/api/chat/usage?provider=${selectedProvider}`, {
        headers: { "X-Session-ID": sessionId },
      });
      setUsage(data);
    } catch {
      // The backend remains authoritative when the status request is unavailable.
    }
  }, [activeChatId, activeChatIdRef, selectedProvider]);

  useLayoutEffect(() => {
    activeConversationRef.current = activeChatIdRef?.current ?? activeChatId;
    if (composerConversationRef.current === composerConversationKey) return;
    composerConversationRef.current = composerConversationKey;
    setMessage("");
    setSelectedFile(null);
    setFilePreview(null);
    setShowUploadMenu(false);
    setImageMode(false);
  }, [composerConversationKey, activeChatId, activeChatIdRef]);

  useEffect(() => { refreshUsage(); }, [chatGeneration, refreshUsage]);

  useEffect(() => {
    window.addEventListener("axel-provider-key-change", refreshUsage);
    return () => window.removeEventListener("axel-provider-key-change", refreshUsage);
  }, [refreshUsage]);

  useEffect(() => () => {
    clearTimeout(silenceTimerRef.current);
    cancelSpeech();
    if (mediaRecorderRef.current?.state === "recording") mediaRecorderRef.current.stop();
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    audioContextRef.current?.close();
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
  }, []);

  const stopVoiceRecording = () => {
    clearTimeout(silenceTimerRef.current);
    if (mediaRecorderRef.current?.state === "recording") mediaRecorderRef.current.stop();
  };

  const deactivateVoiceMode = () => {
    voiceModeRef.current = false;
    setVoiceMode(false);
    setVoiceStatus("idle");
    clearTimeout(silenceTimerRef.current);
    cancelSpeech();
    stopVoiceRecording();
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    mediaStreamRef.current = null;
    audioContextRef.current?.close();
    audioContextRef.current = null;
  };

  const toggleSpeechRecognition = async () => {
    if (mediaRecorderRef.current?.state === "recording") {
      stopVoiceRecording();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      notify("Voice input unavailable", "This browser does not support audio recording.");
      if (voiceModeRef.current) deactivateVoiceMode();
      return;
    }
    if (startingRecordingRef.current) return;
    startingRecordingRef.current = true;
    const requestedVoiceMode = voiceModeRef.current;
    draftBeforeSpeechRef.current = message.trimEnd();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (requestedVoiceMode && !voiceModeRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      const audioContext = new AudioContext();
      audioContextRef.current = audioContext;
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 512;
      audioContext.createMediaStreamSource(stream).connect(analyser);
      const levels = new Uint8Array(analyser.fftSize);
      let speechDetected = false;
      const listeningStartedAt = currentTimestamp();
      let lastVoiceAt = listeningStartedAt;
      const monitorSilence = () => {
        if (recorder.state !== "recording") return;
        analyser.getByteTimeDomainData(levels);
        let sum = 0;
        for (const sample of levels) { const centered = (sample - 128) / 128; sum += centered * centered; }
        const rms = Math.sqrt(sum / levels.length);
        if (rms > 0.025) {
          speechDetected = true;
          lastVoiceAt = Date.now();
        }
        const silenceLimit = speechDetected ? 2500 : 3000;
        const silenceStart = speechDetected ? lastVoiceAt : listeningStartedAt;
        if (Date.now() - silenceStart >= silenceLimit) { stopVoiceRecording(); return; }
        silenceTimerRef.current = setTimeout(monitorSilence, 150);
      };
      recorder.ondataavailable = (event) => { if (event.data.size) audioChunksRef.current.push(event.data); };
      recorder.onstop = async () => {
        setIsListening(false);
        stream.getTracks().forEach((track) => track.stop());
        try { await audioContext.close(); } catch { /* already closed */ }
        mediaStreamRef.current = null;
        audioContextRef.current = null;
        mediaRecorderRef.current = null;
        if (!speechDetected) {
          audioChunksRef.current = [];
          if (voiceModeRef.current) deactivateVoiceMode();
          else setVoiceStatus("idle");
          return;
        }
        if (!audioChunksRef.current.length) {
          if (voiceModeRef.current) deactivateVoiceMode();
          return;
        }
        try {
          const audio = new Blob(audioChunksRef.current, { type: recorder.mimeType || "audio/webm" });
          const form = new FormData();
          form.append("file", audio, "voice.webm");
          const { data } = await api.post("/transcribe", form, { timeout: 120000 });
          const transcript = (data.text || "").trim();
          if (transcript) {
            setMessage([draftBeforeSpeechRef.current, transcript].filter(Boolean).join(draftBeforeSpeechRef.current ? " " : ""));
            voiceDraftRef.current = true;
            if (voiceModeRef.current) {
              setVoiceStatus("thinking");
              const spokenDraft = [draftBeforeSpeechRef.current, transcript].filter(Boolean).join(draftBeforeSpeechRef.current ? " " : "");
              setMessage(spokenDraft);
              await handleSend(spokenDraft);
            }
          }
          else {
            notify("Voice input", "No speech was detected. Try recording again.");
            if (voiceModeRef.current) deactivateVoiceMode();
          }
        } catch (error) {
          notify("Transcription failed", error.response?.data?.detail || "Could not transcribe this recording. Please try again.");
          if (voiceModeRef.current) deactivateVoiceMode();
        }
      };
      recorder.start(250);
      setIsListening(true);
      silenceTimerRef.current = setTimeout(monitorSilence, 150);
    } catch (error) {
      setIsListening(false);
      setVoiceStatus("error");
      mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
      notify("Microphone unavailable", error.name === "NotAllowedError" ? "Microphone permission was denied. Allow microphone access in your browser settings." : "Could not access the microphone. Check browser permissions and try again.");
      if (voiceModeRef.current) deactivateVoiceMode();
    } finally {
      startingRecordingRef.current = false;
    }
  };

  // =====================================================
  // SAVE SELECTED MODEL
  // =====================================================

  useEffect(() => {
    localStorage.setItem("axel_provider", selectedProvider);

    localStorage.setItem("axel_model", selectedModel);
  }, [selectedProvider, selectedModel]);

  // =====================================================
  // PROVIDER CHANGE
  // =====================================================

  const handleProviderChange = (provider) => {
    const firstModel = models[provider]?.[0];
    setSelectedProvider(provider);

    if (firstModel) {
      setSelectedModel(firstModel.value);
    }
  };

  // =====================================================
  // FILE UPLOAD
  // =====================================================

  const handleFileUpload = (file) => {
    if (!file) return;

    setSelectedFile(file);
    setFilePreview(file);
    setShowUploadMenu(false);
  };

  // =====================================================
  // REMOVE FILE
  // =====================================================

  const removeFile = () => {
    if (uploading) return;

    setSelectedFile(null);
    setFilePreview(null);
  };

  // =====================================================
  // FILE PICKER
  // =====================================================

  const openFilePicker = (type) => {
    if (!fileInputRef.current) {
      return;
    }

    if (type === "files") {
      fileInputRef.current.accept = ".pdf,.docx,.pptx,.xlsx,.xls,.csv,.json,.txt,.md,.rtf,.py,.js,.jsx,.ts,.tsx,.html,.css,.java,.c,.h,.cpp,.cc,.sql,.xml,.yaml,.yml,.log";
    } else {
      fileInputRef.current.accept =
        "image/png,image/jpeg,image/jpg,image/webp,image/gif";
    }

    fileInputRef.current.click();

    setShowUploadMenu(false);
  };

  // =====================================================
  // UPDATE RECENT CHAT HISTORY
  // =====================================================

    const updateRecentChat = (
        sessionId,
        userMessage,
        aiMessage = null
    ) => {
        if (!sessionId) return;

        setRecentChats((prev) => {

            const normalizedChats = prev.map((chat) => ({
                ...chat,
                id:
                    chat.id ||
                    chat.sessionId ||
                    crypto.randomUUID(),
            }));

            const existingChat = normalizedChats.find(
                (chat) => chat.sessionId === sessionId || chat.id === sessionId
            );

            const existingMessages = existingChat?.messages || [];
            const messages = [...existingMessages];
            for (const candidate of [userMessage, aiMessage]) {
                if (!candidate) continue;
                const messageIndex = messages.findIndex((item) => item.id === candidate.id);
                if (messageIndex >= 0) {
                    messages[messageIndex] = { ...messages[messageIndex], ...candidate };
                } else {
                    messages.push(candidate);
                }
            }
            const titleMessage = userMessage || existingMessages.find((item) => item.role === "user");

            const updatedChat = existingChat
                ? {
                      ...existingChat,
                      sessionId,
                      messages,

                      title:
                          existingChat.title ||
                          titleMessage?.content?.slice(
                              0,
                              40
                          ) ||
                          titleMessage?.attachment?.name ||
                          "New Chat",

                      updatedAt: Date.now(),
                  }
                : {
                      id: crypto.randomUUID(),

                      sessionId,

                      title:
                          titleMessage?.content?.slice(
                              0,
                              40
                          ) ||
                          titleMessage?.attachment?.name ||
                          "New Chat",

                      messages,

                      updatedAt: Date.now(),

                      pinned: false,
                  };


            const updatedChats = [
                updatedChat,

                ...normalizedChats.filter(
                    (chat) =>
                        chat.sessionId !== sessionId
                ),
            ];


            localStorage.setItem(
                "axel_recent_chats",
                JSON.stringify(updatedChats)
            );


            return updatedChats;
        });
    };

    const handleGenerateImage = async () => {
        const prompt = message.trim();

        if (!prompt) return;
        const currentId = activeChatIdRef?.current || activeConversationRef.current || activeChatId;
        const sessionId = currentId || getSessionId() || crypto.randomUUID();
        if (isTyping || requestIdsByConversationRef.current.has(sessionId)) return;
        const requestId = crypto.randomUUID();
        requestIdsByConversationRef.current.set(sessionId, requestId);
        const submittedEditVersion = messageEditVersionRef.current;
        setChatLoading?.(sessionId, true);
        setMessage("");
        markActiveChat(sessionId);

        const userMessage = {
            id: crypto.randomUUID(),
            role: "user",
            createdAt: currentTimestamp(),
            content: prompt,
        };

        if (activeConversationRef.current === sessionId) {
            setMessages((prev) => [...prev, userMessage]);
        }
        updateRecentChat(sessionId, userMessage);

        try {
            const data = await generateImage({
                prompt,
                aspectRatio: imageAspectRatio,
                imageSize,
            });

            if (data.status !== "success") {
                throw new Error(
                    data.message ||
                    "Image generation failed."
                );
            }

            const aiMessage = {
                id: crypto.randomUUID(),
                role: "assistant",
                createdAt: currentTimestamp(),
                type: "image",
                content: prompt,
                imageUrl: data.image_url,
            };

            if (activeConversationRef.current === sessionId) {
                setMessages((prev) => [...prev, aiMessage]);
            }

            updateRecentChat(sessionId, userMessage, aiMessage);

        } catch (error) {
            console.error(
                "Image Generation Error:",
                error.response?.data ||
                error.message ||
                error
            );

            const errorMessage = {
                id: crypto.randomUUID(),
                role: "assistant",
                createdAt: currentTimestamp(),
                content: "Sorry, I couldn't generate the image. Please try again.",
            };
            if (activeConversationRef.current === sessionId) {
                setMessages((prev) => [...prev, errorMessage]);
            }
            updateRecentChat(sessionId, null, errorMessage);
            if (
                activeConversationRef.current === sessionId &&
                messageEditVersionRef.current === submittedEditVersion
            ) setMessage(prompt);

        } finally {
            if (requestIdsByConversationRef.current.get(sessionId) === requestId) {
                requestIdsByConversationRef.current.delete(sessionId);
                setChatLoading?.(sessionId, false);
            }
            if (activeConversationRef.current === sessionId) setImageMode(false);
        }
    };

  // =====================================================
  // SEND MESSAGE
  // =====================================================

  const handleSend = async (voiceText = null) => {

    const text = (voiceText ?? message).trim();
    const fileToSend = selectedFile;

    if (imageMode) {
      await handleGenerateImage();
      return;
    }

    if (!text && !fileToSend) {
      return;
    }

    const currentConversationId =
      activeChatIdRef?.current || activeConversationRef.current || activeChatId;
    let sessionId = currentConversationId || getSessionId() || crypto.randomUUID();
    const requestConversationId = sessionId;
    if (isTyping || requestIdsByConversationRef.current.has(requestConversationId)) {
      return;
    }

    const requestId = crypto.randomUUID();
    requestIdsByConversationRef.current.set(requestConversationId, requestId);
    const submittedEditVersion = messageEditVersionRef.current;
    setMessage("");

    setChatLoading?.(requestConversationId, true);

    let userMessageAdded = false;
    let userMessage = null;

    try {

      markActiveChat(sessionId);

      let attachment = null;
      let uploadData = null;

      if (fileToSend) {
        attachment = {
          name: fileToSend.name,
          type: fileToSend.type || "application/octet-stream",
          isImage: fileToSend.type?.startsWith("image/") || false,
          isPdf: fileToSend.name.toLowerCase().endsWith(".pdf"),
          url: previewUrl || undefined,
        };
      }

      userMessage = {
        id: crypto.randomUUID(),
        role: "user",
        createdAt: currentTimestamp(),
        content: text,
        attachment,
      };
      if (activeConversationRef.current === sessionId) {
        setMessages((prev) => [...prev, userMessage]);
      }
      userMessageAdded = true;
      updateRecentChat(sessionId, userMessage);

      // =================================================
      // UPLOAD FILE
      // =================================================

      if (fileToSend) {

        setConversationUploading(requestConversationId, true);

        const formData = new FormData();

        formData.append(
          "file",
          fileToSend,
          fileToSend.name
        );

        formData.append("message", text);

        formData.append(
          "provider",
          selectedProvider
        );

        formData.append(
          "model",
          selectedModel
        );


        const uploadResponse = await api.post(
          "/upload",
          formData,
          {
            headers: {
              "X-Session-Id": sessionId,
              "X-Request-ID": requestId,
            },
          }
        );

        uploadData = uploadResponse.data;

        if (uploadData.session_id) {
          sessionId = uploadData.session_id;
          if (activeConversationRef.current === requestConversationId) {
            markActiveChat(sessionId);
          }
        }

        if (uploadData.status !== "success") {
          throw new Error(
            uploadData.message ||
            uploadData.detail ||
            "File upload failed."
          );
        }

        const savedAttachment = uploadData.attachment || {};
        attachment = {
          ...savedAttachment,
          name: savedAttachment.name || fileToSend.name,
          type: savedAttachment.type || fileToSend.type || "application/octet-stream",
          isImage: savedAttachment.isImage ?? fileToSend.type?.startsWith("image/"),
          isPdf: savedAttachment.isPdf ?? fileToSend.name.toLowerCase().endsWith(".pdf"),
          url: savedAttachment.url
            ? new URL(savedAttachment.url, api.defaults.baseURL).toString()
            : undefined,
        };

        userMessage = { ...userMessage, attachment };
        if (activeConversationRef.current === sessionId) {
          setMessages((prev) => prev.map((item) =>
            item.id === userMessage.id ? userMessage : item
          ));
        }
        updateRecentChat(sessionId, userMessage);

        setConversationUploading(requestConversationId, false);
      }

      const data = fileToSend
        ? uploadData
        : await sendMessage(
            text,
            selectedProvider,
            selectedModel,
            voiceDraftRef.current,
            requestId,
          );
      voiceDraftRef.current = false;

      if (activeConversationRef.current === requestConversationId) {
        setSelectedFile(null);
        setFilePreview(null);
        setShowUploadMenu(false);
      }

      if (data?.session_id) {
        sessionId = data.session_id;
        if (activeConversationRef.current === requestConversationId) {
          localStorage.setItem("session_id", sessionId);
        }
      }
      if (data?.usage) setUsage(data.usage);

      const aiMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        createdAt: currentTimestamp(),
        content:
          data?.answer ||
          "Sorry, I couldn't generate a response.",
      };

      if (activeConversationRef.current === requestConversationId) {
        setMessages((prev) => [...prev, aiMessage]);
      }

      updateRecentChat(
        sessionId,
        userMessage,
        aiMessage
      );

      notify(
        "AXEL",
        "Your response is ready."
      );

      if (voiceModeRef.current && !voiceMuted && aiMessage.content && (typeof Audio === "function" || "speechSynthesis" in window)) {
        setVoiceStatus("speaking");
        speakResponse(aiMessage.content, speechPreferences, {
          onEnd: () => {
            if (voiceModeRef.current && !voiceMuted) {
              setVoiceStatus("listening");
              toggleSpeechRecognition();
            }
          },
          onError: (error) => {
            console.error("Speech synthesis failed:", error);
            if (voiceModeRef.current) deactivateVoiceMode();
          },
        });
      } else if (voiceModeRef.current) {
        if (!voiceMuted) {
          setVoiceStatus("listening");
          toggleSpeechRecognition();
        } else {
          deactivateVoiceMode();
        }
      }

    } catch (error) {

      const providerError = error.response?.data?.detail || error.response?.data || {};
      if (providerError?.code === "FREE_USAGE_EXHAUSTED") {
        setUsage({
          provider: providerError.required_provider || selectedProvider,
          using_personal_key: false,
          free_limit: providerError.free_limit,
          free_used: providerError.free_used,
          free_remaining: providerError.free_remaining,
          free_limit_reached: true,
        });
      }

      console.error(
        "Send / Upload Error:",
        error.response?.data ||
        error.message ||
        error
      );

      if (userMessageAdded) {
        const errorMessage = {
          id: crypto.randomUUID(),
          role: "assistant",
          createdAt: currentTimestamp(),
          content:
            providerError?.message ||
            error.response?.data?.detail ||
            error.response?.data?.message ||
            error.message ||
            "Sorry, something went wrong. Please try again.",
        };

        if (activeConversationRef.current === requestConversationId) {
          setMessages((prev) => [...prev, errorMessage]);
        }
        updateRecentChat(sessionId, null, errorMessage);
      } else {
        const errorMessage = {
            id: crypto.randomUUID(),
            role: "assistant",
            createdAt: currentTimestamp(),
            content:
              providerError?.message ||
              error.response?.data?.detail ||
              error.response?.data?.message ||
              error.message ||
              "Unable to process this file. Please try again.",
          };
        if (activeConversationRef.current === requestConversationId) {
          setMessages((prev) => [...prev, errorMessage]);
        }
        updateRecentChat(sessionId, null, errorMessage);
      }
      if (
        activeConversationRef.current === requestConversationId &&
        messageEditVersionRef.current === submittedEditVersion
      ) {
        setMessage(text);
      }
      if (voiceModeRef.current) deactivateVoiceMode();

    } finally {
      setConversationUploading(requestConversationId, false);
      if (requestIdsByConversationRef.current.get(requestConversationId) === requestId) {
        requestIdsByConversationRef.current.delete(requestConversationId);
        setChatLoading?.(requestConversationId, false);
      }
    }
  };

  const toggleVoiceMode = async () => {
    if (voiceModeRef.current) {
      deactivateVoiceMode();
      return;
    }
    voiceModeRef.current = true;
    setVoiceMode(true);
    setVoiceMuted(false);
    setVoiceStatus("listening");
    await toggleSpeechRecognition();
  };


  const handleKeyDown = (e) => {
      if (
          e.key === "Enter" &&
          !e.shiftKey &&
          enterToSend
      ) {
          e.preventDefault();

          if (
              (message.trim() || selectedFile) &&
              !uploading &&
              !isTyping &&
              !usage?.free_limit_reached
          ) {
              handleSend();
          }
      }
  };

  const canSend =
    Boolean(message.trim() || selectedFile) &&
    !uploading &&
    !isTyping &&
    !usage?.free_limit_reached;

  return (
    <>
      <div className="axel-input-shell w-full bg-[#FAF9F6] px-3 pb-3 pt-2 transition-colors duration-200 dark:bg-[#181716] sm:px-6 sm:pb-5">
        <div className="mx-auto w-full max-w-3xl">
          {/* =================================================
              INPUT CONTAINER
          ================================================= */}

          <div className="axel-input-container rounded-[22px] border border-[#DCD6CC] bg-[#F3F1EC] shadow-sm transition-all duration-200 focus-within:border-[#0F766E] focus-within:ring-2 focus-within:ring-[#0F766E]/15 dark:border-[#423D38] dark:bg-[#23211F] dark:focus-within:border-[#14B8A6] dark:focus-within:ring-[#14B8A6]/20">

            {/* =================================================
                IMAGE GENERATOR MODE
            ================================================= */}

            {imageMode && (

                <div className="px-4 pt-3">

                    <div
                        className="
                            flex
                            items-center
                            justify-between
                            rounded-xl
                            border
                            border-[#0F766E]/20
                            bg-[#E6F2F0]
                            px-3.5
                            py-2.5
                            dark:border-[#14B8A6]/30
                            dark:bg-[#182C29]
                        "
                    >

                        <div className="flex items-center gap-2.5">

                            <div
                                className="
                                    flex
                                    h-8
                                    w-8
                                    shrink-0
                                    items-center
                                    justify-center
                                    rounded-lg
                                    bg-[#0F766E]/10
                                    text-base
                                    dark:bg-[#14B8A6]/15
                                "
                            >
                                🎨
                            </div>


                            <div>

                                <p
                                    className="
                                        text-xs
                                        font-semibold
                                        text-[#0F766E]
                                        dark:text-[#14B8A6]
                                    "
                                >
                                    Image Generator Mode
                                </p>

                                <p
                                    className="
                                        text-[11px]
                                        text-[#78716C]
                                        dark:text-[#9E9790]
                                    "
                                >
                                    Describe the image you want to create
                                </p>

                            </div>

                        </div>


                        {/* CLOSE MODE */}

                        <button
                            type="button"
                            onClick={() => {
                                setImageMode(false);
                            }}
                            className="
                                rounded-lg
                                p-1.5
                                text-[#78716C]
                                transition-colors
                                hover:bg-[#EAE6DF]
                                hover:text-[#1C1917]
                                dark:text-[#9E9790]
                                dark:hover:bg-[#2B2825]
                                dark:hover:text-[#F5F3EF]
                            "
                            title="Exit image generator"
                        >
                            <X size={16} />
                        </button>

                    </div>

                </div>

            )}

            {/* =================================================
                ATTACHMENT PREVIEW
            ================================================= */}

            {voiceMode && (
              <div className="mx-4 mt-3 flex items-center gap-3 rounded-2xl border border-[#E5E0D8] bg-[#F3F1EC] px-3 py-2.5 text-[#1C1917] dark:border-[#36322E] dark:bg-[#242220] dark:text-[#F5F3EF]">
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E6F2F0] text-[#0F766E] dark:bg-[#182C29] dark:text-[#5BB6AA] ${voiceStatus === "listening" || voiceStatus === "speaking" ? "animate-pulse" : ""}`}><AudioLines size={18} /></div>
                <div className="min-w-0 flex-1"><p className="text-xs font-semibold">{voiceStatus === "thinking" ? "AXEL is thinking…" : voiceStatus === "speaking" ? "AXEL is speaking…" : voiceStatus === "error" ? "Voice mode needs attention" : isListening ? "Listening…" : "Voice mode paused"}</p><p className="truncate text-[11px] text-[#78716C] dark:text-[#9E9790]">{message || "Ask naturally; AXEL will respond aloud."}</p></div>
                <button type="button" aria-label={voiceMuted ? "Resume voice" : "Mute voice"} title={voiceMuted ? "Resume voice" : "Mute voice"} onClick={() => { setVoiceMuted((muted) => !muted); if (!voiceMuted) { stopVoiceRecording(); cancelSpeech(); } else if (voiceModeRef.current) toggleSpeechRecognition(); }} className="rounded-lg p-2 text-[#78716C] hover:bg-[#EAE6DF] dark:text-[#9E9790] dark:hover:bg-[#2B2825]">{voiceMuted ? <Mic size={17} /> : <VolumeX size={17} />}</button>
                <button type="button" aria-label="Stop speaking" title="Stop speaking" onClick={cancelSpeech} className="rounded-lg p-2 text-[#78716C] hover:bg-[#EAE6DF] dark:text-[#9E9790] dark:hover:bg-[#2B2825]"><Square size={15} /></button>
                <button type="button" aria-label="Exit voice mode" title="Exit voice mode" onClick={toggleVoiceMode} className="rounded-lg p-2 text-[#78716C] hover:bg-[#EAE6DF] dark:text-[#9E9790] dark:hover:bg-[#2B2825]"><CloseIcon size={17} /></button>
              </div>
            )}

            {selectedFile && (
              <div className="px-4 pt-3">
                <div className="axel-attachment-preview flex items-center gap-3 rounded-xl border border-[#E5E0D8] bg-[#EAE6DF] p-2.5 dark:border-[#36322E] dark:bg-[#2B2825]">
                  {selectedFile.type.startsWith("image/") && previewUrl ? (
                    <img
                      src={previewUrl}
                      alt={selectedFile.name}
                      className="h-10 w-10 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="axel-file-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FAF9F6] text-[#0F766E] dark:bg-[#181716] dark:text-[#14B8A6]">
                      <FileText
                        size={18}
                      />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-[#1C1917] dark:text-[#F5F3EF]">
                      {selectedFile.name}
                    </p>

                    <p className="text-[11px] text-[#78716C] dark:text-[#9E9790]">
                      {uploading
                        ? "Uploading & processing..."
                        : (selectedFile.type || selectedFile.name.split(".").pop()?.toUpperCase() || "File")}
                    </p>
                  </div>

                  {uploading && (
                    <div className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-[#78716C] border-t-[#0F766E] dark:border-[#9E9790] dark:border-t-[#14B8A6]" />
                  )}

                  {!uploading && (
                    <button
                      type="button"
                      onClick={removeFile}
                      className="axel-remove-button rounded-lg p-1 text-[#78716C] hover:bg-[#FAF9F6] hover:text-[#1C1917] dark:text-[#9E9790] dark:hover:bg-[#181716] dark:hover:text-[#F5F3EF]"
                      title="Remove attachment"
                      aria-label="Remove attachment"
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>
              </div>
            )}

            {usage && (
              <div className={`mx-4 mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${usage.free_limit_reached ? "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/30 dark:text-amber-200" : "border-[#E5E0D8] bg-[#FAF9F6] text-[#78716C] dark:border-[#36322E] dark:bg-[#181716] dark:text-[#9E9790]"}`}>
                <span className="font-medium">
                  {usage.using_personal_key
                    ? `Using your ${usage.provider === "groq" ? "Groq" : "Gemini"} API key`
                    : usage.free_limit_reached
                      ? "Free limit reached"
                      : `Free messages: ${usage.free_used} / ${usage.free_limit}`}
                </span>
                {usage.free_limit_reached && (
                  <span className="flex items-center gap-1.5">
                    <button type="button" onClick={onManageApiKeys} className="rounded-lg bg-[#0F766E] px-2.5 py-1.5 font-semibold text-white transition hover:bg-[#0D645D]">Add API Key</button>
                    <button type="button" onClick={onManageApiKeys} className="rounded-lg px-2 py-1.5 font-semibold text-[#0F766E] hover:bg-[#E6F2F0] dark:text-[#5EEAD4] dark:hover:bg-[#182C29]">Manage API Keys</button>
                  </span>
                )}
              </div>
            )}

            {/* =================================================
                TEXTAREA
            ================================================= */}

            <textarea
              rows={1}
              value={message}
              onChange={(e) => {
                messageEditVersionRef.current += 1;
                setMessage(e.target.value);
              }}
              onKeyDown={handleKeyDown}
              placeholder="Message AXEL..."
              className="min-h-[46px] max-h-32 w-full resize-none bg-transparent px-4.5 py-3 text-[15px] leading-relaxed text-[#1C1917] outline-none placeholder:text-[#A8A29E] dark:text-[#F5F3EF] dark:placeholder:text-[#78716C]"
            />

            {/* =================================================
                CONTROLS
            ================================================= */}

            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 pb-2.5">
              {/* LEFT CONTROLS */}

              <div className="flex items-center gap-1.5">
                {/* PLUS */}

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowUploadMenu((prev) => !prev)}
                    disabled={uploading || isTyping}
                    aria-label="Attach file or action"
                    className="axel-control-button rounded-xl p-2 text-[#78716C] transition hover:bg-[#EAE6DF] hover:text-[#1C1917] disabled:cursor-not-allowed disabled:opacity-40 dark:text-[#9E9790] dark:hover:bg-[#2B2825] dark:hover:text-[#F5F3EF]"
                  >
                    <Plus size={19} />
                  </button>

                  {/* UPLOAD MENU */}
                  {showUploadMenu && (
                    <div className="axel-upload-menu absolute bottom-12 left-0 z-50 w-52 rounded-2xl border border-[#E5E0D8] bg-white p-1.5 shadow-xl dark:border-[#36322E] dark:bg-[#242220]">

                      <button
                        type="button"
                        onClick={() => openFilePicker("files")}
                        className="axel-upload-item flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#1C1917] transition hover:bg-[#F3F1EC] dark:text-[#F5F3EF] dark:hover:bg-[#2B2825]"
                      >
                        <FileText size={16} className="text-[#0F766E] dark:text-[#14B8A6]" />
                        <div>
                          <p className="font-semibold">Files</p>
                          <p className="text-[10px] text-[#78716C] dark:text-[#9E9790]">PDF, DOCX, CSV...</p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => openFilePicker("images")}
                        className="axel-upload-item flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#1C1917] transition hover:bg-[#F3F1EC] dark:text-[#F5F3EF] dark:hover:bg-[#2B2825]"
                      >
                        <ImageIcon size={16} className="text-[#0F766E] dark:text-[#14B8A6]" />
                        <div>
                          <p className="font-semibold">Images</p>
                          <p className="text-[10px] text-[#78716C] dark:text-[#9E9790]">PNG, JPG, WEBP...</p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setImageMode(true);
                          setShowUploadMenu(false);
                        }}
                        className="axel-upload-item flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#1C1917] transition hover:bg-[#F3F1EC] dark:text-[#F5F3EF] dark:hover:bg-[#2B2825]"
                      >
                        <span className="flex h-4 w-4 items-center justify-center text-sm">🎨</span>
                        <div>
                          <p className="font-semibold">Generate Image</p>
                          <p className="text-[10px] text-[#78716C] dark:text-[#9E9790]">Create image with AI</p>
                        </div>
                      </button>

                    </div>
                  )}
                </div>

                {/* FILE INPUT */}
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    handleFileUpload(file);
                  }}
                />

                {/* MIC */}
                <button type="button" onClick={toggleVoiceMode} aria-label={voiceMode ? "Exit Voice Mode" : "Start Voice Mode"} title={voiceMode ? "Exit Voice Mode" : "Start Voice Mode"} className={`axel-control-button rounded-xl p-2 text-[#78716C] transition hover:bg-[#EAE6DF] hover:text-[#1C1917] dark:text-[#9E9790] dark:hover:bg-[#2B2825] ${voiceMode ? "bg-[#E6F2F0] text-[#0F766E] dark:bg-[#182C29] dark:text-[#5BB6AA]" : ""}`}><AudioLines size={19} /></button>
                <button
                  type="button"
                  onClick={toggleSpeechRecognition}
                  aria-label={isListening ? "Stop voice input" : "Start voice input"}
                  title={isListening ? "Stop voice input" : "Start voice input"}
                  className={`axel-control-button rounded-xl p-2 text-[#78716C] transition hover:bg-[#EAE6DF] hover:text-[#1C1917] dark:text-[#9E9790] dark:hover:bg-[#2B2825] dark:hover:text-[#F5F3EF] ${isListening ? "animate-pulse bg-[#0F766E] text-white ring-2 ring-[#0F766E]/30 dark:bg-[#14B8A6] dark:text-[#181716]" : ""}`}
                >
                  <Mic size={19} />
                </button>
              </div>

              {/* MODEL SELECTOR & SEND BUTTON */}

              <div className="flex items-center gap-2">
                {/* PROVIDER */}

                <div className="relative">
                  <div className="axel-model-provider flex items-center gap-1 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] px-2 py-1 text-xs text-[#1C1917] dark:border-[#36322E] dark:bg-[#181716] dark:text-[#F5F3EF]">
                    <Sparkles size={13} className="text-[#0F766E] dark:text-[#14B8A6]" />

                    <select
                      value={selectedProvider}
                      onChange={(e) => handleProviderChange(e.target.value)}
                      disabled={isTyping || uploading}
                      className="axel-model-select cursor-pointer appearance-none bg-transparent pr-4 text-xs font-medium text-[#1C1917] outline-none disabled:cursor-not-allowed disabled:opacity-50 dark:text-[#F5F3EF]"
                    >
                      <option value="gemini" className="bg-[#FAF9F6] text-[#1C1917] dark:bg-[#242220] dark:text-[#F5F3EF]">
                        Gemini
                      </option>

                      <option value="groq" className="bg-[#FAF9F6] text-[#1C1917] dark:bg-[#242220] dark:text-[#F5F3EF]">
                        Groq
                      </option>
                    </select>

                    <ChevronDown
                      size={13}
                      className="pointer-events-none -ml-3 text-[#78716C] dark:text-[#9E9790]"
                    />
                  </div>
                </div>

                {/* MODEL */}

                <div className="relative">
                  <select
                    value={selectedModel}
                    onChange={(e) => setSelectedModel(e.target.value)}
                    disabled={isTyping || uploading}
                    className="axel-model-select axel-model-name w-[130px] max-w-[44vw] cursor-pointer appearance-none rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] px-2.5 py-1 text-xs font-medium text-[#1C1917] outline-none transition hover:border-[#0F766E] focus:border-[#0F766E] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#36322E] dark:bg-[#181716] dark:text-[#F5F3EF] dark:hover:border-[#14B8A6] dark:focus:border-[#14B8A6] sm:w-auto sm:max-w-none"
                  >
                    {models[selectedProvider]?.map((item) => (
                      <option
                        key={item.value}
                        value={item.value}
                        className="bg-[#FAF9F6] text-[#1C1917] dark:bg-[#242220] dark:text-[#F5F3EF]"
                      >
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* SEND BUTTON */}

                <button
                  type="button"
                  onClick={() => handleSend()}
                  disabled={!canSend}
                  data-can-send={canSend}
                  aria-label="Send message"
                  className={`axel-send-button flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-all duration-150 ${
                    canSend
                      ? "bg-[#0F766E] text-white hover:bg-[#0D645D] dark:bg-[#14B8A6] dark:text-[#181716] dark:hover:bg-[#2DD4BF]"
                      : "cursor-not-allowed bg-[#D6D1C7] text-[#78716C] dark:bg-[#383430] dark:text-[#807A74]"
                  }`}
                >
                  <ArrowUp size={16} />
                </button>
              </div>
            </div>
          </div>

          {/* DISCLAIMER */}

          <p className="axel-send-disclaimer mt-2 text-center text-[11px] text-[#A8A29E] dark:text-[#807A74]">
            AXEL can make mistakes. Verify important information.
          </p>
        </div>
      </div>
    </>
  );
};

export default ChatInput;
