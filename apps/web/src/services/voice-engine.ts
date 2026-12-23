import { matchesWakePhrase } from '@jarvis/shared';
import { audioLevelRef } from './audio-level.js';

export interface VoiceEngineCallbacks {
  onTranscript: (text: string, isFinal: boolean) => void;
  onWakeWord: (rawTranscript: string) => void;
  onCommand: (commandText: string) => void;
  onError: (message: string) => void;
  onListeningChange: (listening: boolean) => void;
}

export interface VoiceSupport {
  speechRecognition: boolean;
  speechSynthesis: boolean;
  mediaAudio: boolean;
}

const FATAL_SPEECH_ERRORS = new Set([
  'not-allowed',
  'service-not-allowed',
  'audio-capture',
  'network',
  'language-not-supported'
]);

const ERROR_MESSAGES: Record<string, string> = {
  'not-allowed':
    'Microphone access denied. Allow mic permission in browser settings, or use the Command Input / quick chips below.',
  'service-not-allowed':
    'Speech service is blocked in this embedded pane. Use Chrome/Edge directly for voice, or type commands below.',
  'audio-capture': 'No microphone detected. You can still type or click quick command chips below.',
  network:
    'Browser speech service is unreachable (offline or blocked). Use the Command Input or quick chips below.',
  'no-speech': 'No speech detected — still listening, sir.'
};

export function detectVoiceSupport(): VoiceSupport {
  const hasWindow = typeof window !== 'undefined';
  return {
    speechRecognition: Boolean(
      hasWindow && (window.SpeechRecognition || window.webkitSpeechRecognition)
    ),
    speechSynthesis: Boolean(hasWindow && 'speechSynthesis' in window),
    mediaAudio: Boolean(hasWindow && navigator.mediaDevices?.getUserMedia)
  };
}

function pickJarvisVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  if (voices.length === 0) return null;
  // Prefer crisp British English voices for J.A.R.V.I.S. persona
  return (
    voices.find(
      v => /en-GB/i.test(v.lang) && /male|daniel|george|ryan|arthur|oliver/i.test(v.name)
    ) ??
    voices.find(v => /en-GB/i.test(v.lang)) ??
    voices.find(v => /^en/i.test(v.lang)) ??
    voices[0] ??
    null
  );
}

export function speakJarvis(text: string, muted = false, onComplete?: () => void): void {
  if (muted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onComplete?.();
    return;
  }

  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    synth.resume();

    const utterance = new SpeechSynthesisUtterance(text);
    const voice = pickJarvisVoice();
    if (voice) utterance.voice = voice;
    utterance.rate = 1.0;
    utterance.pitch = 0.92;

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      audioLevelRef.speaking = false;
      onComplete?.();
    };

    utterance.onstart = () => {
      audioLevelRef.speaking = true;
    };
    utterance.onend = finish;
    utterance.onerror = finish;

    // Safety fallback in case Chromium never fires onend
    const maxMs = Math.min(12000, Math.max(1800, text.length * 75));
    window.setTimeout(finish, maxMs);

    synth.speak(utterance);
  } catch {
    audioLevelRef.speaking = false;
    onComplete?.();
  }
}

export function stripWakePhrase(transcript: string): string {
  return transcript.replace(/^(hi|hey|hello)?\s*j\.?a\.?r\.?v\.?i\.?s\.?[,:\s]*/i, '').trim();
}

export class VoiceEngine {
  private recognition: InstanceType<NonNullable<typeof window.SpeechRecognition>> | null = null;
  private audioCtx: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private rafId: number | null = null;
  private active = false;
  private fatalError = false;

  constructor(
    private readonly callbacks: VoiceEngineCallbacks,
    private readonly customWakePhrase?: string
  ) {}

  async start(): Promise<boolean> {
    const support = detectVoiceSupport();
    if (!support.speechRecognition) {
      this.callbacks.onError(
        'Voice recognition is unavailable in this browser. Open in Chrome/Edge or use the Command Input below.'
      );
      return false;
    }

    const RecognitionCtor = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!RecognitionCtor) return false;

    this.active = true;
    this.fatalError = false;

    try {
      const recognition = new RecognitionCtor();
      this.recognition = recognition;
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = event => {
        // Ignore self-echo while J.A.R.V.I.S. is speaking
        if (audioLevelRef.speaking) return;

        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          const first = result?.[0];
          if (!result || !first) continue;

          const transcript = first.transcript.trim();
          if (!transcript) continue;
          this.callbacks.onTranscript(transcript, result.isFinal);

          if (result.isFinal) {
            if (matchesWakePhrase(transcript, this.customWakePhrase)) {
              const remainder = stripWakePhrase(transcript);
              if (remainder.length > 0) {
                this.callbacks.onCommand(remainder);
              } else {
                this.callbacks.onWakeWord(transcript);
              }
            } else {
              this.callbacks.onCommand(transcript);
            }
          }
        }
      };

      recognition.onerror = event => {
        const msg = ERROR_MESSAGES[event.error] ?? `Voice sensor error: ${event.error}`;
        if (event.error !== 'aborted') {
          this.callbacks.onError(msg);
        }
        if (FATAL_SPEECH_ERRORS.has(event.error)) {
          this.fatalError = true;
          this.stop();
        }
      };

      recognition.onend = () => {
        if (this.active && !this.fatalError) {
          // Small backoff prevents tight restart loops
          window.setTimeout(() => {
            if (!this.active || this.fatalError || !this.recognition) return;
            try {
              this.recognition.start();
            } catch {
              this.stop();
            }
          }, 250);
        } else {
          this.callbacks.onListeningChange(false);
        }
      };

      recognition.start();
      this.callbacks.onListeningChange(true);
      await this.startAudioAnalyser();
      return true;
    } catch {
      this.callbacks.onError(
        'Could not start microphone listening. Check browser permissions or use the Command Input below.'
      );
      this.stop();
      return false;
    }
  }

  private async startAudioAnalyser(): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia || typeof AudioContext === 'undefined') return;
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.audioCtx = new AudioContext();
      const source = this.audioCtx.createMediaStreamSource(this.stream);
      const analyser = this.audioCtx.createAnalyser();
      analyser.fftSize = 128;
      source.connect(analyser);

      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        if (!this.active) return;
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i += 1) {
          sum += (data[i] ?? 0) / 255;
        }
        const avg = Math.min(1, (sum / data.length) * 2.4);
        audioLevelRef.level = avg;
        audioLevelRef.peak = Math.max(audioLevelRef.peak * 0.96, avg);
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    } catch {
      // Optional waveform visualizer; STT may still work
    }
  }

  stop(): void {
    this.active = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    const rec = this.recognition;
    this.recognition = null;
    if (rec) {
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        rec.stop();
      } catch {
        // already stopped
      }
    }
    this.stream?.getTracks().forEach(track => track.stop());
    this.stream = null;
    void this.audioCtx?.close();
    this.audioCtx = null;
    audioLevelRef.level = 0;
    audioLevelRef.peak = 0;
    this.callbacks.onListeningChange(false);
  }
}
