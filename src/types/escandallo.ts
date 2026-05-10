export type EstadoGrabacion =
  | 'idle'
  | 'checking-microphone'
  | 'requesting-permission'
  | 'listening'
  | 'speech-provider-error'
  | 'finishing'
  | 'stopped'
  | 'error';

export interface SegmentoTranscripcion {
  id: string;
  text: string;
  isFinal: boolean;
  startedAt: string;
  endedAt?: string;
  confidence?: number;
  source: 'browser' | 'mock' | 'api';
}

export interface IngredienteEscandallo {
  id: string;
  ingrediente: string;
  cantidad?: number;
  unidad?: string;
  comentarios: string;
  originalText: string;
  confidence: 'alta' | 'media' | 'baja';
}

export interface Escandallo {
  id: string;
  createdAt: string;
  updatedAt: string;
  rawTranscript: string;
  segmentos: SegmentoTranscripcion[];
  ingredientes: IngredienteEscandallo[];
}

export interface TranscriptionCallbacks {
  onSegment: (segment: SegmentoTranscripcion) => void;
  onInterimText?: (text: string) => void;
  onMicrophoneReady?: (label: string) => void;
  onStatusChange?: (status: EstadoGrabacion) => void;
  onError?: (message: string) => void;
}
