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
          this.callbacks?.onSegment(this.createSegment(transcript, result[0]?.confidence));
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
