import { Mic } from 'lucide-react';

interface StartScreenProps {
  onStart: () => void;
}

export function StartScreen({ onStart }: StartScreenProps) {
  return (
    <main className="screen start-screen">
      <section className="start-panel" aria-labelledby="start-title">
        <p className="app-kicker">Escandallos por voz</p>
        <h1 id="start-title">Empezar escandallo</h1>
        <button className="primary-action" type="button" onClick={onStart}>
          <Mic aria-hidden="true" size={34} />
          <span>Empezar</span>
        </button>
      </section>
    </main>
  );
}
