const asDate = (value) => {
    if (value === null || value === undefined || value === "") return null;
    const date = typeof value === "number" ? new Date(value) : new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
};

export const getMessageDate = (message) => asDate(
    message?.createdAt ?? message?.created_at ?? message?.timestamp ?? message?.time
);

export const formatMessageTime = (message) => {
    const date = getMessageDate(message);
    return date ? new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(date) : "Time unavailable";
};

export const formatMessageDay = (message, now = new Date()) => {
    const date = getMessageDate(message);
    if (!date) return "Date unavailable";

    const dayNumber = (value) => new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
    const offset = Math.round((dayNumber(now) - dayNumber(date)) / 86400000);
    if (offset === 0) return "Today";
    if (offset === 1) return "Yesterday";
    return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
};

export const getMessageDayKey = (message) => {
    const date = getMessageDate(message);
    return date ? `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}` : "undated";
};
