import {
    FileText,
    Copy,
    Pencil,
    Check,
    Download,
    ExternalLink,
} from "lucide-react";

import { useState } from "react";
import { sendMessage } from "../../services/chatApi";
import { formatMessageTime } from "../../utils/messageTime";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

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

const MessageBubble = ({
    setMessages,
    message,
    messages,
    setIsTyping,
    isTyping,
    activeChatId,
    activeChatIdRef,
    saveMessagesForChat,
}) => {

    const isUser = message.role === "user";

    const [copied, setCopied] = useState(false);
    const [editing, setEditing] = useState(false);

    const [editText, setEditText] = useState(
        message.content || ""
    );

    const attachment = message.attachment;


    // =================================================
    // COPY
    // =================================================

    const handleCopy = async () => {

        if (!message.content) return;

        try {

            await navigator.clipboard.writeText(
                message.content
            );

            setCopied(true);

            setTimeout(() => {
                setCopied(false);
            }, 1500);

        } catch (error) {

            console.error(
                "Copy failed:",
                error
            );

        }
    };


    // =================================================
    // EDIT / UPDATE
    // =================================================

    const handleUpdate = async () => {

        const updatedText =
            editText.trim();

        if (!updatedText || isTyping) return;

        const requestConversationId = activeChatIdRef?.current ?? activeChatId;
        if (!requestConversationId) return;


        const messageIndex =
            messages.findIndex(
                (item) =>
                    item.id === message.id
            );


        if (messageIndex === -1) return;


        const updatedMessages =
            messages
                .slice(0, messageIndex)
                .concat({
                    ...message,
                    content: updatedText,
                });


        // Show updated user message
        if (activeChatIdRef?.current === requestConversationId) {
            setMessages(updatedMessages);
        }
        saveMessagesForChat?.(requestConversationId, updatedMessages);

        setEditing(false);

        // Show typing indicator
        setIsTyping(true);


        try {

            const data =
                await sendMessage(
                    updatedText
                );


            const aiMessage = {

                id: crypto.randomUUID(),

                role: "assistant",
                createdAt: Date.now(),

                content:
                    data?.answer ||
                    data?.message ||
                    "No response received.",
            };

            const completedMessages = [...updatedMessages, aiMessage];
            if (activeChatIdRef?.current === requestConversationId) {
                setMessages(completedMessages);
            }
            saveMessagesForChat?.(requestConversationId, completedMessages);


        } catch (error) {

            console.error(
                "AI Update Error:",
                error
            );

            const errorMessage = {
                id: crypto.randomUUID(),
                role: "assistant",
                createdAt: Date.now(),
                content: error.message || "The updated response could not be generated.",
            };
            const failedMessages = [...updatedMessages, errorMessage];
            if (activeChatIdRef?.current === requestConversationId) {
                setMessages(failedMessages);
            }
            saveMessagesForChat?.(requestConversationId, failedMessages);

        } finally {

            setIsTyping(false);

        }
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

        if (!attachment?.url) return;


        const link =
            document.createElement("a");


        link.href =
            attachment.url;


        link.download =
            attachment.name ||
            "download";


        document.body.appendChild(
            link
        );

        link.click();

        document.body.removeChild(
            link
        );
    };


    // =================================================
    // OPEN
    // =================================================

    const handleOpen = () => {

        if (!attachment?.url) return;


        window.open(
            attachment.url,
            "_blank",
            "noopener,noreferrer"
        );
    };


    // =================================================
    // RENDER
    // =================================================

    return (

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

                                            <img
                                                src={
                                                    attachment.url
                                                }
                                                alt={
                                                    attachment.name ||
                                                    "Uploaded image"
                                                }
                                                className="
                                                    block
                                                    max-h-[380px]
                                                    max-w-full
                                                    rounded-2xl
                                                    object-contain
                                                "
                                            />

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

                                                Open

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

                        message.content && (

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

                        )

                    )}

                </div>

                <div className={`axel-chat-timestamp mt-1 px-1 text-[11px] text-[#A8A29E] dark:text-[#807A74] ${isUser ? "text-right" : "text-left"}`}>
                    {formatMessageTime(message)}
                </div>


                {/* =================================================
                    MESSAGE ACTIONS
                ================================================= */}

                {!editing &&
                    message.content && (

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
