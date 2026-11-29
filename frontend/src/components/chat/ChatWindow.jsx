import { useEffect, useRef } from "react";
import MessageBubble from "./MessageBubble";
import TypingIndicator from "./TypingIndicator";
import { formatMessageDay, getMessageDayKey } from "../../utils/messageTime";

const ChatWindow = ({
    messages,
    isTyping,
    setMessages,
    setIsTyping,
    activeChatId,
    activeChatIdRef,
    saveMessagesForChat,
}) => {

    const bottomRef = useRef(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({
            behavior: "smooth",
        });
    }, [messages, isTyping]);

    return (
        <div
            className="
                axel-chat-window
                min-h-0
                flex-1
                overflow-y-auto
                bg-[#FAF9F6]
                text-[#1C1917]
                dark:bg-[#181716]
                dark:text-[#F5F3EF]
            "
        >

            <div
                className="
                    mx-auto
                    w-full
                    max-w-3xl
                    px-4
                    py-6
                    sm:px-6
                    sm:py-8
                    lg:px-8
                "
            >

                {messages.map((message, index) => {
                    const dayKey = getMessageDayKey(message);
                    const isFirstOfDay = index === 0 || dayKey !== getMessageDayKey(messages[index - 1]);
                    return (
                        <div key={message.id || `message-${index}`}>
                            {isFirstOfDay && (
                                <div className="my-6 flex items-center gap-3" role="separator" aria-label={formatMessageDay(message)}>
                                    <span className="h-px flex-1 bg-[#E5E0D8] dark:bg-[#36322E]" />
                                    <span className="text-xs font-medium text-[#78716C] dark:text-[#9E9790]">{formatMessageDay(message)}</span>
                                    <span className="h-px flex-1 bg-[#E5E0D8] dark:bg-[#36322E]" />
                                </div>
                            )}
                            <MessageBubble
                                message={message}
                                messages={messages}
                                setMessages={setMessages}
                                setIsTyping={setIsTyping}
                                isTyping={isTyping}
                                activeChatId={activeChatId}
                                activeChatIdRef={activeChatIdRef}
                                saveMessagesForChat={saveMessagesForChat}
                            />
                        </div>
                    );
                })}

                {isTyping && <TypingIndicator />}

                <div ref={bottomRef} />

            </div>

        </div>
    );
};

export default ChatWindow;
