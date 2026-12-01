import { useEffect, useRef, useState } from "react";
import { Activity, Check, ChevronDown, ExternalLink, Eye, EyeOff, KeyRound, LoaderCircle, Sparkles, Trash2, Bot, Cpu } from "lucide-react";

import api from "../services/api";

const PROVIDERS = [
    {
        id: "gemini",
        title: "Google Gemini",
        description: "Use your own Gemini API key for AI responses.",
        Icon: Sparkles,
        link: "https://aistudio.google.com/app/apikey",
        linkLabel: "Open Google AI Studio",
        setupTitle: "Get your Gemini API Key",
        steps: [
            "Open Google AI Studio.",
            "Sign in using a Google account.",
            "Navigate to API Keys.",
            "Click Create API Key.",
            "Select or create a Google Cloud project if prompted.",
            "Generate the key.",
            "Copy the key.",
            "Return to AXEL and paste it below.",
            "Click Test Connection.",
            "Click Save Key after successful validation.",
        ],
        note: "Gemini API usage is subject to Google's API quotas, eligibility, and billing terms. Check your usage and limits in Google AI Studio.",
    },
    {
        id: "groq",
        title: "Groq",
        description: "Use your own Groq API key for AI responses and voice transcription.",
        Icon: Activity,
        link: "https://console.groq.com/keys",
        linkLabel: "Open Groq Console",
        setupTitle: "Get your Groq API key",
        steps: [
            "Open Groq Console.",
            "Sign in or create an account.",
            "Navigate to API Keys.",
            "Click Create API Key.",
            "Give the key a recognizable name, such as AXEL.",
            "Generate the key.",
            "Copy the key.",
            "Return to AXEL and paste it below.",
            "Click Test Connection.",
            "Click Save Key after successful validation.",
        ],
        note: "Groq API usage is subject to your account's rate limits, quotas, and applicable pricing.",
    },
    {
        id: "openai",
        title: "OpenAI / ChatGPT",
        description: "Use your personal OpenAI API key for ChatGPT responses.",
        Icon: Bot,
        link: "https://platform.openai.com/api-keys",
        linkLabel: "Open OpenAI Platform",
        setupTitle: "Get your OpenAI API key",
        steps: ["Open the OpenAI Platform API keys page.", "Create a secret key for AXEL.", "Copy it and return to AXEL.", "Test the connection, then save the key."],
        note: "OpenAI API use is billed separately from ChatGPT subscriptions and follows your platform account limits.",
    },
    {
        id: "nvidia",
        title: "NVIDIA",
        description: "Use your personal NVIDIA API key for NVIDIA-hosted AI models.",
        Icon: Cpu,
        link: "https://build.nvidia.com/",
        linkLabel: "Open NVIDIA API Catalog",
        setupTitle: "Get your NVIDIA API key",
        steps: ["Open NVIDIA API Catalog.", "Generate an NVIDIA API key.", "Copy the key and return to AXEL.", "Test the connection, then save the key."],
        note: "NVIDIA API usage follows NVIDIA's model endpoint availability, quota, and account terms.",
    },
];

const initialBusy = { gemini: null, groq: null, openai: null, nvidia: null };

const getErrorMessage = (error) => {
    const detail = error?.response?.data?.detail || error?.response?.data?.message || "";
    if (typeof detail === "string" && /encryption|storage is not configured|storage is unavailable/i.test(detail)) {
        return "Secure API key storage is currently unavailable. Please try again later.";
    }
    return typeof detail === "string" ? detail : "The request failed. Please try again.";
};

const isStorageConfigurationError = (error) => {
    const detail = error?.response?.data?.detail || error?.response?.data?.message || "";
    return typeof detail === "string" && /encryption|storage is not configured|storage is unavailable|encryption is misconfigured/i.test(detail);
};

const ProviderCard = ({ provider, status, onStatus, onNotify, onStorageUnavailable }) => {
    const [draft, setDraft] = useState("");
    const [showKey, setShowKey] = useState(false);
    const [expanded, setExpanded] = useState(false);
    const [testedDraft, setTestedDraft] = useState("");
    const [busy, setBusy] = useState(null);
    const inputRef = useRef(null);

    useEffect(() => {
        if (!status?.configured && inputRef.current) {
            inputRef.current.value = "";
            setDraft("");
            setTestedDraft("");
        }
    }, [status?.configured]);

    const testConnection = async () => {
        if (!draft.trim() || busy) return;
        setBusy("testing");
        setTestedDraft("");
        onNotify(null);
        try {
            const { data } = await api.post(`/api/settings/api-keys/${provider.id}/test`, { api_key: draft.trim() });
            setTestedDraft(draft.trim());
            onNotify({ type: "success", text: data.message || "Connection verified." });
        } catch (error) {
            if (isStorageConfigurationError(error)) {
                onStorageUnavailable();
                return;
            }
            onNotify({ type: "error", text: getErrorMessage(error) });
        } finally {
            setBusy(null);
        }
    };

    const saveKey = async () => {
        if (!draft.trim() || testedDraft !== draft.trim() || busy) return;
        setBusy("saving");
        onNotify(null);
        try {
            const { data } = await api.post(`/api/settings/api-keys/${provider.id}`, { api_key: draft.trim() });
            onStatus((current) => ({
                ...current,
                [provider.id]: {
                    configured: true,
                    default_configured: current[provider.id]?.default_configured,
                    updated_at: data.updated_at,
                },
            }));
            setDraft("");
            setTestedDraft("");
            window.dispatchEvent(new Event("axel-provider-key-change"));
            onNotify({ type: "success", text: "API key saved securely." });
        } catch (error) {
            if (isStorageConfigurationError(error)) {
                onStorageUnavailable();
                return;
            }
            onNotify({ type: "error", text: getErrorMessage(error) });
        } finally {
            setBusy(null);
        }
    };

    const removeKey = async () => {
        if (busy || !window.confirm(`Remove your ${provider.title} API key? AXEL will use its default provider key if available.`)) return;
        setBusy("removing");
        onNotify(null);
        try {
            await api.delete(`/api/settings/api-keys/${provider.id}`);
            onStatus((current) => ({
                ...current,
                [provider.id]: {
                    ...current[provider.id],
                    configured: false,
                    updated_at: null,
                },
            }));
            window.dispatchEvent(new Event("axel-provider-key-change"));
            onNotify({ type: "success", text: "Personal API key removed." });
        } catch (error) {
            onNotify({ type: "error", text: getErrorMessage(error) });
        } finally {
            setBusy(null);
        }
    };

    const connected = Boolean(status?.configured);
    const busyLabel = busy === "testing" ? "Testing…" : busy === "saving" ? "Saving…" : busy === "removing" ? "Removing…" : "";
    const Icon = provider.Icon;

    return (
        <article className="min-w-0 rounded-2xl border border-[#E5E0D8] bg-white p-4 shadow-sm dark:border-[#36322E] dark:bg-[#211F1D] sm:p-5">
            <div className="flex min-w-0 items-start gap-3">
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${provider.id === "gemini" ? "bg-[#E6F2F0] text-[#0F766E] dark:bg-[#182C29] dark:text-[#5EEAD4]" : "bg-[#F3F1EC] text-[#1C1917] dark:bg-[#2B2825] dark:text-[#F5F3EF]"}`}>
                    <Icon size={21} aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <h4 className="font-semibold text-[#1C1917] dark:text-[#F5F3EF]">{provider.title}</h4>
                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${connected ? "bg-[#E6F2F0] text-[#0F766E] dark:bg-[#182C29] dark:text-[#5EEAD4]" : "bg-[#F3F1EC] text-[#78716C] dark:bg-[#2B2825] dark:text-[#B8B0A8]"}`}>
                            {connected && <Check size={12} />}{connected ? "Connected" : "Not connected"}
                        </span>
                    </div>
                    <p className="mt-1 text-sm leading-5 text-[#78716C] dark:text-[#9E9790]">{provider.description}</p>
                </div>
            </div>

            {connected && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] px-3 py-2.5 dark:border-[#36322E] dark:bg-[#181716]">
                    <span className="inline-flex items-center gap-2 text-sm text-[#1C1917] dark:text-[#F5F3EF]">
                        <KeyRound size={15} className="text-[#0F766E] dark:text-[#5EEAD4]" />
                        <span>API key securely saved</span>
                    </span>
                    {status?.updated_at && <span className="text-xs text-[#78716C] dark:text-[#9E9790]">Updated {new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(status.updated_at))}</span>}
                </div>
            )}

            <label className="mt-4 block">
                <span className="mb-1.5 block text-sm font-medium text-[#1C1917] dark:text-[#F5F3EF]">{connected ? "Enter a new key to replace it" : "API key"}</span>
                <span className="flex min-w-0 items-center rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] focus-within:border-[#0F766E] focus-within:ring-2 focus-within:ring-[#0F766E]/15 dark:border-[#36322E] dark:bg-[#181716]">
                    <input
                        ref={inputRef}
                        type={showKey ? "text" : "password"}
                        value={draft}
                        onChange={(event) => { setDraft(event.target.value); setTestedDraft(""); onNotify(null); }}
                        name={`axel-${provider.id}-api-key`}
                        autoComplete="off"
                        data-lpignore="true"
                        data-1p-ignore="true"
                        spellCheck="false"
                        placeholder="Paste your API key"
                        className="min-w-0 flex-1 bg-transparent px-3 py-3 text-sm text-[#1C1917] outline-none placeholder:text-[#A8A29E] dark:text-[#F5F3EF] dark:placeholder:text-[#78716C]"
                    />
                    <button type="button" onClick={() => setShowKey((value) => !value)} aria-label={showKey ? "Hide API key" : "Show API key"} className="mr-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#78716C] hover:bg-[#EAE6DF] dark:text-[#9E9790] dark:hover:bg-[#2B2825]">
                        {showKey ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                </span>
            </label>

            <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={testConnection} disabled={!draft.trim() || Boolean(busy)} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#E5E0D8] bg-white px-3.5 py-2 text-sm font-medium text-[#1C1917] transition hover:bg-[#F3F1EC] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#36322E] dark:bg-[#242220] dark:text-[#F5F3EF] dark:hover:bg-[#2B2825]">
                    {busy === "testing" && <LoaderCircle size={15} className="animate-spin" />}
                    Test Connection
                </button>
                <button type="button" onClick={saveKey} disabled={!draft.trim() || testedDraft !== draft.trim() || Boolean(busy)} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#0D645D] disabled:cursor-not-allowed disabled:opacity-50">
                    {busy === "saving" && <LoaderCircle size={15} className="animate-spin" />}
                    Save Key
                </button>
                {connected && <button type="button" onClick={removeKey} disabled={Boolean(busy)} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-[#B42318] transition hover:bg-red-500/10 disabled:opacity-50 dark:text-red-400"><Trash2 size={15} />Remove</button>}
                {busy && <span className="self-center text-xs text-[#78716C] dark:text-[#9E9790]">{busyLabel}</span>}
            </div>

            {status?.default_configured && !connected && <p className="mt-3 text-xs text-[#78716C] dark:text-[#9E9790]">Using AXEL's default provider key until you connect your own.</p>}
            {!status?.default_configured && !connected && <p className="mt-3 text-xs text-[#78716C] dark:text-[#9E9790]">No personal or default key is configured for this provider.</p>}

            <details open={expanded} onToggle={(event) => setExpanded(event.currentTarget.open)} className="mt-4 border-t border-[#E5E0D8] pt-3 dark:border-[#36322E]">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium text-[#0F766E] dark:text-[#5EEAD4]">
                    <span>{provider.setupTitle}</span><ChevronDown size={16} className="shrink-0 transition-transform open:rotate-180" />
                </summary>
                <div className="pt-3">
                    <a href={provider.link} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#E6F2F0] px-3 py-2 text-sm font-medium text-[#0F766E] hover:bg-[#D6EBE7] dark:bg-[#182C29] dark:text-[#5EEAD4] dark:hover:bg-[#203B36]">
                        {provider.linkLabel}<ExternalLink size={14} />
                    </a>
                    <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm leading-5 text-[#44403C] dark:text-[#D4CECA]">
                        {provider.steps.map((step) => <li key={step}>{step}</li>)}
                    </ol>
                    <p className="mt-3 text-xs leading-5 text-[#78716C] dark:text-[#9E9790]">{provider.note}</p>
                </div>
            </details>
        </article>
    );
};

const ProviderKeysSettings = () => {
    const [status, setStatus] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [storageUnavailable, setStorageUnavailable] = useState(false);
    const [notices, setNotices] = useState(initialBusy);

    useEffect(() => {
        let active = true;
        api.get("/api/settings/api-keys")
            .then(({ data }) => {
                if (!active) return;
                setStatus(data.providers || data);
                if (data.storage_available === false) setStorageUnavailable(true);
            })
            .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); })
            .finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, []);

    const setNotice = (providerId, notice) => {
        setNotices((current) => ({ ...current, [providerId]: notice }));
    };

    return (
        <section className="mt-6" aria-labelledby="ai-providers-heading">
            <div className="mb-3 px-2">
                <h3 id="ai-providers-heading" className="text-xs font-semibold uppercase tracking-wider text-[#78716C] dark:text-[#9E9790]">AI Providers</h3>
                <p className="mt-1 text-sm normal-case tracking-normal text-[#78716C] dark:text-[#9E9790]">Connect your own AI API keys to use your personal provider quota.</p>
            </div>

            {loading && <p className="rounded-xl border border-[#E5E0D8] bg-white p-4 text-sm text-[#78716C] dark:border-[#36322E] dark:bg-[#211F1D] dark:text-[#9E9790]">Loading provider status…</p>}
            {(error || storageUnavailable) && <p role="alert" className="mb-3 rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">{error || "Secure API key storage is currently unavailable. Please try again later."}</p>}

            {!loading && (
                <div className="grid min-w-0 grid-cols-1 gap-3 xl:grid-cols-2">
                    {PROVIDERS.map((provider) => (
                        <div key={provider.id} className="min-w-0">
                            <ProviderCard
                                provider={provider}
                                status={status[provider.id]}
                                onStatus={setStatus}
                                onNotify={(notice) => setNotice(provider.id, notice)}
                                onStorageUnavailable={() => setStorageUnavailable(true)}
                            />
                            {notices[provider.id] && <p role={notices[provider.id].type === "error" ? "alert" : "status"} className={`mt-2 px-2 text-sm ${notices[provider.id].type === "error" ? "text-red-600 dark:text-red-400" : "text-[#0F766E] dark:text-[#5EEAD4]"}`}>{notices[provider.id].text}</p>}
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
};

export default ProviderKeysSettings;
