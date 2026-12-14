![Banner](banner.png)
> *Dual-screen live karaoke control room, real-time tab sync, and zero-backend YouTube search engine.*

[![Status](https://img.shields.io/badge/STATUS-ACTIVE-success?style=for-the-badge&logo=none)](https://github.com/Seneoo)
[![Platform](https://img.shields.io/badge/PLATFORM-WEB_APP-blue?style=for-the-badge&logo=html5&logoColor=white)](https://github.com/Seneoo)
[![Languages](https://img.shields.io/badge/LANGUAGES-VANILLA_JS-orange?style=for-the-badge)](https://github.com/Seneoo)
[![License](https://img.shields.io/badge/LICENSE-PROPRIETARY-red?style=for-the-badge)](https://github.com/Seneoo)

---

## 🌐 About This Project / Informazioni sul Progetto
- **[EN]:** SingTube is a local-first, dual-screen karaoke control room web application designed for live entertainers and hosts. Developed by Giuseppe Caldarola (Seneoo), it splits the workflow into an Admin Control Room and a dedicated Projector Screen synchronized in real time directly in the browser without any backend.

- **[IT]:** SingTube è una web application local-first pensata per la regia karaoke dal vivo su doppio schermo. Sviluppata da Giuseppe Caldarola (Seneoo), divide il flusso di lavoro tra una Regia Admin e una scheda Proiettore sincronizzate in tempo reale direttamente nel browser, senza bisogno di alcun server o backend.

---

## ⚡ Main Features / Funzionalità Principali
- **Dual-Screen Real-Time Sync / Sincronizzazione Dual-Screen in Tempo Reale:**
  - *[EN]:* Instant communication between the Admin panel and the Projection tab via `BroadcastChannel` with automatic `localStorage` fallback and live playback telemetry.
  - *[IT]:* Comunicazione istantanea tra il pannello Admin e la scheda Proiezione tramite `BroadcastChannel` con fallback automatico su `localStorage` e telemetria live della riproduzione.

- **Resilient 3-Tier YouTube Search / Motore di Ricerca YouTube a 3 Livelli:**
  - *[EN]:* Works out of the box with no API key required (via CORS proxy fallback, public instances, and direct URL parsing), plus optional support for a personal YouTube Data API v3 key.
  - *[IT]:* Funziona subito senza alcuna chiave API (tramite proxy CORS, istanze pubbliche e riconoscimento diretto dei link YouTube), con supporto opzionale per una chiave personale YouTube Data API v3.

- **Stage Control & Canvas Intro / Regia Palco e Sigla Animata:**
  - *[EN]:* Drag-and-drop playlist queue, exact timestamp seek (`MM:SS`), auto-next, subtitles toggle, standby screen cover, and an HTML5 Canvas opening theatre-curtain intro.
  - *[IT]:* Scaletta riordinabile con drag-and-drop, salto rapido al minutaggio (`MM:SS`), auto-next, gestione sottotitoli, modalità standby per oscurare il video e sigla introduttiva animata su HTML5 Canvas.

- **Persistent Anti-Spam & Guided Tooltips / Protezione Anti-Spam e Tooltip Guidati:**
  - *[EN]:* Built-in `localStorage` search rate limiter with escalating cooldowns and navbar countdown badge, paired with contextual tooltips on every control.
  - *[IT]:* Limitatore di richieste persistente su `localStorage` con penalità progressive e badge con conto alla rovescia nella navbar, affiancato da tooltip esplicativi su ogni comando.

- **Playback History & Bilingual UI / Cronologia con Ripresa e Interfaccia Bilingue:**
  - *[EN]:* Automatically saves played tracks and timestamps to resume songs where they left off, featuring instant IT/EN language switching and Dark/Light stage themes.
  - *[IT]:* Salva automaticamente i brani riprodotti e il minutaggio raggiunto per riprenderli dal punto esatto, con cambio istantaneo lingua IT/EN e temi palco Chiaro/Scuro.

---

## 🛠️ Tech Stack / Tecnologie Utilizzate
- **HTML5 & CSS3:** Semantic layout, CSS Grid/Flexbox, custom properties for Dark/Light themes, keyframe animations, and HTML5 2D Canvas.
- **JavaScript (ES6+):** Modular Vanilla JS (`app.js`, `searchEngine.global.js`, `rateLimiter.global.js`), `BroadcastChannel` API, `localStorage`/`sessionStorage`, and YouTube IFrame Player API.

---

## 🔗 Links & Contacts
[![Linktree](https://img.shields.io/badge/Linktree-38BDF8?style=for-the-badge&logo=linktree&logoColor=white)](https://linktr.ee/giuscald)
[![Instagram](https://img.shields.io/badge/Instagram-E4405F?style=for-the-badge&logo=instagram&logoColor=white)](https://www.instagram.com/gius.cald)
[![Revolut](https://img.shields.io/badge/Revolut-Donations-%230075EB?style=for-the-badge&logo=revolut&logoColor=white)](https://revolut.me/caldarola08)
