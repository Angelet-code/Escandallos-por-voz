import type { SegmentoTranscripcion, TranscriptionCallbacks } from '../../types/escandallo';
import type { SpeechTranscriptionService } from './SpeechTranscriptionService';

const DEMO_SEGMENTS = [
  'Veinte gramos de pollo',
  'cincuenta gramos de patata',
  'un chorrito de aceite',
  'sal al gusto',
  'finalizar escandallo',
];

export class MockSpeechTranscriptionService implements SpeechTranscriptionService {
  readonly providerName = 'Mock de transcripción';
  readonly isSupported = true;

  private callbacks?: TranscriptionCallbacks;
  private timers: number[] = [];

  async start(callbacks: TranscriptionCallbacks): Promise<void> {
    this.callbacks = callbacks;
    callbacks.onMicrophoneReady?.('Simulador de microfono');
    callbacks.onStatusChange?.('listening');

    DEMO_SEGMENTS.forEach((text, index) => {
      const timer = window.setTimeout(() => callbacks.onSegment(this.createSegment(text)), 1200 * (index + 1));
      this.timers.push(timer);
    });
  }

  async stop(): Promise<void> {
    this.timers.forEach((timer) => window.clearTimeout(timer));
    this.timers = [];
    this.callbacks?.onStatusChange?.('stopped');
  }

  private createSegment(text: string): SegmentoTranscripcion {
    const now = new Date().toISOString();

    return {
      id: crypto.randomUUID(),
      text,
      isFinal: true,
      startedAt: now,
      endedAt: now,
      confidence: 1,
      source: 'mock',
    };
  }
}
