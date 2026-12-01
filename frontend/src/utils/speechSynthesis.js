import api from "../services/api";

export const DEFAULT_SPEECH_PREFERENCES = {
  voiceURI: "",
  language: "auto",
  rate: 0.96,
  pitch: 0.92,
  volume: 1,
};

let speechGeneration = 0;
let activeAudio = null;
let activeObjectUrl = null;
let activeAbortController = null;

function cleanupAudioPlayback() {
  if (activeAbortController) {
    activeAbortController.abort();
    activeAbortController = null;
  }
  if (activeAudio) {
    try {
      activeAudio.onplay = null;
      activeAudio.onended = null;
      activeAudio.onerror = null;
      activeAudio.pause();
      activeAudio.src = "";
    } catch {
      // Ignore cleanup errors on detached audio elements.
    }
    activeAudio = null;
  }
  if (activeObjectUrl) {
    URL.revokeObjectURL(activeObjectUrl);
    activeObjectUrl = null;
  }
}

export function cancelSpeech() {
  speechGeneration += 1;
  cleanupAudioPlayback();
  if (typeof window !== "undefined") window.speechSynthesis?.cancel();
}

export function pauseSpeech() {
  if (activeAudio) activeAudio.pause();
  if (typeof window !== "undefined") window.speechSynthesis?.pause();
}

export function resumeSpeech() {
  if (activeAudio) activeAudio.play().catch(() => {});
  if (typeof window !== "undefined") window.speechSynthesis?.resume();
}

export function prepareSpeechText(markdown = "") {
  return String(markdown)
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, " ")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!?\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/<[^>]*>/g, " ")
    .replace(/(?:https?:\/\/|www\.)\S+/g, " ")
    .replace(/^\s{0,3}#{1,6}\s*(.+?)\s*#*\s*$/gm, "$1. ")
    .replace(/^\s*>\s?/gm, "")
    .replace(/^\s*[-*+]\s+(?:\[[ xX]\]\s*)?/gm, "")
    .replace(/^\s*\d+[.)]\s+/gm, "")
    .replace(/^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/gm, " ")
    .replace(/\|/g, ", ")
    .replace(/[*_~]/g, "")
    .replace(/\n\s*\n/g, ". ")
    .replace(/[ \t]*\n[ \t]*/g, ". ")
    .replace(/\s+/g, " ")
    .replace(/([.!?।])(?:\s*[.!?।])+/g, "$1")
    .replace(/^[\s.,;:]+/, "")
    .trim();
}

export function splitSpeechSentences(text, maxLength = 240) {
  const sentences = typeof Intl.Segmenter === "function"
    ? [...new Intl.Segmenter(undefined, { granularity: "sentence" }).segment(text)]
      .map(({ segment }) => segment.trim())
      .filter(Boolean)
    : (text.match(/[^.!?।]+[.!?।]*/gu) || [text])
      .map((part) => part.trim())
      .filter(Boolean);

  return sentences.flatMap((sentence) => {
    if (sentence.length <= maxLength) return [sentence];
    const words = sentence.split(/\s+/);
    const chunks = [];
    let chunk = "";
    words.forEach((word) => {
      if (chunk && `${chunk} ${word}`.length > maxLength) {
        chunks.push(chunk);
        chunk = word;
      } else {
        chunk = chunk ? `${chunk} ${word}` : word;
      }
    });
    if (chunk) chunks.push(chunk);
    return chunks;
  });
}

function preferredLanguage(text, preference) {
  if (/[\u0900-\u097f]/u.test(text)) {
    return "hi";
  }
  if (preference.language === "hi" || preference.language === "en") {
    return preference.language;
  }
  return "en";
}

function groupSpeechChunks(sentences, preferences, maxChunkLength = 600) {
  const groups = [];
  for (const sentence of sentences) {
    const language = preferredLanguage(sentence, preferences);
    const previous = groups[groups.length - 1];
    if (
      previous
      && previous.language === language
      && `${previous.text} ${sentence}`.length <= maxChunkLength
    ) {
      previous.text = `${previous.text} ${sentence}`;
    } else {
      groups.push({ text: sentence, language });
    }
  }
  return groups;
}

export function selectSpeechVoice(voices, text, preferences = DEFAULT_SPEECH_PREFERENCES) {
  const desiredLanguage = preferredLanguage(text, preferences);
  const selected = voices.find((voice) => voice.voiceURI === preferences.voiceURI);
  if (selected && selected.lang.toLowerCase().startsWith(desiredLanguage)) return selected;

  const matching = voices.filter((voice) => voice.lang.toLowerCase().startsWith(desiredLanguage));
  return matching.find((voice) => voice.default)
    || matching.find((voice) => voice.localService)
    || matching[0]
    || selected
    || voices.find((voice) => voice.default)
    || null;
}

function loadVoices(synth, timeoutMs = 1200) {
  const voices = synth.getVoices();
  if (voices.length) return Promise.resolve(voices);

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      synth.removeEventListener?.("voiceschanged", finish);
      resolve(synth.getVoices());
    };
    const timeout = setTimeout(finish, timeoutMs);
    synth.addEventListener?.("voiceschanged", finish, { once: true });
  });
}

function speakWithBrowserSynthesis(text, preferences, generation, {
  onStart,
  onEnd,
  onError,
} = {}) {
  if (typeof window === "undefined"
    || !("speechSynthesis" in window)
    || typeof window.SpeechSynthesisUtterance !== "function") {
    onError?.(new Error("Speech synthesis is not supported in this browser."));
    return Promise.resolve(false);
  }

  const sentences = splitSpeechSentences(text);
  if (!sentences.length) {
    onEnd?.();
    return Promise.resolve(true);
  }

  const synth = window.speechSynthesis;
  synth.cancel();

  return loadVoices(synth).then((voices) => new Promise((resolve) => {
    if (generation !== speechGeneration) return resolve(false);

    const queue = sentences.map((sentence, sentenceIndex) => ({
      text: sentence,
      language: preferredLanguage(sentence, preferences),
      sentenceIndex,
    }));
    let index = 0;
    let didStart = false;

    const finish = (success) => {
      if (generation !== speechGeneration) return resolve(false);
      if (success) onEnd?.();
      resolve(success);
    };

    const speakNext = () => {
      if (generation !== speechGeneration) return resolve(false);
      if (index >= queue.length) return finish(true);

      const item = queue[index];
      const voice = selectSpeechVoice(voices, item.text, {
        ...preferences,
        language: item.language,
      });
      const utterance = new window.SpeechSynthesisUtterance(item.text);
      utterance.voice = voice;
      utterance.lang = voice?.lang || (item.language === "hi" ? "hi-IN" : "en-IN");
      const languageRate = item.language === "hi" ? 0.97 : 1;
      const languagePitch = item.language === "hi" ? 1.02 : 1;
      utterance.rate = Math.min(1.25, Math.max(0.75, preferences.rate * languageRate));
      utterance.pitch = Math.min(1.25, Math.max(0.7, preferences.pitch * languagePitch));
      utterance.volume = Math.min(1, Math.max(0, preferences.volume));
      utterance.onstart = () => {
        if (generation !== speechGeneration) return;
        if (!didStart) {
          didStart = true;
          onStart?.();
        }
      };
      utterance.onend = () => {
        if (generation !== speechGeneration) return resolve(false);
        const previous = queue[index];
        const next = queue[index + 1];
        index += 1;
        const pause = !next ? 0
          : previous.sentenceIndex === next.sentenceIndex ? 35
            : 180;
        window.setTimeout(speakNext, pause);
      };
      utterance.onerror = (event) => {
        if (generation !== speechGeneration) return resolve(false);
        if (event.error === "canceled" || event.error === "interrupted") return resolve(false);
        onError?.(event);
        resolve(false);
      };

      try {
        synth.speak(utterance);
      } catch (error) {
        onError?.(error);
        resolve(false);
      }
    };

    speakNext();
  }));
}

async function fetchBackendSpeechBlob(text, language, signal) {
  const response = await api.post(
    "/tts",
    { text, language },
    {
      responseType: "blob",
      signal,
    }
  );
  return response.data;
}

function playAudioBlob(blob, volume, generation, onPlayStarted) {
  return new Promise((resolve, reject) => {
    if (generation !== speechGeneration) {
      resolve(false);
      return;
    }

    const objectUrl = URL.createObjectURL(blob);
    const audio = new Audio(objectUrl);
    audio.volume = Math.min(1, Math.max(0, volume ?? 1));
    activeAudio = audio;
    activeObjectUrl = objectUrl;

    const cleanupCurrent = () => {
      if (activeAudio === audio) activeAudio = null;
      if (activeObjectUrl === objectUrl) activeObjectUrl = null;
      URL.revokeObjectURL(objectUrl);
    };

    audio.onplay = () => {
      if (generation !== speechGeneration) return;
      onPlayStarted?.();
    };

    audio.onended = () => {
      cleanupCurrent();
      resolve(generation === speechGeneration);
    };

    audio.onerror = () => {
      cleanupCurrent();
      reject(new Error("Audio playback failed."));
    };

    audio.play().catch((error) => {
      cleanupCurrent();
      reject(error);
    });
  });
}

async function speakWithBackendTts(text, preferences, generation, {
  onStart,
  onEnd,
} = {}) {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  if (!token || (typeof navigator !== "undefined" && navigator.onLine === false) || typeof Audio !== "function") {
    throw new Error("Backend TTS unavailable");
  }

  const sentences = splitSpeechSentences(text, 320);
  const chunks = groupSpeechChunks(sentences, preferences);
  if (!chunks.length) {
    onEnd?.();
    return true;
  }

  let didStart = false;
  let nextBlobPromise = null;
  const controller = new AbortController();
  activeAbortController = controller;

  try {
    for (let i = 0; i < chunks.length; i += 1) {
      if (generation !== speechGeneration) return false;

      const currentBlobPromise = nextBlobPromise
        || fetchBackendSpeechBlob(chunks[i].text, chunks[i].language, controller.signal);

      // Prefetch the next chunk while fetching/playing current chunk.
      nextBlobPromise = i + 1 < chunks.length
        ? fetchBackendSpeechBlob(chunks[i + 1].text, chunks[i + 1].language, controller.signal).catch(() => null)
        : null;

      const blob = await currentBlobPromise;
      if (generation !== speechGeneration || !blob) return false;

      const played = await playAudioBlob(blob, preferences.volume, generation, () => {
        if (!didStart) {
          didStart = true;
          onStart?.();
        }
      });

      if (!played) return false;
    }

    if (generation !== speechGeneration) return false;
    onEnd?.();
    return true;
  } finally {
    if (activeAbortController === controller) {
      activeAbortController = null;
    }
  }
}

export async function speakResponse(markdown, preferences = DEFAULT_SPEECH_PREFERENCES, {
  onStart,
  onEnd,
  onError,
} = {}) {
  const text = prepareSpeechText(markdown);
  if (!text) {
    onEnd?.();
    return true;
  }

  cleanupAudioPlayback();
  if (typeof window !== "undefined") window.speechSynthesis?.cancel();
  const generation = ++speechGeneration;

  try {
    return await speakWithBackendTts(text, preferences, generation, { onStart, onEnd });
  } catch (error) {
    if (generation !== speechGeneration || error?.name === "CanceledError" || error?.name === "AbortError") {
      return false;
    }
    // Fall back to browser SpeechSynthesis if backend TTS is unavailable or offline.
    return speakWithBrowserSynthesis(text, preferences, generation, {
      onStart,
      onEnd,
      onError,
    });
  }
}
