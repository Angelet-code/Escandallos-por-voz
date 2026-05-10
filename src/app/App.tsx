import { useMemo, useState } from 'react';
import { CleanEstimateTable } from '../components/CleanEstimateTable/CleanEstimateTable';
import { ListeningScreen } from '../components/ListeningScreen/ListeningScreen';
import { StartScreen } from '../components/StartScreen/StartScreen';
import { TranscriptReview } from '../components/TranscriptReview/TranscriptReview';
import { ExcelExportService } from '../services/export/ExcelExportService';
import { EscandalloParser } from '../services/parser/EscandalloParser';
import { BrowserSpeechTranscriptionService } from '../services/speech/BrowserSpeechTranscriptionService';
import { MockSpeechTranscriptionService } from '../services/speech/MockSpeechTranscriptionService';
import type { Escandallo, EstadoGrabacion, SegmentoTranscripcion } from '../types/escandallo';
import { containsFinishCommand } from '../utils/commandDetection';

type Screen = 'start' | 'listening' | 'review' | 'clean';

export function App() {
  const parser = useMemo(() => new EscandalloParser(), []);
  const exporter = useMemo(() => new ExcelExportService(), []);
  const [speechService] = useState(createSpeechService);

  function createSpeechService() {
    const browserService = new BrowserSpeechTranscriptionService();

    return browserService.isSupported ? browserService : new MockSpeechTranscriptionService();
  }

  const [screen, setScreen] = useState<Screen>('start');
  const [segments, setSegments] = useState<SegmentoTranscripcion[]>([]);
  const [interimText, setInterimText] = useState('');
  const [recordingStatus, setRecordingStatus] = useState<EstadoGrabacion>('idle');
  const [errorMessage, setErrorMessage] = useState<string>();
  const [microphoneLabel, setMicrophoneLabel] = useState<string>();
  const [escandallo, setEscandallo] = useState<Escandallo>();
  const [copyStatus, setCopyStatus] = useState<string>();

  const startEscandallo = async () => {
    setSegments([]);
    setInterimText('');
    setErrorMessage(undefined);
    setMicrophoneLabel(undefined);
    setEscandallo(undefined);
    setCopyStatus(undefined);
    setScreen('listening');

    await speechService.start({
      onSegment: handleSegment,
      onInterimText: setInterimText,
      onMicrophoneReady: setMicrophoneLabel,
      onStatusChange: setRecordingStatus,
      onError: setErrorMessage,
    });
  };

  const handleSegment = (segment: SegmentoTranscripcion) => {
    setSegments((current) => {
      const updated = [...current, segment];

      if (containsFinishCommand(segment.text)) {
        window.setTimeout(() => finishRecording(updated), 0);
      }

      return updated;
    });
  };

  const finishRecording = async (forcedSegments = segments) => {
    setRecordingStatus('finishing');
    await speechService.stop();
    setInterimText('');
    setSegments(forcedSegments);
    setScreen('review');
  };

  const buildCleanEscandallo = () => {
    const rawTranscript = segments.map((segment) => segment.text).join(' ');
    const now = new Date().toISOString();
    const cleanEscandallo: Escandallo = {
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
      rawTranscript,
      segmentos: segments,
      ingredientes: parser.parseSegments(segments),
    };

    setEscandallo(cleanEscandallo);
    setScreen('clean');
  };

  const reset = () => {
    setSegments([]);
    setInterimText('');
    setRecordingStatus('idle');
    setErrorMessage(undefined);
    setMicrophoneLabel(undefined);
    setEscandallo(undefined);
    setCopyStatus(undefined);
    setScreen('start');
  };

  const copyTable = async () => {
    if (!escandallo) {
      return;
    }

    const header = 'Ingrediente\tCantidad\tUnidad\tComentarios';
    const rows = escandallo.ingredientes.map((row) =>
      [row.ingrediente, row.cantidad ?? '', row.unidad ?? '', row.comentarios].join('\t'),
    );

    await navigator.clipboard.writeText([header, ...rows].join('\n'));
    setCopyStatus('Copiado');
    window.setTimeout(() => setCopyStatus(undefined), 1600);
  };

  const exportExcel = async () => {
    if (!escandallo) {
      return;
    }

    try {
      await exporter.export(escandallo);
    } catch (error) {
      setCopyStatus(error instanceof Error ? error.message : 'Exportacion no disponible');
      window.setTimeout(() => setCopyStatus(undefined), 2200);
    }
  };

  if (screen === 'start') {
    return <StartScreen onStart={startEscandallo} />;
  }

  if (screen === 'listening') {
    return (
      <ListeningScreen
        segmentos={segments}
        interimText={interimText}
        status={recordingStatus}
        providerName={speechService.providerName}
        microphoneLabel={microphoneLabel}
        errorMessage={errorMessage}
      />
    );
  }

  if (screen === 'review') {
    return <TranscriptReview segmentos={segments} onClean={buildCleanEscandallo} />;
  }

  return escandallo ? (
    <CleanEstimateTable
      escandallo={escandallo}
      copyStatus={copyStatus}
      onNew={reset}
      onCopy={copyTable}
      onExportExcel={exportExcel}
    />
  ) : (
    <StartScreen onStart={startEscandallo} />
  );
}
