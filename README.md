# Recap 2026 · Plan 2027

Cuaderno interactivo en pareja para cerrar el 2026 y planificar metas, viajes, deseos y planes del 2027.

## Versión web (plantilla abierta para cualquier pareja)

Publicada automáticamente en GitHub Pages en cada push a `main`:
- URL: `https://gonzalovn93.github.io/plan-2027/`
- Todo se guarda localmente en el navegador de cada pareja (`localStorage`), con exportación directa a Notion / Markdown (`.md`) y respaldo completo en `.json`.

## Sincronización en vivo por Wi-Fi local (dos dispositivos en casa)

Para editar juntos en tiempo real desde laptop y celular en la misma red Wi-Fi sin cuentas en la nube:

```bash
npm install
npm run dev:wifi
```

En la barra superior aparece el indicador **Wi-Fi** con el link local (`http://192.168.x.x:5173`) para abrir en el segundo dispositivo. Los cambios se sincronizan en vivo y se guardan en `.local-plan-state.json` (ignorado por Git). Para previsualizar la plantilla limpia localmente sin tocar `.local-plan-state.json`, abre `http://localhost:5173/?template=1`.

## Build estático

```bash
npm run build
```
