import type { TranscriptionCallbacks } from '../../types/escandallo';

export interface SpeechTranscriptionService {
  readonly providerName: string;
  readonly isSupported: boolean;
  start(callbacks: TranscriptionCallbacks): Promise<void>;
  stop(): Promise<void>;
}
