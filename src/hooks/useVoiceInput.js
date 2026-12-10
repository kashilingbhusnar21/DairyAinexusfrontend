import { useCallback, useEffect, useRef, useState } from "react";
import { getSpeechLocale } from "../utils/aiChatI18n";

/**
 * Maps Web Speech API error codes to localized user-facing messages.
 */
function mapRecognitionError(errorCode, copy) {
  switch (errorCode) {
    case "not-allowed":
    case "service-not-allowed":
      return copy.voicePermissionDenied;
    case "audio-capture":
      return copy.voiceNoMic;
    case "no-speech":
      return copy.voiceNoSpeech;
    case "network":
      return copy.voiceNetworkError;
    default:
      return copy.voiceGenericError;
  }
}

/**
 * Shared hook for Web Speech API voice input with live interim transcripts,
 * automatic final submission, microphone permission checks, and clear error states.
 */
export function useVoiceInput({
  language,
  copy,
  onInterimTranscript,
  onFinalTranscript,
  onBeforeStart,
}) {
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState("");

  const recognitionRef = useRef(null);
  const manualStopRef = useRef(false);
  const submittedRef = useRef(false);
  const latestTranscriptRef = useRef("");

  const callbacksRef = useRef({
    copy,
    onInterimTranscript,
    onFinalTranscript,
    onBeforeStart,
  });
  callbacksRef.current = {
    copy,
    onInterimTranscript,
    onFinalTranscript,
    onBeforeStart,
  };

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      recognitionRef.current = null;
      return undefined;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = getSpeechLocale(language);
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      manualStopRef.current = false;
      submittedRef.current = false;
      latestTranscriptRef.current = "";
      setVoiceError("");
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      let fullTranscript = "";
      let hasFinal = false;

      for (let i = 0; i < event.results.length; i += 1) {
        const result = event.results[i];
        fullTranscript += result[0]?.transcript || "";
        if (result.isFinal) {
          hasFinal = true;
        }
      }

      const trimmed = fullTranscript.trim();
      latestTranscriptRef.current = trimmed;
      callbacksRef.current.onInterimTranscript?.(fullTranscript);

      if (hasFinal && trimmed && !submittedRef.current) {
        submittedRef.current = true;
        callbacksRef.current.onFinalTranscript?.(trimmed);
      }
    };

    recognition.onerror = (event) => {
      console.error("Speech recognition error:", event.error);
      setIsListening(false);
      if (event.error === "aborted" && manualStopRef.current) {
        return;
      }
      setVoiceError(
        mapRecognitionError(event.error, callbacksRef.current.copy)
      );
    };

    recognition.onend = () => {
      setIsListening(false);
      const pending = latestTranscriptRef.current.trim();
      if (pending && !submittedRef.current) {
        submittedRef.current = true;
        callbacksRef.current.onFinalTranscript?.(pending);
      }
    };

    recognitionRef.current = recognition;

    return () => {
      manualStopRef.current = true;
      try {
        recognition.abort();
      } catch {
        // Ignore cleanup errors if recognition was never started
      }
    };
  }, [language]);

  const startListening = useCallback(async () => {
    const currentCopy = callbacksRef.current.copy;
    setVoiceError("");

    if (!window.isSecureContext) {
      setVoiceError(currentCopy.voiceInsecureContext);
      return;
    }

    if (!recognitionRef.current) {
      setVoiceError(currentCopy.voiceUnsupported);
      return;
    }

    if (isListening) {
      return;
    }

    callbacksRef.current.onBeforeStart?.();

    // Request microphone access upfront so browser permission prompts and
    // missing-mic errors are surfaced reliably before starting recognition.
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
      } catch (err) {
        console.error("Microphone access error:", err);
        if (err?.name === "NotFoundError" || err?.name === "DevicesNotFoundError") {
          setVoiceError(currentCopy.voiceNoMic);
        } else if (
          err?.name === "NotAllowedError" ||
          err?.name === "PermissionDeniedError"
        ) {
          setVoiceError(currentCopy.voicePermissionDenied);
        } else {
          setVoiceError(currentCopy.voiceGenericError);
        }
        return;
      }
    }

    try {
      recognitionRef.current.start();
    } catch (err) {
      console.error("Failed to start speech recognition:", err);
      setIsListening(false);
      setVoiceError(currentCopy.voiceGenericError);
    }
  }, [isListening]);

  const stopListening = useCallback(() => {
    manualStopRef.current = true;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        setIsListening(false);
      }
    }
  }, []);

  const clearVoiceError = useCallback(() => {
    setVoiceError("");
  }, []);

  return {
    isListening,
    voiceError,
    startListening,
    stopListening,
    clearVoiceError,
  };
}
