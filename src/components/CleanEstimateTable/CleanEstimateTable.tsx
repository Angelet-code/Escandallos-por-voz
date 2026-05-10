import { Clipboard, FileSpreadsheet, Plus } from 'lucide-react';
import type { Escandallo } from '../../types/escandallo';

interface CleanEstimateTableProps {
  escandallo: Escandallo;
  copyStatus?: string;
  onNew: () => void;
  onCopy: () => void;
  onExportExcel: () => void;
}

export function CleanEstimateTable({ escandallo, copyStatus, onNew, onCopy, onExportExcel }: CleanEstimateTableProps) {
  return (
    <main className="screen clean-screen">
      <header className="compact-header">
        <h1>Escandallo limpio</h1>
      </header>

      <section className="table-wrap" aria-label="Tabla de escandallo">
        <table>
          <thead>
            <tr>
              <th>Ingrediente</th>
              <th>Cantidad</th>
              <th>Unidad</th>
              <th>Comentarios</th>
            </tr>
          </thead>
          <tbody>
            {escandallo.ingredientes.map((row) => (
              <tr key={row.id}>
                <td>{row.ingrediente}</td>
                <td>{row.cantidad ?? ''}</td>
                <td>{row.unidad ?? ''}</td>
                <td>{row.comentarios}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="original-transcript" aria-label="Transcripcion original">
        <h2>Original</h2>
        <p>{escandallo.rawTranscript}</p>
      </section>

      <div className="action-stack">
        <button className="primary-action compact" type="button" onClick={onNew}>
          <Plus aria-hidden="true" size={28} />
          <span>Nuevo escandallo</span>
        </button>
        <button className="secondary-action" type="button" onClick={onCopy}>
          <Clipboard aria-hidden="true" size={26} />
          <span>{copyStatus || 'Copiar tabla'}</span>
        </button>
        <button className="secondary-action disabled" type="button" onClick={onExportExcel} aria-disabled="true">
          <FileSpreadsheet aria-hidden="true" size={26} />
          <span>Exportar a Excel</span>
        </button>
      </div>
    </main>
  );
}
