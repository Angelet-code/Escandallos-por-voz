export interface MicrophoneCheckResult {
  available: boolean;
  label?: string;
  errorMessage?: string;
}

export class MicrophoneService {
  async checkAvailability(): Promise<MicrophoneCheckResult> {
    if (!navigator.mediaDevices?.getUserMedia) {
      return {
        available: false,
        errorMessage: 'Este navegador no permite acceder al microfono.',
      };
    }

    let stream: MediaStream | undefined;

    try {
      // TODO: reutilizar este punto cuando integremos una API de voz que necesite el stream crudo.
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      const devices = await navigator.mediaDevices.enumerateDevices();
      const audioInput = devices.find((device) => device.kind === 'audioinput');

      return {
        available: true,
        label: audioInput?.label || 'Microfono disponible',
      };
    } catch (error) {
      return {
        available: false,
        errorMessage: this.getErrorMessage(error),
      };
    } finally {
      stream?.getTracks().forEach((track) => track.stop());
    }
  }

  private getErrorMessage(error: unknown): string {
    if (!(error instanceof DOMException)) {
      return 'No se pudo comprobar el microfono.';
    }

    if (error.name === 'NotAllowedError' || error.name === 'SecurityError') {
      return 'Permiso de microfono bloqueado. Activalo para esta pagina y vuelve a empezar.';
    }

    if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
      return 'No se ha detectado ningun microfono en este dispositivo.';
    }

    if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
      return 'El microfono esta ocupado por otra aplicacion.';
    }

    return `No se pudo activar el microfono: ${error.name}.`;
  }
}
