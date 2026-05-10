# Escandallos por voz

MVP mobile-first para crear escandallos de cocina hablando mientras se pesan ingredientes.

## Flujo implementado

- Pantalla inicial con un unico boton grande.
- Comprobacion explicita de microfono antes de iniciar la transcripcion.
- Transcripcion gratuita con Web Speech API del navegador, compatible principalmente con Chrome.
- La sesion no termina por silencio: si el navegador corta la escucha, el servicio intenta reiniciarla mientras la sesion siga activa.
- Finalizacion automatica al detectar variantes de `Finalizar escandallo`.
- Revision de transcripcion en bruto.
- Limpieza basica a tabla: ingrediente, cantidad, unidad y comentarios.
- Copia de tabla en formato TSV compatible con hojas de calculo.
- Servicio placeholder para futura exportacion a `.xlsx`.

## Arquitectura

```txt
src/
  app/
    App.tsx
    styles.css
  components/
    StartScreen/
    ListeningScreen/
    TranscriptReview/
    CleanEstimateTable/
  services/
    audio/
      MicrophoneService.ts
    speech/
      SpeechTranscriptionService.ts
      BrowserSpeechTranscriptionService.ts
      MockSpeechTranscriptionService.ts
    parser/
      EscandalloParser.ts
    export/
      ExcelExportService.ts
  types/
    escandallo.ts
  utils/
    commandDetection.ts
    units.ts
```

## Ejecutar

```bash
npm install
npm run dev -- --port 5174
```

Abre:

```txt
http://localhost:5174
```

## Publicar en GitHub Pages

El proyecto incluye el workflow `.github/workflows/pages.yml`.

1. Sube el codigo a GitHub.
2. Entra en el repositorio en GitHub.
3. Ve a `Settings` -> `Pages`.
4. En `Build and deployment`, selecciona `GitHub Actions`.
5. Ve a `Actions` y ejecuta o espera el workflow `Deploy GitHub Pages`.

La URL final sera:

```txt
https://angelet-code.github.io/Escandallos-por-voz/
```

## Voz

El proveedor principal actual es `BrowserSpeechTranscriptionService`, basado en Web Speech API. No necesita claves ni APIs propias.

En Chrome puede usar el servicio de reconocimiento del propio navegador. Si aparece `network`, significa que ese servicio gratuito del navegador no esta disponible en ese entorno concreto. El codigo mantiene la capa de transcripcion separada para sustituirla mas adelante por OpenAI Realtime, Whisper u otro proveedor cuando toque.

## Build

```bash
npm run build
npm run preview
```

## PWA

El proyecto ya incluye:

- `public/manifest.webmanifest`
- `public/sw.js`
- iconos SVG base
- registro del service worker en build de produccion

Para una PWA publica conviene servirla por HTTPS y sustituir los iconos por arte final.

## Puntos preparados para crecer

- `BrowserSpeechTranscriptionService`: proveedor gratuito actual con Web Speech API.
- `MockSpeechTranscriptionService`: fallback para demo si el navegador no soporta voz.
- `MicrophoneService`: deteccion y permisos de entrada de audio, aislado de la UI.
- `EscandalloParser`: punto para conectar limpieza con IA y reglas de unidades/mermas.
- `ExcelExportService`: punto para generar `.xlsx` con plantilla.
- `types/escandallo.ts`: modelos base para historico, proveedores, precios, mermas y equivalencias.
