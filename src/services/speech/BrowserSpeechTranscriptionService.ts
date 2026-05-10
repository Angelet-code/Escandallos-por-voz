import type { SegmentoTranscripcion, TranscriptionCallbacks } from '../../types/escandallo';
import { MicrophoneService } from '../audio/MicrophoneService';
import type { SpeechTranscriptionService } from './SpeechTranscriptionService';

type BrowserSpeechRecognitionResult = {
  isFinal: boolean;
  [index: number]: {
    transcript: string;
    confidence: number;
  };
};

type BrowserSpeechRecognitionEvent = {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: BrowserSpeechRecognitionResult;
  };
};

type BrowserSpeechRecognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string; message?: string }) => void) | null;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type BrowserSpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

declare global {
  interface Window {
    SpeechRecognition?: BrowserSpeechRecognitionConstructor;
    webkitSpeechRecognition?: BrowserSpeechRecognitionConstructor;
  }
}

export class BrowserSpeechTranscriptionService implements SpeechTranscriptionService {
  readonly providerName = 'Reconocimiento de voz del navegador';

  private recognition?: BrowserSpeechRecognition;
  private callbacks?: TranscriptionCallbacks;
  private microphoneService = new MicrophoneService();
  private shouldKeepListening = false;
  private restartTimer?: number;
  private recentFinals: Array<{ normalized: string; createdAt: number }> = [];

  get isSupported(): boolean {
    return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  async start(callbacks: TranscriptionCallbacks): Promise<void> {
    this.callbacks = callbacks;

    if (!this.isSupported) {
      callbacks.onStatusChange?.('error');
      callbacks.onError?.('Este navegador no soporta reconocimiento de voz.');
      return;
    }

    callbacks.onStatusChange?.('checking-microphone');
    const microphone = await this.microphoneService.checkAvailability();

    if (!microphone.available) {
      callbacks.onStatusChange?.('error');
      callbacks.onError?.(microphone.errorMessage || 'No se ha detectado microfono.');
      return;
    }

    callbacks.onMicrophoneReady?.(microphone.label || 'Microfono detectado');
    this.recentFinals = [];
    this.shouldKeepListening = true;
    callbacks.onStatusChange?.('requesting-permission');
    this.createRecognition();
    this.safeStart();
  }

  async stop(): Promise<void> {
    this.shouldKeepListening = false;
    window.clearTimeout(this.restartTimer);
    this.callbacks?.onStatusChange?.('stopped');

    if (this.recognition) {
      this.recognition.onend = null;
      this.recognition.stop();
    }
  }

  private createRecognition(): void {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!Recognition) {
      return;
    }

    const recognition = new Recognition();
    recognition.lang = 'es-ES';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      this.callbacks?.onStatusChange?.('listening');
    };

    recognition.onresult = (event) => {
      let interimText = '';

      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const transcript = result[0]?.transcript?.trim() ?? '';

        if (!transcript) {
          continue;
        }

        if (result.isFinal) {
          const dedupedTranscript = this.getNewFinalText(transcript);

          if (dedupedTranscript) {
            this.callbacks?.onSegment(this.createSegment(dedupedTranscript, result[0]?.confidence));
          }
        } else {
          interimText = `${interimText} ${transcript}`.trim();
        }
      }

      this.callbacks?.onInterimText?.(interimText);
    };

    recognition.onerror = (event) => {
      if (event.error === 'no-speech' || event.error === 'audio-capture') {
        this.scheduleRestart();
        return;
      }

      if (event.error === 'network') {
        this.shouldKeepListening = false;
        this.callbacks?.onStatusChange?.('speech-provider-error');
        this.callbacks?.onError?.(
          'Microfono detectado, pero el servicio de transcripcion del navegador no responde. Para produccion conviene conectar Whisper u OpenAI Realtime.',
        );
        return;
      }

      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        this.shouldKeepListening = false;
        this.callbacks?.onStatusChange?.('error');
        this.callbacks?.onError?.('Permiso de microfono bloqueado. Activalo para esta pagina y vuelve a empezar.');
        return;
      }

      this.callbacks?.onError?.(event.message || `Error de reconocimiento: ${event.error}`);
    };

    recognition.onend = () => {
      if (this.shouldKeepListening) {
        this.scheduleRestart();
      }
    };

    this.recognition = recognition;
  }

  private scheduleRestart(): void {
    window.clearTimeout(this.restartTimer);
    this.restartTimer = window.setTimeout(() => this.safeStart(), 350);
  }

  private safeStart(): void {
    try {
      this.recognition?.start();
    } catch {
      this.scheduleRestart();
    }
  }

  private getNewFinalText(text: string): string | undefined {
    const normalized = normalizeTranscript(text);

    if (!normalized) {
      return undefined;
    }

    const now = Date.now();
    this.recentFinals = this.recentFinals.filter((item) => now - item.createdAt < 12_000);

    const last = this.recentFinals[this.recentFinals.length - 1];

    if (this.recentFinals.some((item) => item.normalized === normalized)) {
      return undefined;
    }

    if (last?.normalized && last.normalized.startsWith(normalized)) {
      return undefined;
    }

    if (last?.normalized && normalized.startsWith(`${last.normalized} `)) {
      const suffix = extractTokenSuffix(text, last.normalized);

      if (!suffix) {
        return undefined;
      }

      const suffixNormalized = normalizeTranscript(suffix);

      if (!suffixNormalized) {
        return undefined;
      }

      this.recentFinals.push({ normalized: suffixNormalized, createdAt: now });
      return suffix;
    }

    this.recentFinals.push({ normalized, createdAt: now });
    return text;
  }

  private createSegment(text: string, confidence?: number): SegmentoTranscripcion {
    const now = new Date().toISOString();

    return {
      id: crypto.randomUUID(),
      text,
      isFinal: true,
      startedAt: now,
      endedAt: now,
      confidence,
      source: 'browser',
    };
  }
}

function normalizeTranscript(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function extractTokenSuffix(originalText: string, previousNormalized: string): string {
  const originalTokens = originalText.trim().split(/\s+/);
  const normalizedTokens = normalizeTranscript(originalText).split(' ');
  const previousTokens = previousNormalized.split(' ');

  if (previousTokens.some((token, index) => normalizedTokens[index] !== token)) {
    return originalText;
  }

  return originalTokens.slice(previousTokens.length).join(' ').trim();
}
