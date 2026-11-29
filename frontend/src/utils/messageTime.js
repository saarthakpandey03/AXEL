const DATE_KEYS = ["createdAt", "created_at", "timestamp", "time", "date"];
const UNIX_MILLISECONDS_THRESHOLD = 1e12;

const dateFromEpoch = (value) => {
    if (!Number.isFinite(value)) return null;
    // Epoch values below this threshold are conventionally seconds; larger
    // values are milliseconds. Preserve fractional seconds when provided.
    const milliseconds = Math.abs(value) < UNIX_MILLISECONDS_THRESHOLD
        ? value * 1000
        : value;
    const date = new Date(milliseconds);
    return Number.isNaN(date.getTime()) ? null : date;
};

const asDate = (value, depth = 0) => {
    if (depth > 4 || value === null || value === undefined || value === "") return null;

    if (value instanceof Date) {
        return Number.isNaN(value.getTime()) ? null : value;
    }

    if (typeof value === "number") return dateFromEpoch(value);

    if (typeof value === "string") {
        const trimmed = value.trim();
        if (!trimmed) return null;
        if (/^-?\d+(?:\.\d+)?$/.test(trimmed)) {
            return dateFromEpoch(Number(trimmed));
        }
        const date = new Date(trimmed);
        return Number.isNaN(date.getTime()) ? null : date;
    }

    if (typeof value !== "object") return null;

    // Mongo Extended JSON/BSON date wrappers, including {$numberLong: ...}.
    if ("$date" in value) return asDate(value.$date, depth + 1);
    if ("$numberLong" in value) return asDate(value.$numberLong, depth + 1);
    if ("$numberInt" in value) return asDate(value.$numberInt, depth + 1);

    // Common serialized timestamp objects (for example Firestore values).
    if (Number.isFinite(value.seconds)) {
        const nanos = Number.isFinite(value.nanoseconds) ? value.nanoseconds : 0;
        return dateFromEpoch(value.seconds + nanos / 1e9);
    }

    return null;
};

export const getMessageDate = (message) => {
    if (!message || typeof message !== "object") return null;
    for (const key of DATE_KEYS) {
        if (!(key in message)) continue;
        const date = asDate(message[key]);
        if (date) return date;
    }
    return null;
};

export const formatMessageTime = (message) => {
    const date = getMessageDate(message);
    return date
        ? new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(date)
        : "Time unavailable";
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
