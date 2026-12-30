# ClipGlass Studio

Editor web de clips virales con IA inspirado en **OpusClip (`es-es`)** con estética **Apple Liquid Glass (efecto cristal de iPhone)**.

- **Sin créditos** — uso infinito.
- **Sin marca de agua** — exportación real `.mp4` con **FFmpeg**.
- **Subtítulos dinámicos estilo Opus** (6 estilos):
  - Palabra en espera: degradado **blanco** (`#FFFFFF` → `#DCE7F3`)
  - Palabra actual (hablando): degradado **verde** (`#BBF7D0` → `#4ADE80` → `#16A34A`)
  - Palabra anterior: degradado **amarillo** (`#FEF9C3` → `#FDE047` → `#EAB308`)
- **Quitar silencios automático** con `ffmpeg -af silencedetect`.
- **Editor IA post-clip** en español: pide B-Roll, motion graphics, cambios de subtítulos, zooms y efectos de sonido en lenguaje natural.
- **Biblioteca integrada de 18 sonidos WAV** (*Whoosh*, *Swoosh*, *Pop*, *Ding*, *Bass Drop*, *Riser*, *Cristal iPhone*, *Glitch*, etc.) listos para mezclar en el `.mp4`.

## Despliegue gratis (sin tarjeta)

Este repositorio incluye un `Dockerfile` listo con **Node.js 22 + FFmpeg + fuentes para subtítulos ASS** y la aplicación ya compilada en `dist/`.

### Opción 1: Hugging Face Spaces (Docker · Gratis)
1. Crea un nuevo Space en [huggingface.co/spaces](https://huggingface.co/spaces) eligiendo **SDK: Docker**.
2. Sube el contenido de este repo (o conéctalo con Git) y define la variable `PORT=7860` (o usa `8080` en el puerto del Space).

### Opción 2: Ejecutar en tu PC (Windows / Mac / Linux)

**Con Node.js + FFmpeg:**
```bash
npm install
npm run build
node server/index.js
```
Abre `http://localhost:3001` en tu navegador.

**Con Docker:**
```bash
docker build -t clipglass-studio .
docker run -p 8080:8080 clipglass-studio
```
Abre `http://localhost:8080` en tu navegador.
