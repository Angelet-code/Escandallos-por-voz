import { ArrowRight } from 'lucide-react';
import type { SegmentoTranscripcion } from '../../types/escandallo';

interface TranscriptReviewProps {
  segmentos: SegmentoTranscripcion[];
  onClean: () => void;
}

export function TranscriptReview({ segmentos, onClean }: TranscriptReviewProps) {
  const transcript = segmentos.map((segment) => segment.text).join('\n');

  return (
    <main className="screen review-screen">
      <header className="compact-header">
        <h1>Transcripción</h1>
      </header>

      <section className="transcript-box" aria-label="Transcripcion completa">
        <pre>{transcript || 'No se ha recibido transcripcion.'}</pre>
      </section>

      <button className="primary-action" type="button" onClick={onClean} disabled={!segmentos.length}>
        <span>Pasar a limpio</span>
        <ArrowRight aria-hidden="true" size={30} />
      </button>
    </main>
  );
}
