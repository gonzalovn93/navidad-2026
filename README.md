# ✨ Recap 2026 · Plan 2027

**Abrir la app (GitHub Pages):** [https://gonzalovn93.github.io/plan-2027/](https://gonzalovn93.github.io/plan-2027/)

Cuaderno editorial interactivo en pareja para cerrar el 2026 con intención y diseñar metas, viajes, deseos y planes del 2027. Publicado como **plantilla abierta sin cuentas** en GitHub Pages y equipado con **sincronización en tiempo real por Wi-Fi local (LWW-CRDT)** para editar juntos desde laptop y celular en casa.

![Recap 2026 · Plan 2027 — Vista Recap 2026](./docs/showcase/recap-2026.png)

## Capturas de pantalla

<table>
  <tr>
    <td width="50%">
      <img src="./docs/showcase/welcome-envelope.png" alt="Sobre editorial de bienvenida" />
      <br /><sub><b>Sobre de Bienvenida</b> — Personalización de pareja y carta editorial</sub>
    </td>
    <td width="50%">
      <img src="./docs/showcase/metas-2027.png" alt="Tablero de Metas 2027" />
      <br /><sub><b>Metas 2027</b> — 6 categorías, prioridades Clave y filtros por responsable</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="./docs/showcase/ruleta-trivia.png" alt="Ruleta Canvas 2D y Trivia de pareja" />
      <br /><sub><b>Ruleta & Trivia</b> — Ruleta Canvas 2D editable con 4 mazos + trivia en pareja</sub>
    </td>
    <td width="50%">
      <img src="./docs/showcase/keepsake-studio.png" alt="Keepsake Studio — Láminas PNG y PDF editorial" />
      <br /><sub><b>Keepsake Studio</b> — Láminas PNG en formato Story (9:16) / Postal (4:5) y cuaderno PDF imprimible</sub>
    </td>
  </tr>
</table>

---

## Qué incluye (5 vistas guiadas + sobre de bienvenida)

| Sección | Qué puedes hacer |
| :--- | :--- |
| ✉️ **Sobre de Bienvenida** | Tarjeta editorial con sello interactivo para personalizar los nombres de la pareja y abrir el cuaderno (actualiza monogramas, títulos y etiquetas en toda la app). |
| ✨ **1. Recap 2026** | Premios del año (*Mejor viaje*, *Mejor comida*, *Momento más gracioso*, *Mayor orgullo*), línea de tiempo con momentos por mes y 3 reflexiones clave (*Agradecidos por*, *Aprendimos*, *Dejamos atrás*). |
| 🎯 **2. Metas 2027** | Tablero de objetivos en **6 categorías** (*Personal & Chamba*, *Salud*, *Relación*, *Familia*, *Social & Amigos*, *Finanzas*) con prioridad (`Clave`, `Importante`, `Ojalá`), trimestre (`Q1`–`Q4` / `Todo el año`), responsable, primer paso accionable y check de avance. |
| ✈️ **3. Viajes 2027** | Planificador de escapadas y viajes grandes por mes, duración, viajeros, presupuesto estimado en USD, estado (*Confirmado*, *En evaluación*, *Sueños*) y anclas mensuales para fechas especiales. |
| 🌟 **4. Deseos** | Frasco interactivo de estrellas con deseos clasificados por tema (*Amor*, *Viajes*, *Familia*, *Chamba*, *Salud*, *Depa & Hogar*, *Sueño loco*), posicionados visualmente en el cielo. |
| 🎡 **5. Ruleta & Trivia** | **Ruleta Canvas 2D** con física de giro, puntero animado y 4 mazos editables (*Película*, *Bebida & piqueo*, *Plan navideño*, *Pregunta profunda*) + **Trivia en pareja** con sesiones, marcadores y preguntas editables. |

### Experiencia editorial y ambiente

- **Modo Lectura vs. Modo Edición (`Ctrl/Cmd + E`):** Lectura limpia tipo revista para conversar sin ruido visual, o edición directa en vivo con auto-guardado instantáneo.
- **Plantilla abierta con datos de ejemplo:** Cualquier pareja puede probarla al instante y limpiar los ejemplos con un clic para empezar desde cero (`?template=1` abre una vista previa limpia sin tocar el estado local).
- **Motor visual y audio procedural (cero archivos multimedia externos):**
  - `snowCanvas.ts`: motor Canvas 2D de nieve suave, bokeh y **Modo Fogata** con frases de cierre de año.
  - `holidayAudio.ts`: sintetizador Web Audio con chimenea (ruido marrón + crepitar procedural) y campanillas suaves con control de volumen y silencio.
- **Exportación portable & Keepsake Studio:** Genera **tarjetas PNG estéticas listas para compartir** (`keepsakeCanvas.ts`), **PDF editorial imprimible** (`PrintableKeepsake.tsx`), **Markdown listo para Notion (`.md`)** o un **respaldo JSON completo (`.json`)**.

---

## Sincronización en vivo por Wi-Fi local (LWW-CRDT)

Para editar juntos desde 2 o 3 dispositivos en la misma red Wi-Fi sin crear cuentas ni subir datos privados a la nube:

```bash
npm install
npm run dev:wifi
```

Al levantar el servidor en LAN (`vite --host 0.0.0.0`), aparece el indicador **Wi-Fi** en la barra superior con la URL local (`http://192.168.x.x:5173`) lista para copiar o abrir desde el celular.

### Cómo funciona bajo el capó

- **Middleware LAN integrado en Vite (`vite-lan-sync.mjs`):** Detecta automáticamente la interfaz Wi-Fi local (filtrando adaptadores virtuales WSL/Docker/VPN), expone endpoints de lectura/escritura + **Server-Sent Events (SSE)** en tiempo real y persiste el estado en `.local-plan-state.json` (ignorado por Git) usando escritura atómica `.tmp → rename` con respaldo automático `.bak`.
- **Merge LWW-CRDT a prueba de conflictos (`src/utils/crdtMerge.ts`):** Implementa un *Last-Write-Wins Element-Set* con **tombstones** para borrados explícitos. Si ambos editan metas, viajes, momentos o deseos al mismo tiempo (o un teléfono vuelve tras suspenderse), ningún cambio local se sobrescribe ni se pierde.
- **Cola de reintentos *single-flight* (`src/utils/lanSync.ts`):** Serializa envíos, muestra estado de guardado en vivo y reconcilia automáticamente al reconectar.

---

## Stack técnico y estructura

- **Frontend:** React 19, TypeScript 5.7, Vite 6, CSS editorial personalizado (sin librerías UI pesadas).
- **Persistencia:** `localStorage` en GitHub Pages + LWW-CRDT LAN sync en desarrollo local.
- **Despliegue:** GitHub Actions (`.github/workflows/deploy.yml`) publica automáticamente en GitHub Pages en cada push a `main`.

```text
src/
  App.tsx                      ← navegación de 5 vistas, modo lectura/edición, ambiente y autosave
  types/plan.ts                ← modelos tipados (Recap, Goals, Trips, Wishes, Ruleta, Trivia)
  data/defaultData.ts          ← plantilla inicial, nombres personalizables y utilidades de muestra
  components/
    WelcomeEnvelope.tsx        ← sobre editorial de bienvenida y personalización de pareja
    Recap2026View.tsx          ← premios, momentos por mes y reflexiones del año
    Goals2027View.tsx          ← metas 2027 por categoría, prioridad y trimestre
    Trips2027View.tsx          ← viajes 2027, presupuesto y anclas mensuales
    WishesJarView.tsx          ← frasco de deseos y estrellas
    GamesView.tsx              ← ruleta Canvas 2D editable y trivia en pareja
    ExportModal.tsx            ← Keepsake Studio (PNG), PDF editorial, Notion/Markdown (.md) y JSON
    PrintableKeepsake.tsx      ← vista editorial imprimible lista para exportar a PDF
  engine/
    snowCanvas.ts              ← nieve, bokeh y modo fogata en Canvas 2D
    holidayAudio.ts            ← chimenea y campanillas procedurales con Web Audio API
  utils/
    crdtMerge.ts               ← merge LWW-CRDT simétrico con tombstones
    lanSync.ts                 ← cliente SSE + cola single-flight y estado de sincronización
    keepsakeCanvas.ts          ← generador Canvas 2D de tarjetas PNG estéticas
    exportMarkdown.ts          ← generador Markdown y parser/validador de backups JSON
vite-lan-sync.mjs              ← servidor LAN en Vite con SSE y guardado atómico en disco
```

---

## Comandos locales

```bash
npm install
npm run dev          # desarrollo local (http://localhost:5173)
npm run dev:wifi     # servidor LAN con sincronización Wi-Fi en vivo entre dispositivos
npm run typecheck    # verificación estricta de TypeScript
npm run build        # typecheck + build estático en dist/
```
