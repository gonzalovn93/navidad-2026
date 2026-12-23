# Navidad 2026 · Plan 2027 (Gonza & Anita)

Cuaderno interactivo de cierre de año y planificación para el 2027.

## Modo 1: GitHub Pages (una pantalla o cualquier dispositivo)

La app se publica automáticamente en GitHub Pages en cada push a `main` mediante `.github/workflows/deploy.yml`:
- URL: `https://gonzalovn93.github.io/navidad-2026/`
- Guardado automático en `localStorage` + exportación a Notion/GitHub (`.md` y `.json`).

## Modo 2: Sincronización en vivo por Wi-Fi local (dos dispositivos a la vez)

Para editar juntos desde la Surface Pro y el celular en el mismo Wi-Fi del depa (sin cuentas en la nube):

```bash
npm install
npm run dev:wifi
```

En la barra superior aparecerá el botón **📶 Wi-Fi** con el link local (`http://192.168.x.x:5173`) para abrir en el segundo dispositivo. Todos los cambios (metas, viajes, deseos y Trivia privada) se sincronizan en tiempo real y se guardan en `.local-plan-state.json` (ignorado por Git).

## Build estático

```bash
npm run build
```
