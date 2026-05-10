import { Mic } from 'lucide-react';
import type { EstadoGrabacion, SegmentoTranscripcion } from '../../types/escandallo';

interface ListeningScreenProps {
  segmentos: SegmentoTranscripcion[];
  interimText: string;
  status: EstadoGrabacion;
  providerName: string;
  microphoneLabel?: string;
  errorMessage?: string;
}

export function ListeningScreen({
  segmentos,
  interimText,
  status,
  providerName,
  microphoneLabel,
  errorMessage,
}: ListeningScreenProps) {
  const transcript = segmentos.map((segment) => segment.text).join(' ');
  const statusText =
    status === 'checking-microphone'
      ? 'Detectando micro'
      : status === 'listening'
        ? 'Escuchando'
        : status === 'speech-provider-error'
          ? 'Transcripcion no disponible'
          : status === 'error'
            ? 'Micro no disponible'
            : 'Preparando micro';

  return (
    <main className="screen listening-screen">
      <header className="listening-header">
        <div className="pulse" aria-hidden="true">
          <Mic size={30} />
        </div>
        <div>
          <p className="status-label">{statusText}</p>
          <p className="provider-label">{microphoneLabel ? `${microphoneLabel} - ${providerName}` : providerName}</p>
        </div>
      </header>

      {errorMessage && <p className="inline-error">{errorMessage}</p>}

      <section className="transcript-live" aria-live="polite" aria-label="Transcripcion en bruto">
        {transcript || interimText ? (
          <>
            <p>{transcript}</p>
            {interimText && <p className="interim">{interimText}</p>}
          </>
        ) : (
          <p className="empty-state">Habla mientras pesas ingredientes.</p>
        )}
      </section>

      <div className="voice-command-hint">Di "Finalizar escandallo" para terminar.</div>
    </main>
  );
}
