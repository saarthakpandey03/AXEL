import {
    FileText,
    Copy,
    Pencil,
    Check,
    Volume2,
    Download,
    ExternalLink,
    AlertCircle,
    Sparkles,
    Image as ImageIcon,
    ArrowLeft,
    Share2,
} from "lucide-react";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { formatMessageTime } from "../../utils/messageTime";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useSettings } from "../../context/SettingsContext";
import { cancelSpeech, pauseSpeech, resumeSpeech, speakResponse } from "../../utils/speechSynthesis";
import useAuthenticatedImage from "../../hooks/useAuthenticatedImage";

function ImageQuota({ quota }) {
    const [time, setTime] = useState(Date.now);
    const deadline = quota.next_available
        ? quota.receivedAt + (quota.next_available - quota.server_time) * 1000 : 0;
    const remaining = Math.max(0, Math.ceil((deadline - time) / 1000));
    useEffect(() => {
        if (!remaining) return;
        const timer = setTimeout(() => setTime(Date.now()), 1000);
        return () => clearTimeout(timer);
    }, [remaining]);
    return <p className="mt-2 text-xs text-[#78716C] dark:text-[#9E9790]">
        {remaining ? `Try again in ${Math.floor(remaining / 60)}m ${remaining % 60}s.`
            : deadline ? "You can try again now." : `${quota.used}/${quota.limit} images used this hour at the time of this request.`}
    </p>;
}

const MarkdownCode = ({ inline, className, children }) => {
    const language = /language-([\w-]+)/.exec(className || "")?.[1];
    const [copiedCode, setCopiedCode] = useState(false);
    const code = String(children).replace(/\n$/, "");
    if (inline) return <code className="axel-inline-code">{children}</code>;
    return <div className="axel-code-block">
        <div className="axel-code-header"><span>{language || "Code"}</span><button type="button" onClick={async () => { await navigator.clipboard.writeText(code); setCopiedCode(true); window.setTimeout(() => setCopiedCode(false), 1400); }}>{copiedCode ? "Copied" : "Copy"}</button></div>
        <pre><code className={className}>{code}</code></pre>
    </div>;
};

function imageExtension(blob) {
    const subtype = blob?.type?.split("/")[1]?.toLowerCase();
    if (subtype === "jpeg") return "jpg";
    return subtype && /^[a-z0-9.+-]+$/.test(subtype) ? subtype : "png";
}

function withImageExtension(filename, blob) {
    const baseName = String(filename || "axel-image").replace(/\.[^.]+$/, "") || "axel-image";
    return `${baseName}.${imageExtension(blob)}`;
}

function downloadImageBlob(blob, filename) {
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = withImageExtension(filename, blob);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

const MessageBubble = ({
    message,
    isTyping,
    onEdit,
    onRetry,
    onEditImage,
    onSwitchToNvidia,
}) => {

    const isUser = message.role === "user";
    const displayedContent = message.type === "image" && message.imageUrl
        ? "Image generated."
        : message.content;

    const [copied, setCopied] = useState(false);
    const [editing, setEditing] = useState(false);
    const [speaking, setSpeaking] = useState(false);
    const [paused, setPaused] = useState(false);
    const generatedImage = useAuthenticatedImage(message.imageUrl || null);
    const { speechPreferences } = useSettings();
    const [previewImage, setPreviewImage] = useState(null);
    const [previewClosing, setPreviewClosing] = useState(false);
    const [previewFeedback, setPreviewFeedback] = useState("");
    const previewDialogRef = useRef(null);
    const previewCloseTimerRef = useRef(null);
    const closePreviewRef = useRef(null);
    const imageSrc = generatedImage.src;
    const imageLoadFailed = Boolean(message.imageUrl && generatedImage.error);
    const attachment = message.attachment;
    const attachmentImage = useAuthenticatedImage(
        attachment?.url && (attachment?.isImage || attachment?.type?.startsWith("image/"))
            ? attachment.url
            : null,
    );
    const attachmentImageSrc = attachmentImage.src;
    useEffect(() => {
        const stop = () => { setSpeaking(false); setPaused(false); };
        window.addEventListener("axel-speech-stopped", stop);
        return () => window.removeEventListener("axel-speech-stopped", stop);
    }, []);
    const toggleSpeak = () => {
        if (speaking && !paused) { pauseSpeech(); setPaused(true); return; }
        if (speaking && paused) { resumeSpeech(); setPaused(false); return; }
        window.dispatchEvent(new Event("axel-speech-stopped"));
        cancelSpeech();
        setSpeaking(true);
        speakResponse(displayedContent, speechPreferences, {
            onEnd: () => { setSpeaking(false); setPaused(false); },
            onError: () => { setSpeaking(false); setPaused(false); },
        });
    };

    const [editText, setEditText] = useState(
        message.content || ""
    );

    const openImagePreview = (src, blob, filename, label) => {
        if (!src || !blob) return;
        window.clearTimeout(previewCloseTimerRef.current);
        previewCloseTimerRef.current = null;
        setPreviewClosing(false);
        setPreviewFeedback("");
        setPreviewImage({ src, blob, filename, label });
    };

    const closeImagePreview = useCallback(() => {
        if (!previewImage || previewClosing) return;
        if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
            setPreviewImage(null);
            return;
        }
        setPreviewClosing(true);
        previewCloseTimerRef.current = window.setTimeout(() => {
            setPreviewImage(null);
            setPreviewClosing(false);
            previewCloseTimerRef.current = null;
        }, 160);
    }, [previewClosing, previewImage]);
    useEffect(() => {
        closePreviewRef.current = closeImagePreview;
    }, [closeImagePreview]);

    useEffect(() => () => window.clearTimeout(previewCloseTimerRef.current), []);
    useEffect(() => {
        if (!previewImage) return undefined;
        const previousFocus = document.activeElement;
        const previousOverflow = document.body.style.overflow;
        const onKeyDown = (event) => {
            if (event.key === "Escape") {
                event.preventDefault();
                closePreviewRef.current?.();
                return;
            }
            if (event.key !== "Tab") return;
            const focusable = [...(previewDialogRef.current?.querySelectorAll("button:not(:disabled)") || [])];
            if (!focusable.length) return;
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (event.shiftKey && (document.activeElement === first || document.activeElement === previewDialogRef.current)) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        };
        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", onKeyDown);
        requestAnimationFrame(() => previewDialogRef.current?.querySelector("button:not(:disabled)")?.focus());
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener("keydown", onKeyDown);
            previousFocus?.focus?.();
        };
    }, [previewImage]);

    const copyPreviewImage = async () => {
        const { blob } = previewImage;
        try {
            if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
                throw new Error("Image clipboard writing is unsupported.");
            }
            await navigator.clipboard.write([new ClipboardItem({ [blob.type || "image/png"]: blob })]);
            setPreviewFeedback("Image copied to clipboard.");
        } catch {
            setPreviewFeedback("This browser cannot copy images to the clipboard. Use Download to save it.");
        }
    };

    const sharePreviewImage = async () => {
        const { blob, filename } = previewImage;
        const file = new File([blob], withImageExtension(filename, blob), { type: blob.type || "image/png" });
        try {
            if (!navigator.share || !navigator.canShare?.({ files: [file] })) {
                throw new Error("Image sharing is unsupported.");
            }
            await navigator.share({ files: [file], title: "AXEL image" });
            setPreviewFeedback("Image shared.");
        } catch (error) {
            if (error?.name === "AbortError") return;
            if (error?.message === "Image sharing is unsupported.") {
                downloadImageBlob(blob, filename);
                setPreviewFeedback("Sharing is unavailable here, so the image was downloaded instead.");
                return;
            }
            setPreviewFeedback("The image could not be shared. Try Download instead.");
        }
    };

    const downloadPreviewImage = () => {
        try {
            downloadImageBlob(previewImage.blob, previewImage.filename);
            setPreviewFeedback("Image download started.");
        } catch {
            setPreviewFeedback("The image could not be downloaded. Please try again.");
        }
    };


    // =================================================
    // COPY
    // =================================================

    const handleCopy = async () => {

        if (!displayedContent) return;

        try {

            await navigator.clipboard.writeText(displayedContent);

            setCopied(true);

            setTimeout(() => {
                setCopied(false);
            }, 1500);

        } catch (error) {

            console.warn("Copy action failed", error?.name || "unknown");

        }
    };


    // =================================================
    // EDIT / UPDATE
    // =================================================

    const handleUpdate = async () => {

        const text = editText.trim();
        if (!text || isTyping) return;
        setEditing(false);
        onEdit(message, text);
    };


    // =================================================
    // FILE TYPE
    // =================================================

    const isImage =
        attachment?.isImage ||
        attachment?.type?.startsWith(
            "image/"
        );


    const isPdf =
        attachment?.isPdf ||
        attachment?.type ===
            "application/pdf" ||
        attachment?.name
            ?.toLowerCase()
            .endsWith(".pdf");


    const hasUrl =
        Boolean(attachment?.url);


    // =================================================
    // DOWNLOAD
    // =================================================

    const handleDownload = () => {
        if (!attachmentImage.blob) return;
        downloadImageBlob(attachmentImage.blob, attachment.name || `axel-attachment-${message.id}`);
    };


    // =================================================
    // OPEN
    // =================================================

    const handleOpen = () => {
        openImagePreview(
            attachmentImage.src,
            attachmentImage.blob,
            attachment.name || `axel-attachment-${message.id}`,
            attachment.name || "Uploaded image",
        );
    };


    // =================================================
    // RENDER
    // =================================================

    return (
        <>
        <div
            className={`group mb-6 flex ${
                isUser
                    ? "justify-end"
                    : "justify-start"
            }`}
        >

            {/* =================================================
                AI AVATAR
            ================================================= */}

            {!isUser && (

                <div
                    className="axel-ai-avatar
                        mr-3
                        flex
                        h-8
                        w-8
                        shrink-0
                        items-center
                        justify-center
                        rounded-full
                        bg-[#0F766E]
                        font-bold
                        text-xs
                        text-white
                        dark:bg-[#14B8A6]
                        dark:text-[#181716]
                    "
                >
                    A
                </div>

            )}


            <div
                className="
                    flex
                    min-w-0
                    max-w-[90%]
                    sm:max-w-[78%]
                    flex-col
                "
            >

                {/* =================================================
                    MESSAGE BOX
                ================================================= */}

                <div
                    className={`leading-relaxed transition-colors duration-200 ${
                        isUser
                            ? "axel-user-message rounded-[20px] rounded-tr-xs border border-[#DFD9CE] bg-[#EAE6DF] px-5 py-3.5 text-sm sm:text-base text-[#1C1917] shadow-xs dark:border-[#423D37] dark:bg-[#2E2B27] dark:text-[#F5F3EF]"
                            : "axel-ai-message px-0 py-1 text-sm sm:text-base text-[#1C1917] dark:text-[#F5F3EF]"
                    }`}
                >

                    {/* =================================================
                        ATTACHMENT
                    ================================================= */}

                    {attachment && (

                        <div className="mb-3">

                            {/* =================================================
                                IMAGE
                            ================================================= */}

                            {isImage ? (

                                hasUrl ? (

                                    <div className="space-y-2">

                                        <div
                                            className="
                                                overflow-hidden
                                                rounded-2xl
                                                border
                                                border-[#E5E0D8] bg-[#F3F1EC]
                                                dark:border-[#36322E] dark:bg-[#242220]
                                            "
                                        >

                                            {attachmentImageSrc && <button
                                                type="button"
                                                onClick={() => openImagePreview(
                                                    attachmentImageSrc,
                                                    attachmentImage.blob,
                                                    attachment.name || `axel-attachment-${message.id}`,
                                                    attachment.name || "Uploaded image",
                                                )}
                                                aria-label={`Open ${attachment.name || "uploaded image"} in full-screen preview`}
                                                title="Open image preview"
                                                className="block max-w-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
                                            >
                                                <img
                                                    src={attachmentImageSrc}
                                                    alt={attachment.name || "Uploaded image"}
                                                    className="block max-h-[380px] max-w-full rounded-2xl object-contain"
                                                />
                                            </button>}

                                        </div>


                                        {/* IMAGE ACTIONS */}

                                        <div
                                            className="
                                                flex
                                                items-center
                                                gap-2
                                            "
                                        >

                                            <button
                                                type="button"
                                                onClick={
                                                    handleOpen
                                                }
                                                className="
                                                    flex
                                                    items-center
                                                    gap-1.5
                                                    rounded-lg
                                                    border
                                                    border-[#E5E0D8]
                                                    bg-[#F3F1EC]
                                                    px-2.5
                                                    py-1
                                                    text-xs
                                                    font-medium
                                                    text-[#44403C]
                                                    transition
                                                    hover:bg-[#EAE6DF]
                                                    hover:text-[#1C1917]
                                                    dark:border-[#36322E]
                                                    dark:bg-[#242220]
                                                    dark:text-[#D4CECA]
                                                    dark:hover:bg-[#2B2825]
                                                    dark:hover:text-[#F5F3EF]
                                                "
                                            >

                                                <ExternalLink
                                                    size={12}
                                                />

                                                    Preview

                                            </button>


                                            <button
                                                type="button"
                                                onClick={
                                                    handleDownload
                                                }
                                                className="
                                                    flex
                                                    items-center
                                                    gap-1.5
                                                    rounded-lg
                                                    border
                                                    border-[#E5E0D8]
                                                    bg-[#F3F1EC]
                                                    px-2.5
                                                    py-1
                                                    text-xs
                                                    font-medium
                                                    text-[#44403C]
                                                    transition
                                                    hover:bg-[#EAE6DF]
                                                    hover:text-[#1C1917]
                                                    dark:border-[#36322E]
                                                    dark:bg-[#242220]
                                                    dark:text-[#D4CECA]
                                                    dark:hover:bg-[#2B2825]
                                                    dark:hover:text-[#F5F3EF]
                                                "
                                            >

                                                <Download
                                                    size={12}
                                                />

                                                Download

                                            </button>

                                        </div>

                                    </div>

                                ) : (

                                    <FileCard
                                        attachment={
                                            attachment
                                        }
                                    />

                                )

                            ) : isPdf ? (

                                /* =================================================
                                    PDF
                                ================================================= */

                                hasUrl ? (

                                    <div className="space-y-2">

                                        <div
                                            className="
                                                overflow-hidden
                                                rounded-2xl
                                                border
                                                border-[#E5E0D8] bg-[#F3F1EC]
                                                dark:border-[#36322E] dark:bg-[#242220]
                                            "
                                        >

                                            <iframe
                                                src={
                                                    attachment.url
                                                }
                                                title={
                                                    attachment.name ||
                                                    "PDF preview"
                                                }
                                                className="
                                                    h-[380px]
                                                    w-[min(620px,76vw)]
                                                    max-w-full
                                                    border-0
                                                    bg-[#FAF9F6] text-[#1C1917]
                                                    dark:bg-[#181716] dark:text-[#F5F3EF]
                                                "
                                            />

                                        </div>


                                        {/* PDF ACTIONS */}

                                        <div
                                            className="
                                                flex
                                                items-center
                                                gap-2
                                            "
                                        >

                                            <button
                                                type="button"
                                                onClick={
                                                    handleOpen
                                                }
                                                className="
                                                    flex
                                                    items-center
                                                    gap-1.5
                                                    rounded-lg
                                                    border
                                                    border-[#E5E0D8]
                                                    bg-[#F3F1EC]
                                                    px-2.5
                                                    py-1
                                                    text-xs
                                                    font-medium
                                                    text-[#44403C]
                                                    transition
                                                    hover:bg-[#EAE6DF]
                                                    hover:text-[#1C1917]
                                                    dark:border-[#36322E]
                                                    dark:bg-[#242220]
                                                    dark:text-[#D4CECA]
                                                    dark:hover:bg-[#2B2825]
                                                    dark:hover:text-[#F5F3EF]
                                                "
                                            >

                                                <ExternalLink
                                                    size={12}
                                                />

                                                Open PDF

                                            </button>


                                            <button
                                                type="button"
                                                onClick={
                                                    handleDownload
                                                }
                                                className="
                                                    flex
                                                    items-center
                                                    gap-1.5
                                                    rounded-lg
                                                    border
                                                    border-[#E5E0D8]
                                                    bg-[#F3F1EC]
                                                    px-2.5
                                                    py-1
                                                    text-xs
                                                    font-medium
                                                    text-[#44403C]
                                                    transition
                                                    hover:bg-[#EAE6DF]
                                                    hover:text-[#1C1917]
                                                    dark:border-[#36322E]
                                                    dark:bg-[#242220]
                                                    dark:text-[#D4CECA]
                                                    dark:hover:bg-[#2B2825]
                                                    dark:hover:text-[#F5F3EF]
                                                "
                                            >

                                                <Download
                                                    size={12}
                                                />

                                                Download

                                            </button>

                                        </div>

                                    </div>

                                ) : (

                                    <FileCard
                                        attachment={
                                            attachment
                                        }
                                    />

                                )

                            ) : (

                                /* =================================================
                                    OTHER FILES
                                ================================================= */

                                <FileCard
                                    attachment={
                                        attachment
                                    }
                                    onOpen={
                                        hasUrl
                                            ? handleOpen
                                            : null
                                    }
                                    onDownload={
                                        hasUrl
                                            ? handleDownload
                                            : null
                                    }
                                />

                            )}

                        </div>

                    )}


                    {/* =================================================
                        EDIT MODE
                    ================================================= */}

                    {editing ? (

                        <div
                            className="
                                space-y-2.5
                            "
                        >


                            <textarea
                                value={
                                    editText
                                }
                                onChange={(
                                    e
                                ) =>
                                    setEditText(
                                        e.target
                                            .value
                                    )
                                }
                                autoFocus
                                rows={3}
                                className="
                                    w-full
                                    resize-none
                                    rounded-xl
                                    border
                                    border-[#E5E0D8] bg-[#FAF9F6] text-[#1C1917]
                                    dark:border-[#36322E] dark:bg-[#181716] dark:text-[#F5F3EF]
                                    px-3.5
                                    py-2
                                    text-sm
                                    outline-none
                                    focus:border-[#0F766E]
                                    dark:focus:border-[#14B8A6]
                                "
                            />


                            {/* EDIT ACTIONS */}

                            <div
                                className="
                                    flex
                                    justify-end
                                    gap-2
                                "
                            >

                                <button
                                    type="button"
                                    onClick={() =>
                                        setEditing(
                                            false
                                        )
                                    }
                                    className="
                                        rounded-lg
                                        px-3
                                        py-1.5
                                        text-xs
                                        font-medium
                                        text-[#78716C]
                                        transition
                                        hover:bg-[#EAE6DF]
                                        dark:text-[#9E9790]
                                        dark:hover:bg-[#2B2825]
                                    "
                                >
                                    Cancel
                                </button>


                                <button
                                    type="button"
                                    onClick={
                                        handleUpdate
                                    }
                                    className="
                                        rounded-lg
                                        bg-[#0F766E]
                                        px-3.5
                                        py-1.5
                                        text-xs
                                        font-semibold
                                        text-white
                                        transition
                                        hover:bg-[#0D645D]
                                        dark:bg-[#14B8A6]
                                        dark:text-[#181716]
                                        dark:hover:bg-[#2DD4BF]
                                    "
                                >
                                    Update
                                </button>

                            </div>

                        </div>

                    ) : (

                        /* =================================================
                           NORMAL TEXT
                        ================================================= */

                        message.type === "image" ? (
                            <div className="space-y-2">
                                {message.imageQuota && <ImageQuota quota={message.imageQuota} />}
                                {message.generating || (message.imageUrl && generatedImage.loading) ? (
                                    <div
                                        role="status"
                                        aria-label="Creating your image"
                                        className="axel-image-loading-surface relative isolate flex w-full max-w-[28rem] items-center justify-center overflow-hidden rounded-2xl border border-[#E5E0D8] bg-[#F3F1EC] text-[#78716C] dark:border-[#36322E] dark:bg-[#242220] dark:text-[#9E9790]"
                                        style={{ aspectRatio: message.aspectRatio?.replace(":", " / ") || "1 / 1" }}
                                    >
                                        <div className="axel-image-loading-content relative z-10 flex flex-col items-center gap-5 px-6 text-center">
                                            <div className="axel-image-orb relative flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-[1.6rem] border border-[#0F766E]/15 bg-white/70 text-[#0F766E] shadow-[0_10px_32px_-16px_rgba(15,118,110,.6)] dark:border-[#14B8A6]/20 dark:bg-[#181716]/70 dark:text-[#5EEAD4]">
                                                <span className="axel-image-orb-ring absolute inset-1 rounded-[1.25rem] border border-[#0F766E]/20 dark:border-[#14B8A6]/25" />
                                                <ImageIcon size={26} strokeWidth={1.6} />
                                                <Sparkles size={13} className="axel-image-orb-sparkle absolute -right-1 -top-1 rounded-full bg-[#FAF9F6] p-0.5 text-[#0F766E] dark:bg-[#242220] dark:text-[#5EEAD4]" />
                                            </div>
                                            <div>
                                                <p className="font-medium text-[#292521] dark:text-[#E8E4DE]">{{ preparing: "Preparing image...", creating: "Creating your image...", finalizing: "Finalizing image..." }[message.stage] || "Creating your image..."}</p>
                                                <p className="mt-1.5 text-xs">AXEL is shaping the image. This can take a little while.</p>
                                            </div>
                                            <div className="h-1 w-40 overflow-hidden rounded-full bg-[#E5E0D8]/80 dark:bg-[#36322E]">
                                                <div className="axel-image-progress-indicator h-full w-1/3 rounded-full bg-[#0F766E] dark:bg-[#14B8A6]" />
                                            </div>
                                        </div>
                                    </div>
                                ) : message.failed ? (
                                    <div
                                        role="alert"
                                        className="flex w-full max-w-[28rem] items-center justify-center overflow-hidden rounded-2xl border border-[#E5E0D8] bg-[#F3F1EC] p-6 text-center dark:border-[#36322E] dark:bg-[#242220]"
                                        style={{ aspectRatio: message.aspectRatio?.replace(":", " / ") || "1 / 1" }}
                                    >
                                        <div className="flex max-w-sm flex-col items-center gap-3">
                                            <AlertCircle size={24} className="text-[#B45345] dark:text-[#F28B82]" />
                                            <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F3EF]">Generation failed</p>
                                            <p className="text-sm text-[#44403C] dark:text-[#D4CECA]">{message.content}</p>
                                            {message.alternativeReason && <p className="text-xs text-[#78716C] dark:text-[#9E9790]">{message.alternativeReason}</p>}
                                            {message.canSwitchToNvidia ? (
                                                <button type="button" onClick={() => onSwitchToNvidia?.(message)} className="rounded-lg bg-[#0F766E] px-3.5 py-2 text-sm font-medium text-white transition hover:bg-[#0D645D] dark:bg-[#14B8A6] dark:text-[#181716] dark:hover:bg-[#2DD4BF]">Switch to NVIDIA</button>
                                            ) : !message.providerUnsupported && (
                                                <button type="button" onClick={() => onRetry?.(message)} className="rounded-lg bg-[#0F766E] px-3.5 py-2 text-sm font-medium text-white transition hover:bg-[#0D645D] dark:bg-[#14B8A6] dark:text-[#181716] dark:hover:bg-[#2DD4BF]">Retry</button>
                                            )}
                                        </div>
                                    </div>
                                ) : imageLoadFailed ? (
                                    <div
                                        role="alert"
                                        className="flex w-full max-w-[28rem] items-center justify-center overflow-hidden rounded-2xl border border-[#E5E0D8] bg-[#F3F1EC] p-6 text-center dark:border-[#36322E] dark:bg-[#242220]"
                                        style={{ aspectRatio: message.aspectRatio?.replace(":", " / ") || "1 / 1" }}
                                    >
                                        <div className="flex max-w-sm flex-col items-center gap-3">
                                            <AlertCircle size={24} className="text-[#B45345] dark:text-[#F28B82]" />
                                            <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F3EF]">Image unavailable</p>
                                            <p className="text-sm text-[#44403C] dark:text-[#D4CECA]">
                                                {generatedImage.error?.response?.status === 401
                                                    ? "Your session has expired. Sign in again, then retry loading this image."
                                                    : "The saved image could not be loaded. Check your connection and try again."}
                                            </p>
                                            <button type="button" onClick={generatedImage.retry} className="rounded-lg bg-[#0F766E] px-3.5 py-2 text-sm font-medium text-white transition hover:bg-[#0D645D] dark:bg-[#14B8A6] dark:text-[#181716] dark:hover:bg-[#2DD4BF]">Try loading again</button>
                                        </div>
                                    </div>
                                ) : imageSrc ? (
                                    <div className="w-full max-w-[28rem]">
                                        <button
                                            type="button"
                                            onClick={() => openImagePreview(imageSrc, generatedImage.blob, `axel-image-${message.id}`, "Generated image")}
                                            aria-label="Open generated image in full-screen preview"
                                            title="Open image preview"
                                            className="block w-full cursor-zoom-in rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
                                        >
                                            <img
                                                src={imageSrc}
                                                alt="Generated image"
                                                className="axel-generated-image block w-full rounded-2xl border border-[#E5E0D8] object-contain dark:border-[#36322E]"
                                                style={{ aspectRatio: message.aspectRatio?.replace(":", " / ") || "1 / 1" }}
                                            />
                                        </button>
                                        <p className="mt-2 text-xs text-[#78716C] dark:text-[#9E9790]">Image generated.</p>
                                    </div>
                                ) : null}
                            </div>
                        ) : (
                            <>
                                {message.imageQuota && <ImageQuota quota={message.imageQuota} />}
                                {imageSrc && <button type="button" onClick={() => openImagePreview(imageSrc, generatedImage.blob, `axel-image-${message.id}`, "Generated image")} aria-label="Open generated image in full-screen preview" title="Open image preview" className="mb-3 block max-w-full cursor-zoom-in rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"><img src={imageSrc} alt={message.content || "Generated image"} className="max-h-[70vh] max-w-full rounded-2xl border border-[#E5E0D8] object-contain dark:border-[#36322E]" /></button>}
                            {message.content && (

                            <div
                                className={isUser ? "whitespace-pre-wrap" : "axel-markdown"}
                            >
                                {isUser ? message.content : <ReactMarkdown
                                    remarkPlugins={[remarkGfm]}
                                    components={{
                                        code: MarkdownCode,
                                        a: ({ href, children, ...props }) => <a href={href} target="_blank" rel="noopener noreferrer" {...props}>{children}</a>,
                                    }}
                                >{message.content}</ReactMarkdown>}
                            </div>

                        )}
                            </>
                        )

                    )}

                </div>

                <div className={`axel-chat-timestamp mt-1 px-1 text-[11px] text-[#A8A29E] dark:text-[#807A74] ${isUser ? "text-right" : "text-left"}`}>
                    {formatMessageTime(message)}
                    {message.interrupted && " · Interrupted"}
                    {message.streaming && " · Responding…"}
                </div>


                {/* =================================================
                    MESSAGE ACTIONS
                ================================================= */}

                {!editing &&
                    (message.content || message.type === "image") && (

                        <div
                            className={`mt-1 flex gap-1 opacity-100 transition-opacity duration-200 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 ${
                                isUser
                                    ? "justify-end"
                                    : "justify-start"
                            }`}
                        >

                            {/* COPY */}

                            <button
                                type="button"
                                onClick={
                                    handleCopy
                                }
                                title={
                                    copied
                                        ? "Copied"
                                        : "Copy"
                                }
                                aria-label="Copy message"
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
                            >

                                {copied ? (

                                    <Check
                                        size={14}
                                        className="text-[#0F766E] dark:text-[#14B8A6]"
                                    />

                                ) : (

                                    <Copy
                                        size={14}
                                    />

                                )}

                            </button>

                            {!isUser && <>
                                {!message.streaming && !(message.type === "image" && message.failed) && <button type="button" onClick={() => onRetry?.(message)} title={message.interrupted || message.failed ? "Retry" : "Regenerate"} aria-label={message.interrupted || message.failed ? "Retry response" : "Regenerate response"} className="rounded-lg p-1.5 text-[#78716C] transition-colors hover:bg-[#EAE6DF] hover:text-[#1C1917] dark:text-[#9E9790] dark:hover:bg-[#2B2825] dark:hover:text-[#F5F3EF]">{message.interrupted || message.failed ? "↻" : "⟳"}</button>}
                                {!message.streaming && message.type === "image" && message.imageUrl && <button type="button" onClick={() => onEditImage?.(message)} title="Edit this image" aria-label="Edit this image" className="rounded-lg p-1.5 text-[#78716C] transition-colors hover:bg-[#EAE6DF] hover:text-[#1C1917] dark:text-[#9E9790] dark:hover:bg-[#2B2825] dark:hover:text-[#F5F3EF]"><Pencil size={14} /></button>}
                                <button type="button" onClick={toggleSpeak} title={speaking ? (paused ? "Resume" : "Pause") : "Listen"} aria-label={speaking ? (paused ? "Resume" : "Pause") : "Listen"} className="rounded-lg p-1.5 text-[#78716C] transition-colors hover:bg-[#EAE6DF] hover:text-[#1C1917] dark:text-[#9E9790] dark:hover:bg-[#2B2825] dark:hover:text-[#F5F3EF]">
                                    <Volume2 size={14} className={speaking && !paused ? "text-[#0F766E] dark:text-[#14B8A6]" : ""} />
                                </button>
                                {speaking && <button type="button" onClick={() => { cancelSpeech(); window.dispatchEvent(new Event("axel-speech-stopped")); }} title="Stop" aria-label="Stop" className="rounded-lg p-1.5 text-[#78716C] transition-colors hover:bg-[#EAE6DF] hover:text-[#1C1917] dark:text-[#9E9790] dark:hover:bg-[#2B2825] dark:hover:text-[#F5F3EF]">■</button>}
                            </>}


                            {/* EDIT */}

                            {isUser && (

                                <button
                                    type="button"
                                    onClick={() =>
                                        setEditing(
                                            true
                                        )
                                    }
                                    title="Edit"
                                    aria-label="Edit message"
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
                                >

                                    <Pencil
                                        size={14}
                                    />

                                </button>

                            )}

                        </div>

                    )}

            </div>

        </div>
        {previewImage && createPortal(
            <div
                className={`axel-image-viewer fixed inset-0 z-[120] flex items-center justify-center bg-[#11100F]/95 px-3 pb-5 pt-20 text-white backdrop-blur-sm sm:px-6 sm:pb-6 sm:pt-24 ${previewClosing ? "axel-image-viewer-closing" : ""}`}
                onClick={(event) => {
                    if (event.target === event.currentTarget) closeImagePreview();
                }}
            >
                <div
                    ref={previewDialogRef}
                    role="dialog"
                    aria-modal="true"
                    aria-label={`${previewImage.label} preview`}
                    tabIndex={-1}
                    className="absolute inset-0 flex items-center justify-center outline-none"
                    onClick={(event) => {
                        if (event.target === event.currentTarget) closeImagePreview();
                    }}
                >
                    <div className="absolute left-3 right-3 top-3 z-10 flex items-center justify-between sm:left-6 sm:right-6 sm:top-5">
                        <button type="button" onClick={closeImagePreview} title="Back to chat" aria-label="Back to chat and close image preview" className="flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white/90 transition hover:bg-white/20 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"><ArrowLeft size={20} /></button>
                        <div className="flex items-center gap-1.5 sm:gap-2">
                            <button type="button" onClick={copyPreviewImage} title="Copy image" aria-label="Copy image to clipboard" className="flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white/90 transition hover:bg-white/20 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"><Copy size={18} /><span className="sr-only">Copy</span></button>
                            <button type="button" onClick={sharePreviewImage} title="Share image" aria-label="Share image" className="flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white/90 transition hover:bg-white/20 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"><Share2 size={18} /><span className="sr-only">Share</span></button>
                            <button type="button" onClick={downloadPreviewImage} title="Download image" aria-label="Download image" className="flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white/90 transition hover:bg-white/20 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"><Download size={18} /><span className="sr-only">Download</span></button>
                        </div>
                    </div>
                    <img
                        src={previewImage.src}
                        alt={previewImage.label}
                        draggable="false"
                        className={`axel-image-viewer-image max-h-[calc(100dvh-7.5rem)] max-w-[calc(100vw-1.5rem)] select-none object-contain sm:max-h-[calc(100dvh-8rem)] sm:max-w-[calc(100vw-3rem)] ${previewClosing ? "axel-image-viewer-image-closing" : ""}`}
                        onClick={(event) => event.stopPropagation()}
                    />
                    {previewFeedback && <div role="status" aria-live="polite" className="absolute bottom-4 left-1/2 max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-xl border border-white/15 bg-[#252321] px-4 py-2 text-center text-sm text-white shadow-lg sm:bottom-6">{previewFeedback}</div>}
                </div>
            </div>,
            document.body,
        )}
        </>
    );
};


// =================================================
// FILE CARD
// =================================================

const FileCard = ({
    attachment,
    onOpen,
    onDownload,
}) => {

    return (

        <div
            className="
                flex
                min-w-0
                w-full
                max-w-md
                items-center
                gap-3
                rounded-xl
                border
                border-[#E5E0D8]
                bg-[#F3F1EC]
                dark:border-[#36322E]
                dark:bg-[#242220]
                px-3.5
                py-2.5
            "
        >

            {/* FILE ICON */}

            <div
                className="
                    flex
                    h-9
                    w-9
                    shrink-0
                    items-center
                    justify-center
                    rounded-lg
                    bg-[#EAE6DF]
                    text-[#0F766E]
                    dark:bg-[#2B2825]
                    dark:text-[#14B8A6]
                "
            >

                <FileText
                    size={18}
                />

            </div>


            {/* FILE INFO */}

            <div
                className="
                    min-w-0
                    flex-1
                "
            >

                <p
                    className="
                        truncate
                        text-xs
                        font-semibold
                        text-[#1C1917] dark:text-[#F5F3EF]
                    "
                >
                    {
                        attachment?.name ||
                        "Uploaded file"
                    }
                </p>


                <p
                    className="
                        text-[11px]
                        text-[#78716C] dark:text-[#9E9790]
                    "
                >
                    {
                        attachment?.type ||
                        "File"
                    }
                </p>


                {/* FILE ACTIONS */}

                {(onOpen ||
                    onDownload) && (

                    <div
                        className="
                            mt-1.5
                            flex
                            gap-2
                        "
                    >

                        {onOpen && (

                            <button
                                type="button"
                                onClick={
                                    onOpen
                                }
                                className="
                                    text-xs
                                    font-medium
                                    text-[#0F766E]
                                    hover:underline
                                    dark:text-[#14B8A6]
                                "
                            >
                                Open
                            </button>

                        )}


                        {onDownload && (

                            <button
                                type="button"
                                onClick={
                                    onDownload
                                }
                                className="
                                    text-xs
                                    font-medium
                                    text-[#0F766E]
                                    hover:underline
                                    dark:text-[#14B8A6]
                                "
                            >
                                Download
                            </button>

                        )}

                    </div>

                )}

            </div>

        </div>
    );
};


export default MessageBubble;
