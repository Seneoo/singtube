const searchModule = window.SingTubeSearch || null;
const antiSpamModule = window.SingTubeAntiSpam || null;
const YouTubeSearchManager = typeof searchModule?.YouTubeSearchManager === 'function' ? searchModule.YouTubeSearchManager : null;
const RateLimiter = typeof antiSpamModule?.RateLimiter === 'function' ? antiSpamModule.RateLimiter : null;
const fallbackExtractVideoId = value => {
  const input = String(value || '').trim();
  try {
    const url = new URL(input);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();
    let id = null;
    if (host === 'youtu.be') id = url.pathname.split('/').filter(Boolean)[0];
    else if (['youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtube-nocookie.com'].includes(host)) id = url.searchParams.get('v') || url.pathname.match(/^\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})/)?.[1];
    return /^[A-Za-z0-9_-]{11}$/.test(id || '') ? id : null;
  } catch {
    const match = input.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?.*?v=|embed\/|shorts\/|live\/))([A-Za-z0-9_-]{11})/i);
    return match?.[1] || null;
  }
};
const extractYouTubeVideoId = typeof searchModule?.extractYouTubeVideoId === 'function' ? searchModule.extractYouTubeVideoId : fallbackExtractVideoId;

const $ = (selector, root = document) => root?.querySelector?.(selector) || null;
const $$ = (selector, root = document) => root?.querySelectorAll ? [...root.querySelectorAll(selector)] : [];
const on = (selector, eventName, handler, options) => { const node = $(selector); if (node?.addEventListener) node.addEventListener(eventName, handler, options); return node; };
const storageGet = key => { try { return window.localStorage?.getItem(key) ?? null; } catch { return null; } };
const storageSet = (key, value) => { try { window.localStorage?.setItem(key, String(value)); return true; } catch { return false; } };
const storageRemove = key => { try { window.localStorage?.removeItem(key); } catch {} };
class UnavailableSearchManager {
  getState() { return { hasApiKey: false, useOfficialApi: false, apiKeyValidated: false, source: null }; }
  async initialize() { return this.getState(); }
  async search(query) { const id = extractYouTubeVideoId(query); if (id) { const result = { id, title: `YouTube · ${id}`, thumbnail: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`, duration: null, channel: 'YouTube', direct: true }; return { query, results: [result], source: { type: 'direct-link', label: 'YouTube link diretto' }, fromCache: false, direct: true }; } throw new Error('Il modulo di ricerca non è stato caricato. Ricarica la pagina; i controlli Admin e la proiezione restano disponibili.'); }
  async setApiKey() { throw new Error('Il modulo di ricerca non è disponibile.'); }
  async setOfficialApiEnabled() { throw new Error('Il modulo di ricerca non è disponibile.'); }
  clearApiKey() { return this.getState(); }
}
const APP_KEYS = {
  theme: 'singtube_theme', language: 'singtube_language', queue: 'singtube_queue_v1',
  history: 'singtube_history_v1', liveState: 'singtube_live_state_v1', bus: 'singtube_bus_v1',
  tooltips: 'singtube_admin_tooltips_enabled_v1', mobileNotice: 'singtube_mobile_notice_dismissed',
  singers: 'singtube_singer_options_v1', singerEnabled: 'singtube_singer_feature_enabled_v1'
};
const YT_IFRAME_API = 'https://www.youtube.com/iframe_api';
const MAX_QUEUE_ITEMS = 50;
const MAX_SINGER_OPTIONS = 40;
const SOCIAL_LINKS = {
  github: 'https://github.com/Seneoo',
  instagram: 'https://instagram.com/gius.cald',
  repository: 'https://seneoo.github.io/SingTube/',
  revolut: 'https://revolut.me/caldarola08'
};

const I18N = {
  it: {
    controlRoom:'CONTROL ROOM',adminTitle:'La tua serata, sotto controllo.',adminSubtitle:'La regia per le tue serate karaoke: cerca le basi, prepara la scaletta e manda i video sul secondo schermo, tutto da un unico pannello.',adminSession:'Sessione Admin',themeTooltip:'Cambia tema',tooltipsToggleLabel:'Attiva/Disattiva suggerimenti',queueTotalDuration:'Durata totale scaletta',switchToLight:'Passa al tema chiaro',switchToDark:'Passa al tema scuro',clearQueueTooltip:'Svuota coda',skipBackTooltip:'Indietro 10 secondi',skipForwardTooltip:'Avanti 10 secondi',skipTrackTooltip:'Brano successivo',muteTooltip:'Attiva/disattiva audio',copyProjectorTooltip:'Copia link proiettore',clearHistoryTooltip:'Svuota cronologia',seekTooltip:'Posizione del brano',volumeTooltip:'Volume',ideaLabel:"L'IDEA",syncLabel:'LA SINCRONIA',searchLabel:'LA RICERCA',musicLibrary:'MUSIC LIBRARY',searchMusic:'Cerca una canzone',searchPlaceholder:'Artista, titolo o canzone...',searchButton:'Cerca',sourceWaiting:'Sorgente: in attesa',sourceUnavailable:'Sorgente non disponibile',karaokeHint:'Aggiungiamo “karaoke” automaticamente',searching:'Ricerca in corso…',searchEmptyTitle:'Il palco è tuo.',searchEmptyText:'Cerca il primo brano per iniziare a preparare la serata.',adviceText:'Sul PC del proiettore, un ad blocker o YouTube Premium può ridurre le interruzioni pubblicitarie.',expertMode:'Modalità Esperto: usa la tua API Key',expertSubheading:'Ricerca ufficiale YouTube, con la tua quota personale',whatIsApi:'Cos\'è un\'API?',apiExplanation:'È un collegamento diretto a YouTube che permette a SingTube di chiedere i risultati al servizio ufficiale. La tua chiave usa la tua quota e in genere offre risposte più affidabili rispetto ai server pubblici alternativi.',expertDescription:'Consigliata per una ricerca più stabile. La chiave resta salvata nel browser di questo dispositivo.',apiKeyPlaceholder:'YouTube Data API v3 Key',verifySave:'Verifica e salva',useOfficialApi:'Usa API Ufficiale',noApiKey:'Nessuna chiave configurata',removeKey:'Rimuovi',playlist:'PLAYLIST',upNext:'Prossime canzoni',queueEmpty:'La scaletta è vuota. Aggiungi i brani dai risultati di ricerca.',dragHint:'Trascina i brani per cambiare l\'ordine',playNext:'Riproduci prossimo',liveControl:'LIVE CONTROL',projectorControl:'Regia Proiettore',projectorOffline:'Non connesso',projectorOnline:'Connesso',openProjection:'Apri proiezione',startPresentation:'Avvia presentazione',stopPresentation:'Ferma presentazione',presentationStopped:'Presentazione fermata.',flagToEnglish:'Passa alla lingua inglese',flagToItalian:'Passa alla lingua italiana',hideVideo:'Nascondi video',showVideo:'Mostra video',closeProjection:'Chiudi proiezione',nowPlaying:'IN RIPRODUZIONE',nothingPlaying:'Nessun brano in riproduzione',waitingTrack:'In attesa del prossimo brano',jumpTo:'Vai a',go:'Vai',autoNext:'Auto-Next',subtitles:'Sottotitoli',playerWaiting:'Controlli pronti',sessionTools:'SESSION TOOLS',quickTools:'Strumenti rapidi',secondScreen:'Secondo schermo',secondScreenDesc:'Apri la proiezione su un monitor dedicato.',liveSetup:'Setup live',liveSetupDesc:'Usa due finestre affiancate per la regia.',recentlyPlayed:'RECENTLY PLAYED',history:'Cronologia',filterHistory:'Filtra brani',behindScenes:'BEHIND THE SCENES',editorialTitle:'Una regia semplice.<br><em>Una serata senza pensieri.</em>',editorialLead:'SingTube nasce per togliere attrito al lavoro dell\'animatore: le richieste restano ordinate, il pubblico vede solo ciò che deve vedere e la regia rimane nelle tue mani.',originTitle:'Nato dietro le quinte',originText:'Durante una serata karaoke, l\'animatore non dovrebbe perdere tempo a trascinare finestre, cercare richieste sparse o rincorrere la prossima base. SingTube mette ricerca, scaletta e comandi in una sola regia, lasciando al proiettore il compito di mostrare il video.',syncTitle:'Due schede, una sola regia',syncText:'Admin e Proiezione comunicano tramite BroadcastChannel. Le modifiche vengono condivise in tempo reale tra le schede dello stesso browser; localStorage mantiene una copia dello stato e offre un canale di ripiego per i browser compatibili.',searchTechTitle:'Ricerca resiliente',searchTechText:'Senza chiave personale, SingTube prova i proxy CORS verso i risultati YouTube e poi alcuni endpoint pubblici Invidious/Piped. I servizi esterni possono essere limitati o non disponibili; una API Key personale resta la sorgente più controllabile.',footerDescription:'Una regia karaoke pensata per chi tiene vivo il palco.',starGithub:'Star su GitHub',donate:'Sostieni il progetto',privacyApi:'Info Privacy & Uso API',byAuthor:'By Giuseppe Caldarola',standbyCaption:'IL PALCO È PRONTO. LA VOCE È TUA.',liveOnStage:'LIVE ON STAGE',closeIntro:'Chiudi sigla',mobileTitle:'SingTube su mobile',mobileText:'Stai visualizzando SingTube da mobile: il sito è consultabile, ma è progettato per PC con doppio schermo per gestire la regia e proiettare i video.',understood:'Ho capito',resultAdd:'Aggiungi alla coda',resultPlay:'Riproduci ora',queuePlay:'Riproduci',queueRemove:'Rimuovi',queueAdded:'Brano aggiunto alla scaletta.',queueRemoved:'Brano rimosso dalla scaletta.',searchNoResults:'Nessun risultato valido per questa ricerca.',searchError:'La ricerca non è riuscita. Riprova tra poco.',apiSaved:'API Key verificata e salvata.',apiRemoved:'API Key rimossa.',apiKeyEmpty:'Inserisci una API Key prima di salvarla.',apiToggleMissing:'Salva prima una API Key valida.',apiLabelActive:'Chiave configurata · API ufficiale attiva',apiLabelInactive:'Chiave configurata · modalità gratuita attiva',apiLabelNone:'Nessuna chiave configurata',confirmTitle:'Conferma operazione',confirmReplace:'Interrompere il brano attuale e avviare quello selezionato?',confirmClearQueue:'Vuoi svuotare tutta la scaletta?',confirmClearHistory:'Vuoi cancellare tutta la cronologia?',confirmCloseProjector:'Vuoi chiudere la scheda Proiezione?',confirmStartPresentation:'Avviare la sigla sulla scheda Proiezione?',confirm:'Conferma',cancel:'Annulla',cancelled:'Operazione annullata.',queueCleared:'Scaletta svuotata.',historyCleared:'Cronologia cancellata.',projectorClosed:'Comando di chiusura inviato.',projectorLinkCopied:'Link del proiettore copiato.',projectorNotOpen:'Apri prima la scheda Proiezione.',jumpInvalid:'Inserisci un tempo valido nel formato MM:SS.',jumpTooFar:'Il tempo supera la durata effettiva del video.',seekApplied:'Posizione aggiornata.',resumeTitle:'Riprendi dalla cronologia',resumeFrom:'Riprendi da',restartFrom:'Ricomincia dall\'inizio',playedAt:'Riprodotto',historyResumeHint:'Scegli da dove ripartire. Il minutaggio viene salvato automaticamente durante la riproduzione.',mobileDismissed:'Avviso mobile chiuso.',privacyTitle:'Privacy & utilizzo delle API',privacyBody:'<p><strong>SingTube lavora in modalità local-first.</strong> Coda, cronologia, preferenze, lingua, tema e API Key personale sono conservati nel localStorage del browser. La cache temporanea delle ricerche è conservata nel sessionStorage.</p><p><strong>Richieste di ricerca:</strong> con la chiave personale le query vengono inviate a YouTube Data API v3. Senza chiave personale SingTube prova prima relay CORS pubblici per leggere la pagina risultati di YouTube e, se non funzionano, alcuni endpoint Invidious/Piped. I provider esterni possono ricevere indirizzo IP, query e metadati tecnici secondo le rispettive policy; disponibilità, CORS e limiti possono cambiare. SingTube non gestisce un proprio server di raccolta dati.</p><p><strong>Riproduzione:</strong> i video sono incorporati tramite il player YouTube. YouTube può usare cookie o tecnologie equivalenti e applica le proprie condizioni e informative privacy.</p><p><strong>API Key:</strong> è salvata nel browser e quindi visibile a chiunque abbia accesso al dispositivo o al profilo browser. Limitane l\'uso in Google Cloud al dominio del sito e alla YouTube Data API v3.</p><p><strong>Sincronizzazione:</strong> BroadcastChannel e localStorage condividono lo stato solo tra schede dello stesso browser e della stessa origine. Non è previsto un server remoto per coordinare Admin e Proiezione.</p>',repositoryMissing:'La pagina pubblica SingTube si apre in una nuova scheda.',revolutMissing:'Aggiungi il tuo link Revolut in app.js per attivare le donazioni.',projectorOpened:'Scheda Proiezione aperta.',projectorHidden:'Video nascosto: la riproduzione continua.',projectorShown:'Video nuovamente visibile.',presentationStarted:'Presentazione avviata.',presentationEnded:'Presentazione terminata.',noHistory:'La cronologia è vuota.',sourceOfficial:'Sorgente: YouTube API Ufficiale',sourcePublic:'Sorgente: Server Pubblico',cacheSuffix:' · cache',channelUnknown:'Canale YouTube',remove:'Rimuovi',resume:'Riprendi',restart:'Ricomincia',close:'Chiudi',playerPlay:'Riproduci',playerPause:'Metti in pausa',projectorIntro:'Benvenuti alla serata',karaoke:'KARAOKE',tonight:'La voce è vostra. La scena è vostra.',mobileNotice:'SingTube è progettato per una regia desktop con doppio schermo.',noVideo:'Nessun video disponibile',playerError:'Impossibile caricare questo video nel player.',searchingQuery:'Cerco',historyEmptyFiltered:'Nessun brano corrisponde al filtro.',unknownDuration:'Durata non disponibile',resumeNotPossible:'Non è disponibile un minutaggio valido da riprendere.',queueEmptyNow:'Non ci sono altri brani in scaletta.',linkReady:'Link pronto',statusPlaying:'In riproduzione',statusPaused:'In pausa',statusStandby:'Standby',apiFallback:'Quota API YouTube esaurita o chiave non valida: passo automaticamente alle sorgenti alternative.',sourceProxy:'Sorgente: ricerca YouTube via proxy',sourceDirect:'Sorgente: link YouTube diretto',directVideoLoaded:'Link YouTube caricato direttamente nel proiettore.',tipResultAdd:'Aggiunge questo brano alla fine della scaletta.',tipResultPlay:'Avvia subito questo video sul proiettore.',tipQueuePlay:'Avvia questo brano sul proiettore.',tipQueueRemove:'Rimuove questo brano dalla scaletta.',antiSpamBadge:'RICERCA IN PAUSA',antiSpamBadgeTip:'Mostra di nuovo il conto alla rovescia del blocco anti-spam.',tipExpertSummary:'Apre o chiude le impostazioni per inserire, verificare o rimuovere la tua API Key YouTube.',tipApiGuide:'Apre Google Cloud per creare o gestire una API Key YouTube.',tipOpenApiSettings:'Apre le impostazioni Esperto e porta al campo della API Key.',tipDiagnostics:'Espande l’elenco degli errori restituiti dai servizi provati.',tipCopyProjector:'Copia il link da aprire in una seconda scheda per mostrare il proiettore.',tipPrivacy:'Apre le informazioni su dati, richieste di ricerca e utilizzo delle API.',tipGithubStar:'Apre il repository di SingTube su GitHub per lasciare una stella.',tipHistoryResume:'Apre le opzioni per riprendere questo brano da un punto salvato o dall’inizio sul proiettore.',antiSpamEyebrow:'PROTEZIONE RICERCA',antiSpamTitle:'Troppe richieste ravvicinate (Anti-Spam)',antiSpamRemaining:'Tempo rimanente',antiSpamDismiss:'Nascondi avviso',antiSpamMessage:'Per proteggere il servizio, le ricerche sono temporaneamente sospese. Evita invii ripetuti della stessa richiesta.',antiSpamPenalty:'Livello di penalità: {level}',tipLanguage:'Cambia la lingua di tutta l’interfaccia.',tipSearchInput:'Scrivi il nome del brano oppure incolla un link YouTube: i link vengono caricati direttamente.',tipSearchSubmit:'Avvia la ricerca dopo aver inserito artista o titolo.',tipOpenProjector:'Apre una seconda scheda: sul proiettore vedrai il video o la schermata di standby.',tipStartPresentation:'Mostra la sigla introduttiva a schermo intero nella scheda Proiezione.',tipHideVideo:'Oscura il video sul proiettore senza interrompere la riproduzione audio.',tipCloseProjector:'Invia alla scheda Proiezione il comando per chiudersi.',tipPlayPause:'Avvia o mette in pausa il video visualizzato sul proiettore.',tipSkipBack:'Sposta indietro di 10 secondi il video sul proiettore.',tipSkipForward:'Sposta avanti di 10 secondi il video sul proiettore.',tipSkipTrack:'Passa al prossimo brano in scaletta e lo mostra sul proiettore.',tipMute:'Attiva o disattiva l’audio del video sul proiettore.',tipVolume:'Regola il volume del video sul proiettore.',tipAutoNext:'Quando un brano termina, avvia automaticamente il successivo in scaletta.',tipCaptions:'Mostra o nasconde i sottotitoli disponibili nel player sul proiettore.',tipQueueDrag:'Trascina un brano qui o sopra un altro brano per cambiare l’ordine della scaletta.',tipClearQueue:'Rimuove tutti i brani in attesa; il video già in riproduzione non viene interrotto.',tipPlayNext:'Avvia subito il primo brano in attesa sul proiettore.',tipClearHistory:'Cancella la cronologia dei brani riprodotti in questa regia.',tipSeekSlider:'Sposta il punto di riproduzione del video sul proiettore.',tipSeekInput:'Scrivi il minutaggio (MM:SS) da raggiungere sul proiettore.',tipSeekGo:'Salta al minutaggio inserito nel video sul proiettore.',tipHistoryFilter:'Filtra l’elenco della cronologia senza modificare la scaletta.',tipApiKey:'Incolla la tua chiave YouTube Data API v3. La chiave viene salvata in questo browser.',tipSaveApiKey:'Verifica la chiave con YouTube e, se valida, la salva nel browser.',tipOfficialApi:'Quando attivo, prova prima YouTube Data API v3 usando la tua quota personale.',languageLabel:'Lingua',apiKeyLabel:'Chiave YouTube Data API v3',showApiKey:'Mostra chiave',hideApiKey:'Nascondi chiave',donateDescription:'Il tuo sostegno aiuta a mantenere SingTube gratuito e a migliorarne lo sviluppo.',donateAria:'Sostieni SingTube tramite Revolut',enableIntroSound:'Attiva audio',disableIntroSound:'Silenzia audio',audioEnabled:'Audio della sigla attivato.',audioDisabled:'Audio della sigla disattivato.',audioUnavailable:'Audio non disponibile in questo browser.',tipRemoveApiKey:'Elimina dal browser la chiave API salvata e disattiva la sorgente ufficiale.'
  },
  en: {
    controlRoom:'CONTROL ROOM',adminTitle:'Your night, under control.',adminSubtitle:'Your karaoke control room: find backing tracks, organize the playlist and send videos to a second screen from one simple panel.',adminSession:'Admin session',themeTooltip:'Switch theme',tooltipsToggleLabel:'Enable/disable hints',queueTotalDuration:'Total playlist duration',switchToLight:'Switch to light theme',switchToDark:'Switch to dark theme',clearQueueTooltip:'Clear playlist',skipBackTooltip:'Back 10 seconds',skipForwardTooltip:'Forward 10 seconds',skipTrackTooltip:'Next track',muteTooltip:'Toggle audio',copyProjectorTooltip:'Copy projector link',clearHistoryTooltip:'Clear history',seekTooltip:'Track position',volumeTooltip:'Volume',ideaLabel:'THE IDEA',syncLabel:'THE SYNC',searchLabel:'THE SEARCH',musicLibrary:'MUSIC LIBRARY',searchMusic:'Find a song',searchPlaceholder:'Artist, title or song...',searchButton:'Search',sourceWaiting:'Source: waiting',sourceUnavailable:'Source unavailable',karaokeHint:'We automatically add “karaoke”',searching:'Searching…',searchEmptyTitle:'The stage is yours.',searchEmptyText:'Find the first track to start preparing your night.',adviceText:'On the projector PC, an ad blocker or YouTube Premium can reduce advertising interruptions.',expertMode:'Expert mode: use your own API Key',expertSubheading:'Official YouTube search with your personal quota',whatIsApi:'What is an API?',apiExplanation:'It is a direct connection to YouTube that lets SingTube request results from the official service. Your key uses your own quota and generally provides more reliable results than alternative public servers.',expertDescription:'Recommended for more stable searches. Your key is stored in this device’s browser.',apiKeyPlaceholder:'YouTube Data API v3 Key',verifySave:'Verify & save',useOfficialApi:'Use Official API',noApiKey:'No key configured',removeKey:'Remove',playlist:'PLAYLIST',upNext:'Up next',queueEmpty:'Your playlist is empty. Add tracks from the search results.',dragHint:'Drag tracks to change their order',playNext:'Play next',liveControl:'LIVE CONTROL',projectorControl:'Projector control',projectorOffline:'Disconnected',projectorOnline:'Connected',openProjection:'Open projection',startPresentation:'Start intro',stopPresentation:'Stop presentation',presentationStopped:'Presentation stopped.',flagToEnglish:'Switch to English',flagToItalian:'Switch to Italian',hideVideo:'Hide video',showVideo:'Show video',closeProjection:'Close projection',nowPlaying:'NOW PLAYING',nothingPlaying:'Nothing is playing',waitingTrack:'Waiting for the next track',jumpTo:'Go to',go:'Go',autoNext:'Auto-Next',subtitles:'Subtitles',playerWaiting:'Controls ready',sessionTools:'SESSION TOOLS',quickTools:'Quick tools',secondScreen:'Second screen',secondScreenDesc:'Open the projection on a dedicated monitor.',liveSetup:'Live setup',liveSetupDesc:'Use two side-by-side windows for the control room.',recentlyPlayed:'RECENTLY PLAYED',history:'History',filterHistory:'Filter tracks',behindScenes:'BEHIND THE SCENES',editorialTitle:'A simple control room.<br><em>A night without worries.</em>',editorialLead:'SingTube was created to remove friction from an entertainer’s workflow: requests stay organized, the audience sees only what it should, and the control room stays in your hands.',originTitle:'Born backstage',originText:'During a karaoke night, the host should not waste time dragging windows, hunting scattered requests or searching for the next backing track. SingTube brings search, playlist and controls into one room, while the projector simply displays the video.',syncTitle:'Two tabs, one control room',syncText:'Admin and Projection communicate through BroadcastChannel. Updates are shared in real time between tabs in the same browser; localStorage keeps a state copy and provides a fallback channel in compatible browsers.',searchTechTitle:'Resilient search',searchTechText:'Without a personal key, SingTube first tries public CORS relays for YouTube search HTML, then selected Invidious/Piped APIs. These third-party services can be limited or unavailable; a personal API key remains the most controllable source.',footerDescription:'A karaoke control room made for people who bring the stage to life.',starGithub:'Star on GitHub',donate:'Support the project',privacyApi:'Privacy & API information',byAuthor:'By Giuseppe Caldarola',standbyCaption:'THE STAGE IS READY. THE VOICE IS YOURS.',liveOnStage:'LIVE ON STAGE',closeIntro:'Close intro',mobileTitle:'SingTube on mobile',mobileText:'You are viewing SingTube on a mobile device. The site is accessible, but it is designed for a desktop with two screens to manage the control room and project videos.',understood:'Got it',resultAdd:'Add to playlist',resultPlay:'Play now',queuePlay:'Play',queueRemove:'Remove',queueAdded:'Track added to the playlist.',queueRemoved:'Track removed from the playlist.',searchNoResults:'No valid results for this search.',searchError:'The search failed. Please try again shortly.',apiSaved:'API Key verified and saved.',apiRemoved:'API Key removed.',apiKeyEmpty:'Enter an API Key before saving it.',apiToggleMissing:'Save a valid API Key first.',apiLabelActive:'Key configured · official API active',apiLabelInactive:'Key configured · free mode active',apiLabelNone:'No key configured',confirmTitle:'Confirm action',confirmReplace:'Stop the current track and start the selected one?',confirmClearQueue:'Do you want to clear the entire playlist?',confirmClearHistory:'Do you want to clear the entire history?',confirmCloseProjector:'Do you want to close the Projection tab?',confirmStartPresentation:'Start the intro on the Projection tab?',confirm:'Confirm',cancel:'Cancel',cancelled:'Action cancelled.',queueCleared:'Playlist cleared.',historyCleared:'History cleared.',projectorClosed:'Close command sent.',projectorLinkCopied:'Projector link copied.',projectorNotOpen:'Open the Projection tab first.',jumpInvalid:'Enter a valid time in MM:SS format.',jumpTooFar:'The time exceeds the actual video duration.',seekApplied:'Position updated.',resumeTitle:'Resume from history',resumeFrom:'Resume from',restartFrom:'Restart from the beginning',playedAt:'Played',historyResumeHint:'Choose where to start. The timestamp is saved automatically during playback.',mobileDismissed:'Mobile notice dismissed.',privacyTitle:'Privacy & API usage',privacyBody:'<p><strong>SingTube works local-first.</strong> Playlist, history, preferences, language, theme and personal API Key are stored in the browser localStorage. Temporary search cache is stored in sessionStorage.</p><p><strong>Search requests:</strong> with a personal key, queries are sent to YouTube Data API v3. Without a personal key, SingTube first tries public CORS relays for YouTube search HTML and then selected Invidious/Piped endpoints. These external services may receive your IP address, query and technical metadata under their own policies. SingTube does not operate a data-collection server.</p><p><strong>Playback:</strong> videos are embedded through the YouTube player. YouTube may use cookies or equivalent technologies and applies its own terms and privacy notices.</p><p><strong>API Key:</strong> it is stored in the browser and is therefore visible to anyone with access to this device or browser profile. Restrict its use in Google Cloud to your website domain and YouTube Data API v3.</p><p><strong>Synchronization:</strong> BroadcastChannel and localStorage share state only between tabs on the same browser and origin. No remote server is used to coordinate Admin and Projection.</p>',repositoryMissing:'The public SingTube page opens in a new tab.',revolutMissing:'Add your Revolut link in app.js to enable donations.',projectorOpened:'Projection tab opened.',projectorHidden:'Video hidden: playback continues.',projectorShown:'Video is visible again.',presentationStarted:'Intro started.',presentationEnded:'Intro finished.',noHistory:'History is empty.',sourceOfficial:'Source: Official YouTube API',sourcePublic:'Source: Public server',cacheSuffix:' · cache',channelUnknown:'YouTube channel',remove:'Remove',resume:'Resume',restart:'Restart',close:'Close',playerPlay:'Play',playerPause:'Pause',projectorIntro:'Welcome to the',karaoke:'KARAOKE',tonight:'Your voice. Your stage.',mobileNotice:'SingTube is designed for a desktop dual-screen control room.',noVideo:'No video available',playerError:'This video could not be loaded in the player.',searchingQuery:'Searching for',historyEmptyFiltered:'No tracks match this filter.',unknownDuration:'Duration unavailable',resumeNotPossible:'There is no valid timestamp to resume.',queueEmptyNow:'There are no more tracks in the playlist.',linkReady:'Link ready',statusPlaying:'Playing',statusPaused:'Paused',statusStandby:'Standby',apiFallback:'YouTube API quota exhausted or key invalid: automatically switching to alternative sources.',sourceProxy:'Source: YouTube search through proxy',sourceDirect:'Source: direct YouTube link',directVideoLoaded:'YouTube link loaded directly in the projector.',tipResultAdd:'Adds this track to the end of the playlist.',tipResultPlay:'Immediately starts this video on the projector.',tipQueuePlay:'Starts this track on the projector.',tipQueueRemove:'Removes this track from the playlist.',antiSpamBadge:'SEARCH PAUSED',antiSpamBadgeTip:'Reopen the anti-spam countdown notice. The timer keeps running.',tipExpertSummary:'Opens or closes the settings to add, verify or remove your YouTube API key.',tipApiGuide:'Opens Google Cloud to create or manage a YouTube API key.',tipOpenApiSettings:'Opens Expert settings and moves to the API key field.',tipDiagnostics:'Expands the error list returned by the attempted services.',tipCopyProjector:'Copies the link to open the projector in a separate tab.',tipPrivacy:'Opens information about data, search requests and API usage.',tipGithubStar:'Opens the SingTube repository on GitHub so you can leave a star.',tipHistoryResume:'Opens options to resume this track from its saved position or from the beginning on the projector.',antiSpamEyebrow:'SEARCH PROTECTION',antiSpamTitle:'Too many searches in a short time (Anti-Spam)',antiSpamRemaining:'Time remaining',antiSpamDismiss:'Hide notice',antiSpamMessage:'Search is temporarily paused to protect the service. Avoid repeatedly submitting the same request.',antiSpamPenalty:'Penalty level: {level}',tipLanguage:'Changes the language of the entire interface.',tipSearchInput:'Type a track name or paste a YouTube link. Video links are loaded directly.',tipSearchSubmit:'Start searching for the artist or title you entered.',tipOpenProjector:'Opens a second tab: the projector shows the video or the standby screen.',tipStartPresentation:'Displays the intro presentation full-screen in the Projection tab.',tipStopPresentation:'Stops the presentation and returns to the projector screen.',tipHideVideo:'Covers the video on the projector without stopping audio playback.',tipCloseProjector:'Sends a close command to the Projection tab.',tipPlayPause:'Starts or pauses the video displayed on the projector.',tipSkipBack:'Moves the projector video back by 10 seconds.',tipSkipForward:'Moves the projector video forward by 10 seconds.',tipSkipTrack:'Moves to the next queued track and displays it on the projector.',tipMute:'Mutes or unmutes the projector video audio.',tipVolume:'Changes the volume of the video on the projector.',tipAutoNext:'Automatically starts the next queued track when the current one ends.',tipCaptions:'Shows or hides available player captions on the projector.',tipQueueDrag:'Drag a track here or over another track to change the playlist order.',tipClearQueue:'Removes all waiting tracks. The track already playing is not stopped.',tipPlayNext:'Immediately starts the first waiting track on the projector.',tipClearHistory:'Deletes the playback history stored in this control room.',tipSeekSlider:'Moves the playback position of the video on the projector.',tipSeekInput:'Enter the target timestamp (MM:SS) for the projector video.',tipSeekGo:'Jumps to the timestamp entered for the projector video.',tipHistoryFilter:'Filters the history list without changing the playlist.',tipApiKey:'Paste your YouTube Data API v3 key. It is stored in this browser.',tipSaveApiKey:'Checks the key with YouTube and saves it in this browser if valid.',tipOfficialApi:'When enabled, tries YouTube Data API v3 first and uses your personal quota.',languageLabel:'Language',apiKeyLabel:'YouTube Data API v3 key',showApiKey:'Show key',hideApiKey:'Hide key',donateDescription:'Your support helps keep SingTube free and improve its development.',donateAria:'Support SingTube through Revolut',enableIntroSound:'Enable sound',disableIntroSound:'Mute sound',audioEnabled:'Intro sound enabled.',audioDisabled:'Intro sound muted.',audioUnavailable:'Audio is not available in this browser.',tipRemoveApiKey:'Deletes the saved API key from this browser and disables the official source.'
  }
};

Object.assign(I18N.it, {
  openGuide: 'Apri la guida rapida', manageSingers: 'Gestisci i cantanti', nowSinging: 'Chi canta',
  singerSettingsEyebrow: 'GESTIONE PALCO', singerSettingsTitle: 'Gestione cantanti',
  singerSettingsLead: 'Gestisci i nomi da assegnare alle canzoni della scaletta.',
  singerFeatureLabel: 'Assegnazione cantanti',
  singerFeatureDescription: 'Mostra la tendina nella playlist, il nome nel Live Control e l’avviso sul proiettore.',
  singerPrivacyNote: 'I nomi vengono salvati solo nel localStorage di questo browser.',
  savedNames: 'Nomi salvati', addSingerLabel: 'Aggiungi un nome', singerNamePlaceholder: 'Nome cantante',
  addSinger: 'Aggiungi', singerLimitHint: 'Massimo 40 nomi. Puoi riutilizzarli per più brani.',
  singerSavedList: 'Elenco nomi', singerSelectHint: 'Seleziona quelli da eliminare',
  removeSelected: 'Elimina selezionati', clearAllNames: 'Elimina tutti',
  singerChoose: '— Assegna un cantante —', singerAddNew: '＋ Aggiungi un nuovo nome…',
  singerDuplicate: 'Questo nome è già presente.', singerLimitReached: 'Hai raggiunto il limite di 40 nomi.',
  singerNameRequired: 'Inserisci un nome valido.', singerAdded: 'Nome aggiunto.', singerRemoved: 'Nomi selezionati eliminati.',
  singerAllRemoved: 'Tutti i nomi sono stati eliminati.', singerNoNames: 'Non hai ancora salvato nomi.',
  singerFeatureEnabled: 'Assegnazione cantanti attivata.', singerFeatureDisabled: 'Assegnazione cantanti disattivata.',
  duplicateSongTitle: 'Brano già in playlist', duplicateSongBody: 'Questa canzone è già presente nella scaletta. Vuoi aggiungerla comunque una seconda volta?',
  addAnyway: 'Aggiungi comunque', queueLimitReached: 'La playlist è piena: puoi inserire al massimo 50 canzoni.',
  queueLimitLabel: 'Limite playlist', projectorSingerPrompt: 'Tocca a te',
  guideEyebrow: 'GUIDA RAPIDA', guideTitle: 'Come usare SingTube',
  guideLead: 'La regia in pochi passaggi, anche se è la prima volta che usi un sistema karaoke a doppio schermo.',
  guideTwoScreensTitle: 'Due schermi, una sola regia',
  guideTwoScreensText: 'Imposta il computer su “Estendi questi schermi”. Tieni SingTube Admin sul monitor dell’animatore e sposta la finestra Proiezione sullo schermo rivolto al pubblico. Premi F11 per visualizzarla a schermo intero.',
  guideSearchTitle: '1. Cerca le basi', guideSearchText: 'Scrivi artista o titolo. SingTube cerca con le sorgenti disponibili e puoi aggiungere un risultato alla playlist oppure riprodurlo subito.',
  guideQueueTitle: '2. Prepara la playlist', guideQueueText: 'La scaletta accetta fino a 50 canzoni. Se aggiungi un brano già presente, SingTube ti avvisa ma puoi inserirlo comunque. Trascina le righe per riordinarle, assegna un cantante e usa “Riproduci prossimo” per passare al brano successivo.',
  guideLiveTitle: '3. Gestisci la diretta', guideLiveText: 'Nel Live Control apri la proiezione, avvia o ferma la sigla, nascondi il video senza interrompere l’audio, regola volume e posizione e attiva Auto-Next o sottotitoli.',
  guideSingersTitle: '4. Chi canta?', guideSingersText: 'Apri Gestione cantanti per attivare la funzione e salvare fino a 40 nomi. Poi scegli un nome dalla tendina accanto a ogni canzone: verrà mostrato anche sul proiettore per pochi secondi.',
  guideApiTitle: '5. Ricerca ufficiale (facoltativa)', guideApiText: 'Nella sezione Modalità Esperto puoi inserire una YouTube Data API Key. Non è obbligatoria: senza chiave SingTube usa le sorgenti alternative disponibili.',
  guideHistoryTitle: '6. Cronologia e preferenze', guideHistoryText: 'La cronologia conserva gli ultimi 20 brani e permette di riprendere dal punto salvato. Tema e lingua restano memorizzati in questo browser.',
  guideAntiSpamText: 'L’anti-spam protegge la ricerca: se compare il conto alla rovescia, attendi che termini prima di effettuare un’altra ricerca.'
});
Object.assign(I18N.en, {
  openGuide: 'Open quick guide', manageSingers: 'Manage singers', nowSinging: 'Now singing',
  singerSettingsEyebrow: 'STAGE MANAGEMENT', singerSettingsTitle: 'Manage singers',
  singerSettingsLead: 'Manage the names you can assign to tracks in the playlist.',
  singerFeatureLabel: 'Singer assignment',
  singerFeatureDescription: 'Show the playlist dropdown, the singer in Live Control and the on-screen projector cue.',
  singerPrivacyNote: 'Names are stored only in this browser’s localStorage.',
  savedNames: 'Saved names', addSingerLabel: 'Add a name', singerNamePlaceholder: 'Singer name',
  addSinger: 'Add', singerLimitHint: 'Up to 40 names. You can reuse them for multiple tracks.',
  singerSavedList: 'Saved names', singerSelectHint: 'Select the names to remove',
  removeSelected: 'Remove selected', clearAllNames: 'Remove all',
  singerChoose: '— Assign a singer —', singerAddNew: '＋ Add a new name…',
  singerDuplicate: 'This name is already saved.', singerLimitReached: 'You have reached the 40-name limit.',
  singerNameRequired: 'Enter a valid name.', singerAdded: 'Name added.', singerRemoved: 'Selected names removed.',
  singerAllRemoved: 'All names have been removed.', singerNoNames: 'No names saved yet.',
  singerFeatureEnabled: 'Singer assignment enabled.', singerFeatureDisabled: 'Singer assignment disabled.',
  duplicateSongTitle: 'Track already in playlist', duplicateSongBody: 'This song is already in the playlist. Do you want to add it again anyway?',
  addAnyway: 'Add anyway', queueLimitReached: 'The playlist is full. You can add up to 50 tracks.',
  queueLimitLabel: 'Playlist limit', projectorSingerPrompt: 'You’re up',
  guideEyebrow: 'QUICK GUIDE', guideTitle: 'How to use SingTube',
  guideLead: 'The control room in a few steps, even if this is your first time using a dual-screen karaoke setup.',
  guideTwoScreensTitle: 'Two screens, one control room',
  guideTwoScreensText: 'Set your computer display mode to “Extend”. Keep SingTube Admin on the host’s monitor and move the Projection window to the screen facing the audience. Press F11 to make it full screen.',
  guideSearchTitle: '1. Find backing tracks', guideSearchText: 'Enter an artist or title. SingTube searches the available sources; add a result to the playlist or play it immediately.',
  guideQueueTitle: '2. Prepare the playlist', guideQueueText: 'The playlist holds up to 50 tracks. If you add a song already in the list, SingTube warns you but lets you add it again. Drag rows to reorder them, assign a singer and use “Play next” when ready.',
  guideLiveTitle: '3. Run the show', guideLiveText: 'In Live Control, open the projection, start or stop the intro, hide the video without stopping audio, adjust volume and position, and enable Auto-Next or captions.',
  guideSingersTitle: '4. Who is singing?', guideSingersText: 'Open Manage singers to enable the feature and save up to 40 names. Then choose a name from the dropdown beside each track; it will also appear briefly on the projector.',
  guideApiTitle: '5. Official search (optional)', guideApiText: 'In Expert mode you can enter a YouTube Data API key. It is optional: without a key, SingTube uses the available alternative sources.',
  guideHistoryTitle: '6. History and preferences', guideHistoryText: 'History keeps the latest 20 tracks and lets you resume from the saved position. Theme and language remain saved in this browser.',
  guideAntiSpamText: 'Anti-spam protects search: when the countdown appears, wait for it to finish before searching again.'
});

function safeJson(key, fallback) {
  try { const value = storageGet(key); return value ? JSON.parse(value) : fallback; }
  catch { return fallback; }
}
function storeJson(key, value) { storageSet(key, JSON.stringify(value)); }
function t(key) { return (I18N[appLanguage] && I18N[appLanguage][key]) || I18N.it[key] || key; }
function escapeHtml(value='') { return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function formatTime(seconds) { const n = Math.max(0, Math.floor(Number(seconds) || 0)); return `${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`; }
function formatQueueDuration(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const remainingSeconds = total % 60;
  return hours > 0
    ? `${String(hours).padStart(2,'0')}:${String(minutes).padStart(2,'0')}:${String(remainingSeconds).padStart(2,'0')}`
    : `${String(minutes).padStart(2,'0')}:${String(remainingSeconds).padStart(2,'0')}`;
}
function parseTime(value) { const input=String(value).trim(); const hms=input.match(/^(\d{1,2}):([0-5]\d):([0-5]\d)$/); if(hms)return Number(hms[1])*3600+Number(hms[2])*60+Number(hms[3]); const ms=input.match(/^(\d{1,4}):([0-5]\d)$/); if(ms)return Number(ms[1])*60+Number(ms[2]); return null; }
function durationLabel(value) { return Number.isFinite(value) && value > 0 ? formatTime(value) : t('unknownDuration'); }
function getBaseUrl() { const url = new URL(location.href); url.search = ''; url.hash = ''; return url.toString(); }
function getProjectorUrl() { const url = new URL(getBaseUrl()); url.searchParams.set('mode', 'projector'); return url.toString(); }
function isMobileDevice() { return window.matchMedia('(max-width: 760px)').matches || /Android|iPhone|iPad|iPod|IEMobile|Opera Mini/i.test(navigator.userAgent); }

let appLanguage = storageGet(APP_KEYS.language) || 'it';
let tabSync;
let searchManager;
let rateLimiter;
let antiSpamTick = null;
let antiSpamBadgeHideTimer = null;
let antiSpamDismissed = false;
let tooltipDelay = null;
let activeTooltipTarget = null;
let adminTooltipsEnabled = true;
let searchDebounceTimer = null;
let lastDebouncedQuery = '';
let lastSearchSubmittedAt = 0;
let lastSearchSubmittedQuery = '';
let lastAutoSearchAt = 0;
let lastAutoSearchQuery = '';
let activeSearchController = null;
let activeSearchSequence = 0;
let activeSearchQuery = '';
let activeSearchPromise = null;
let presentationResizeHandler = null;
let projectorWindow = null;
let currentModalResolver = null;
let appState;
let historyItems = Array.isArray(safeJson(APP_KEYS.history, [])) ? safeJson(APP_KEYS.history, []).slice(0, 20) : [];
let singerOptions = [];
let sessionStartedAt = 0;
let sessionClockTimer = null;
let projectorSingerTimer = null;
let projectorSingerKey = null;
let playbackTokenCounter = 0;
let lastHistoryPersist = 0;
let lastSearchSource = null;
let lastSearchResults = null;

class TabSync {
  constructor(onMessage) {
    this.onMessage = onMessage;
    this.id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    this.channel = null;
    try { if ('BroadcastChannel' in window) { this.channel = new BroadcastChannel('singtube-live-v1'); this.channel.onmessage = event => this.receive(event.data); } } catch {}
    window.addEventListener('storage', event => { if (event.key === APP_KEYS.bus && event.newValue) { try { this.receive(JSON.parse(event.newValue)); } catch {} } });
  }
  send(type, payload = {}) {
    const message = { type, payload, sender: this.id, sentAt: Date.now() };
    try { this.channel?.postMessage(message); } catch {}
    try { storageSet(APP_KEYS.bus, JSON.stringify({ ...message, nonce: Math.random() })); } catch {}
  }
  receive(message) { if (!message || message.sender === this.id) return; this.onMessage(message); }
  close() { try { this.channel?.close(); } catch {} }
}

function showToast(message, level='info', action=null) {
  const region = $('#toast-region');
  if (!region) return;
  const el = document.createElement('div');
  el.className = `toast ${level}`;
  const icon = level === 'success' ? '✓' : level === 'error' ? '!' : '✦';
  const iconNode = document.createElement('span');
  iconNode.textContent = icon;
  iconNode.setAttribute('aria-hidden', 'true');
  const messageNode = document.createElement('div');
  messageNode.textContent = String(message || '');
  el.append(iconNode, messageNode);
  if (action?.href) {
    const link = document.createElement('a');
    link.className = 'toast-action';
    link.href = action.href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = action.label || t('openProjection');
    messageNode.append(document.createElement('br'), link);
  }
  region.append(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateX(12px)';
    setTimeout(() => el.remove(), 220);
  }, 6500);
}
function showProjectorToast(message) {
  const el = $('#projector-toast'); if (!el) return;
  el.textContent = message; el.classList.add('visible'); setTimeout(() => el.classList.remove('visible'), 2600);
}
function syncLanguageFlag() {
  const flag = $('#language-flag');
  if (!flag) return;
  flag.dataset.language = appLanguage;
  flag.setAttribute('aria-label', t(appLanguage === 'it' ? 'flagToEnglish' : 'flagToItalian'));
  flag.setAttribute('title', t(appLanguage === 'it' ? 'flagToEnglish' : 'flagToItalian'));
  if (appLanguage === 'en') {
    flag.innerHTML = '<svg viewBox="0 0 60 30" role="img" aria-label="United Kingdom"><rect width="60" height="30" fill="#012169"/><path d="M0 0 60 30M60 0 0 30" stroke="#fff" stroke-width="6"/><path d="M0 0 60 30M60 0 0 30" stroke="#C8102E" stroke-width="2.3"/><path d="M30 0v30M0 15h60" stroke="#fff" stroke-width="10"/><path d="M30 0v30M0 15h60" stroke="#C8102E" stroke-width="5.5"/></svg>';
  } else {
    flag.innerHTML = '<span class="flag-stripe flag-it-green"></span><span class="flag-stripe flag-it-white"></span><span class="flag-stripe flag-it-red"></span>';
  }
}
function toggleLanguageWithAnimation() {
  const flag = $('#language-flag');
  const nextLanguage = appLanguage === 'it' ? 'en' : 'it';
  if (!flag) { setLanguage(nextLanguage); return; }
  if (flag.classList.contains('is-switching')) return;
  flag.classList.remove('is-switching');
  void flag.offsetWidth;
  flag.classList.add('is-switching');
  // Swap the flag while it is edge-on, so the two languages look like two faces of one switch.
  setTimeout(() => setLanguage(nextLanguage), 225);
  setTimeout(() => flag.classList.remove('is-switching'), 460);
}
function updateApiKeyVisibilityLabel() {
  const input = $('#api-key-input');
  const button = $('#api-key-visibility');
  if (!input || !button) return;
  const key = input.type === 'password' ? 'showApiKey' : 'hideApiKey';
  button.dataset.tooltipI18n = key;
  button.setAttribute('aria-label', t(key));
  button.setAttribute('title', t(key));
}

function updatePresentationControl() {
  const button = $('#start-presentation');
  if (!button || typeof appState === 'undefined' || !appState) return;
  const active = Boolean(appState.presentation);
  const labelKey = active ? 'stopPresentation' : 'startPresentation';
  button.dataset.i18n = labelKey;
  button.dataset.tooltipI18n = active ? 'tipStopPresentation' : 'tipStartPresentation';
  button.setAttribute('aria-pressed', String(active));
  button.classList.toggle('presentation-stop-button', active);
  button.classList.toggle('button-danger', active);
  button.classList.toggle('button-secondary', !active);
  button.classList.toggle('learn-more', !active);
  const label = $('#presentation-button-label', button);
  if (label) label.textContent = t(labelKey);
  const icon = $('svg', button);
  if (icon) icon.innerHTML = active
    ? '<rect x="7" y="7" width="10" height="10" rx="1.5"></rect>'
    : '<path d="M3 20h18M5 20V8l7-5 7 5v12M9 20v-6h6v6"></path>' ;
}

function setLanguage(language) {
  appLanguage = language === 'en' ? 'en' : 'it';
  storageSet(APP_KEYS.language, appLanguage);
  document.documentElement.lang = appLanguage;
  const languageChoice = $(`#language-choice-${appLanguage}`);
  if (languageChoice) languageChoice.checked = true;
  syncLanguageFlag();
  $$('[data-i18n]').forEach(node => { const val = t(node.dataset.i18n); if (val.includes('<br>') || val.includes('<em>')) node.innerHTML = val; else node.textContent = val; });
  $$('[data-i18n-placeholder]').forEach(node => node.setAttribute('placeholder', t(node.dataset.i18nPlaceholder)));
  $$('[data-i18n-title]').forEach(node => node.setAttribute('title', t(node.dataset.i18nTitle)));
  $$('[data-i18n-aria]').forEach(node => node.setAttribute('aria-label', t(node.dataset.i18nAria)));
  updateApiKeyVisibilityLabel();
  updatePresentationAudioButton();
  updatePresentationControl();
  syncThemeToggle();
  const tooltipNode = $('#admin-tooltip');
  if (activeTooltipTarget && tooltipNode && !tooltipNode.hidden) tooltipNode.textContent = t(activeTooltipTarget.dataset.tooltipI18n);
  updateSourceBadge(lastSearchSource || {});
  if (new URLSearchParams(location.search).get('mode') !== 'projector') tabSync?.send('language', { language: appLanguage });
  if (typeof appState !== 'undefined' && appState) { renderQueue(); renderHistory(); renderSingerManager(); updatePlayerPanel(); updateProjectorStatus(); }
  if (lastSearchResults !== null && $('#search-results')) renderSearchResults(lastSearchResults);
  if ($('#projector-app')) {
    const mode = new URLSearchParams(location.search).get('mode');
    if (mode === 'projector') renderProjectorState();
  }
}
function syncThemeToggle() {
  const toggle = $('#theme-toggle');
  if (!toggle) return;
  const isDark = document.body.dataset.theme !== 'light';
  toggle.checked = isDark;
  toggle.setAttribute('aria-label', t(isDark ? 'switchToLight' : 'switchToDark'));
  const themeLabel = toggle.closest('.theme-switch');
  if (themeLabel) themeLabel.setAttribute('aria-label', t('themeTooltip'));
}
function setTheme(theme) {
  const next = theme === 'light' ? 'light' : 'dark';
  document.body.dataset.theme = next;
  try { storageSet(APP_KEYS.theme, next); } catch (error) {
    console.warn('SingTube: impossibile salvare la preferenza del tema.', error);
  }
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.setAttribute('content', next === 'light' ? '#e6e1e9' : '#121017');
  syncThemeToggle();
}
function setSessionActive() { if (new URLSearchParams(location.search).get('mode') !== 'projector') document.title = 'SingTube : Admin'; }
function toastFromSearch({ level='info', code='', message='' }) {
  const localized = (code === 'API_FORBIDDEN' || code === 'API_BAD_REQUEST' || code === 'API_KEY_INVALID') ? t('apiFallback') : message;
  showToast(localized || t('searchError'), level);
}

function openModal({ eyebrow='SINGTUBE', title, body='', actions=[], symbol='✦' }) {
  const layer = $('#modal-layer');
  if (!layer) return Promise.resolve(false);
  const eyebrowNode = $('#modal-eyebrow');
  const titleNode = $('#modal-title');
  const bodyNode = $('#modal-body');
  const symbolNode = $('#modal-symbol');
  const actionContainer = $('#modal-actions');
  if (eyebrowNode) eyebrowNode.textContent = eyebrow;
  if (titleNode) titleNode.textContent = title || '';
  if (bodyNode) bodyNode.innerHTML = body;
  if (symbolNode) symbolNode.textContent = symbol;
  if (actionContainer) actionContainer.innerHTML = '';
  return new Promise(resolve => {
    currentModalResolver = resolve;
    const close = value => {
      layer.hidden = true;
      currentModalResolver = null;
      resolve(value);
    };
    for (const action of actions) {
      if (!actionContainer) break;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `button ${action.danger ? 'button-danger' : action.primary ? 'button-primary' : 'button-outline'}`;
      button.textContent = action.label;
      button.addEventListener('click', () => {
        const result = action.value;
        close(result);
        action.onClick?.();
      });
      actionContainer.append(button);
    }
    layer.hidden = false;
    layer.onclick = event => {
      if (event.target?.closest?.('[data-modal-close]')) close(false);
    };
  });
}
function confirmAction(body, title=t('confirmTitle')) {
  return openModal({ title, body: `<p>${escapeHtml(body)}</p>`, symbol:'?', actions:[{label:t('cancel'),value:false},{label:t('confirm'),danger:true,value:true}] });
}
function closeModal(value=false) { if (currentModalResolver) { const resolver=currentModalResolver; currentModalResolver=null; const layer=$('#modal-layer'); if (layer) layer.hidden=true; resolver(value); } }

function normalizeSingerOptions(value) {
  if (!Array.isArray(value)) return [];
  const unique = new Set();
  const clean = [];
  for (const raw of value) {
    const name = String(raw || '').trim().replace(/\s+/g, ' ').slice(0, 32);
    const key = name.toLocaleLowerCase();
    if (!name || unique.has(key)) continue;
    unique.add(key);
    clean.push(name);
    if (clean.length >= MAX_SINGER_OPTIONS) break;
  }
  return clean;
}
function saveSingerOptions() {
  singerOptions = normalizeSingerOptions(singerOptions);
  storeJson(APP_KEYS.singers, singerOptions);
  renderSingerManager();
  renderQueue();
}
function defaultAppState() {
  return { song:null, isPlaying:false, currentTime:0, duration:0, volume:80, muted:false, autoNext:true, subtitles:false, hidden:false, presentation:false, queue:safeJson(APP_KEYS.queue, []), projectorOnline:false, status:'standby', singersEnabled:storageGet(APP_KEYS.singerEnabled) !== 'false' };
}
function persistState(broadcast=true) {
  storeJson(APP_KEYS.liveState, appState); storeJson(APP_KEYS.queue, appState.queue);
  if (broadcast) tabSync?.send('state', appState);
  updatePlayerPanel(); renderQueue(); updateProjectorStatus();
}
function pushCommand(command, data={}) { tabSync?.send('command', {command,...data}); }
function setCurrentSong(song, startAt=0) {
  if (!song?.id) return;
  if (appState.song && appState.song.id !== song.id) updateLastHistoryTime();
  appState.song = { id:song.id, title:song.title || 'YouTube video', thumbnail:song.thumbnail || '', duration:Number(song.duration)||0, channel:song.channel || t('channelUnknown'), singer:String(song.singer || '').trim(), playbackToken:`${Date.now()}-${++playbackTokenCounter}` };
  appState.currentTime = Math.max(0, Number(startAt)||0);
  appState.duration = Number(song.duration)||0;
  appState.isPlaying = true; appState.hidden = false; appState.presentation = false; appState.status='playing';
  const queuedIndex = appState.queue.indexOf(song);
  if (queuedIndex >= 0) appState.queue.splice(queuedIndex, 1);
  else { const matchingIndex = appState.queue.findIndex(item => item.id === song.id); if (matchingIndex >= 0) appState.queue.splice(matchingIndex, 1); }
  setSessionActive(); appendHistory(appState.song, appState.currentTime);
  persistState();
}
function appendHistory(song, timestamp=0) {
  const entry = { ...song, lastTimestamp:Math.max(0,Number(timestamp)||0), duration:Number(song.duration)||0, playedAt:Date.now() };
  historyItems = [entry, ...historyItems.filter(item => item.id !== song.id)].slice(0, 20);
  storeJson(APP_KEYS.history,historyItems); renderHistory();
}
function updateLastHistoryTime() {
  if (!appState.song) return;
  const existing = historyItems.find(item => item.id === appState.song.id);
  if (existing) { existing.lastTimestamp = Math.max(0,Number(appState.currentTime)||0); existing.duration = Math.max(Number(appState.duration)||0,Number(existing.duration)||0); storeJson(APP_KEYS.history,historyItems); }
}
async function addToQueue(song) {
  if (!song?.id) return false;
  if (appState.queue.length >= MAX_QUEUE_ITEMS) { showToast(t('queueLimitReached'), 'warning'); return false; }
  const alreadyQueued = appState.queue.some(item => item.id === song.id);
  if (alreadyQueued) {
    const confirmed = await openModal({
      title: t('duplicateSongTitle'),
      body: `<p>${escapeHtml(t('duplicateSongBody'))}</p><p><strong>${escapeHtml(song.title || '')}</strong></p>`,
      symbol: '!',
      actions: [{ label:t('cancel'), value:false }, { label:t('addAnyway'), primary:true, value:true }]
    });
    if (!confirmed) return false;
    if (appState.queue.length >= MAX_QUEUE_ITEMS) { showToast(t('queueLimitReached'), 'warning'); return false; }
  }
  appState.queue.push({id:song.id,title:song.title,thumbnail:song.thumbnail||'',duration:Number(song.duration)||0,channel:song.channel||t('channelUnknown'),singer:''});
  persistState();
  showToast(t('queueAdded'),'success');
  return true;
}
function playQueued(index=0) {
  const song = appState.queue[index]; if (!song) return;
  if (appState.song && appState.isPlaying && appState.song.id !== song.id) {
    confirmAction(t('confirmReplace')).then(yes => { if (yes) setCurrentSong(song); });
  } else setCurrentSong(song);
}
function togglePlayback() {
  if (!appState.song) { if (appState.queue.length) playQueued(0); return; }
  appState.isPlaying = !appState.isPlaying; appState.status = appState.isPlaying ? 'playing':'paused';
  pushCommand(appState.isPlaying?'play':'pause'); persistState();
}
function skipTrack() {
  if (appState.queue.length) { const song=appState.queue[0]; setCurrentSong(song); }
  else { updateLastHistoryTime(); appState.song=null; appState.isPlaying=false; appState.currentTime=0; appState.duration=0; appState.status='standby'; appState.hidden=false; persistState(); pushCommand('stop'); }
}
function updateSeek(seconds) {
  const max = Number(appState.duration)||0;
  if (!appState.song || !max) { showToast(t('unknownDuration'),'warning'); return; }
  const value = Number(seconds);
  if (!Number.isFinite(value) || value < 0) { showToast(t('jumpInvalid'),'error'); return; }
  if (value > max) { showToast(t('jumpTooFar'),'error'); return; }
  appState.currentTime=value; pushCommand('seek',{seconds:value}); persistState(); showToast(t('seekApplied'),'success');
}
function onPlaybackEnded() {
  updateLastHistoryTime();
  if (appState.autoNext && appState.queue.length) { const next=appState.queue[0]; setCurrentSong(next); }
  else { appState.song=null; appState.isPlaying=false; appState.currentTime=0; appState.duration=0; appState.status='standby'; appState.hidden=false; appState.presentation=false; persistState(); pushCommand('stop'); }
}
function updateProjectorStatus() {
  const online=Boolean(appState.projectorOnline);
  const text=$('#projector-status'); const dot=$('#projector-status-dot');
  if (text) text.textContent=online?t('projectorOnline'):t('projectorOffline');
  if (dot) dot.classList.toggle('offline',!online);
  const openButton=$('#open-projector'); if (openButton) openButton.classList.toggle('button-secondary',online);
}
function updatePlayerPanel() {
  if (!$('#current-title')) return;
  const song = appState.song;
  const setText = (selector, value) => { const node = $(selector); if (node) node.textContent = value; };
  setText('#current-title', song?.title || t('nothingPlaying'));
  setText('#current-channel', song?.channel || t('waitingTrack'));
  setText('#current-track-duration', song ? durationLabel(appState.duration || song.duration) : '--:--');
  setText('#current-time', formatTime(appState.currentTime));
  setText('#total-time', formatTime(appState.duration));
  const slider = $('#seek-slider');
  if (slider) {
    slider.max = Math.max(1, appState.duration || 100);
    slider.value = Math.min(appState.currentTime || 0, Number(slider.max));
    const progressPercent = slider.max ? 100 * slider.value / slider.max : 0;
    slider.style.background = `linear-gradient(90deg,var(--accent) ${progressPercent}%,var(--panel-soft) 0)`;
    const progressFill = $('#player-progress');
    if (progressFill) progressFill.style.width = `${progressPercent}%`;
  }
  const art = $('#current-art');
  if (art) art.innerHTML = song?.thumbnail ? `<img src="${escapeHtml(song.thumbnail)}" alt="">` : '<svg viewBox="0 0 24 24"><path d="M9 18V5l12-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="18" cy="16" r="3"></circle></svg>';
  const play = $('#play-pause');
  if (play) {
    play.innerHTML = appState.isPlaying ? '<svg viewBox="0 0 24 24"><path d="M7 5h4v14H7zM15 5h4v14h-4z"></path></svg>' : '<svg viewBox="0 0 24 24"><path d="m8 5 11 7-11 7z"></path></svg>';
    play.setAttribute('aria-label', appState.isPlaying ? t('playerPause') : t('playerPlay'));
    play.classList.toggle('is-playing', Boolean(appState.isPlaying));
  }
  const volume = $('#volume-slider'); if (volume) { volume.value = appState.volume; volume.style.background = `linear-gradient(90deg,var(--accent) ${appState.volume}%,var(--panel-soft) 0)`; }
  setText('#volume-value', `${appState.volume}%`);
  const mute = $('#mute-button'); if (mute) mute.style.color = appState.muted ? 'var(--danger)' : 'var(--muted)';
  const autoNext = $('#auto-next-toggle'); if (autoNext) autoNext.checked = appState.autoNext;
  const captions = $('#captions-toggle'); if (captions) captions.setAttribute('aria-pressed', String(appState.subtitles));
  const hideVideo = $('#hide-video'); const hideLabel = hideVideo?.querySelector('span');
  if (hideLabel) hideLabel.textContent = appState.hidden ? t('showVideo') : t('hideVideo');
  const seekButton = $('#seek-button'); if (seekButton) seekButton.disabled = !song;
  const singerLine = $('#current-singer-line');
  const singerName = $('#current-singer-name');
  const activeSinger = Boolean(appState.singersEnabled && song?.singer);
  if (singerLine) singerLine.hidden = !activeSinger;
  if (singerName) singerName.textContent = activeSinger ? song.singer : '';
}
function renderQueue() {
  const list = $('#queue-list');
  if (!list) return;
  const queue = Array.isArray(appState.queue) ? appState.queue : [];
  const countNode = $('#queue-count');
  const durationNode = $('#queue-total-duration');
  const limitNode = $('#queue-limit-label');
  if (countNode) countNode.textContent = String(queue.length);
  if (limitNode) limitNode.textContent = `${queue.length} / ${MAX_QUEUE_ITEMS}`;
  const totalDuration = queue.reduce((total, song) => total + Math.max(0, Number(song?.duration) || 0), 0);
  if (durationNode) {
    const durationText = formatQueueDuration(totalDuration);
    const textNode = durationNode.querySelector('span');
    if (textNode) textNode.textContent = durationText;
    durationNode.setAttribute('aria-label', `${t('queueTotalDuration')}: ${durationText}`);
    durationNode.setAttribute('title', `${t('queueTotalDuration')}: ${durationText}`);
  }
  const playNextButton = $('#play-next');
  if (playNextButton) playNextButton.disabled = queue.length === 0;
  const manageButton = $('#manage-singers');
  if (manageButton) manageButton.classList.toggle('is-active', Boolean(appState.singersEnabled));
  if (!queue.length) {
    list.innerHTML = `<div class="empty-queue"><span class="queue-plus">＋</span><span>${t('queueEmpty')}</span></div>`;
    return;
  }
  list.innerHTML = queue.map((song, index) => {
    const singerControl = appState.singersEnabled ? `<div class="queue-singer-control"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3"></circle><path d="M3 20v-1.5A4.5 4.5 0 0 1 7.5 14h3A4.5 4.5 0 0 1 15 18.5V20"></path></svg><select class="queue-singer-select" data-index="${index}" aria-label="${escapeHtml(t('nowSinging'))}"><option value="">${escapeHtml(t('singerChoose'))}</option>${singerOptions.map(name => `<option value="${escapeHtml(name)}"${song.singer === name ? ' selected' : ''}>${escapeHtml(name)}</option>`).join('')}<option value="__add_singer__">${escapeHtml(t('singerAddNew'))}</option></select></div>` : '';
    return `<div class="queue-item" draggable="true" data-index="${index}" data-id="${escapeHtml(song.id)}"><span class="drag-handle" data-tooltip-i18n="tipQueueDrag"><svg viewBox="0 0 24 24"><path d="M9 5h.01M9 12h.01M9 19h.01M15 5h.01M15 12h.01M15 19h.01"></path></svg></span><img class="queue-thumb" src="${escapeHtml(song.thumbnail || '')}" alt="" loading="lazy"><div class="queue-song"><strong>${escapeHtml(song.title)}</strong><span>${escapeHtml(song.channel || '')} · ${durationLabel(song.duration)}</span>${singerControl}</div><div class="queue-item-actions"><button type="button" data-action="play" data-index="${index}" aria-label="${t('queuePlay')}"><svg viewBox="0 0 24 24"><path d="m8 5 11 7-11 7z"></path></svg></button><button type="button" class="delete-button" data-action="remove" data-index="${index}" aria-label="${t('queueRemove')}"><svg viewBox="0 0 448 512" class="svgIcon" aria-hidden="true"><path d="M135.2 17.7L128 32H32C14.3 32 0 46.3 0 64S14.3 96 32 96H416c17.7 0 32-14.3 32-32s-14.3-32-32-32H320l-7.2-14.3C307.4 6.8 296.3 0 284.2 0H163.8c-12.1 0-23.2 6.8-28.6 17.7zM416 128H32L53.2 467c1.6 25.3 22.6 45 47.9 45H346.9c25.3 0 46.3-19.7 47.9-45L416 128z"></path></svg><span class="delete-label">${t('queueRemove')}</span></button></div></div>`;
  }).join('');
  $$('.queue-item', list).forEach(item => {
    item.addEventListener('dragstart', event => {
      item.classList.add('dragging');
      event.dataTransfer.setData('text/plain', item.dataset.index);
      event.dataTransfer.effectAllowed = 'move';
    });
    item.addEventListener('dragend', () => $$('.queue-item', list).forEach(row => row.classList.remove('dragging', 'drag-over')));
    item.addEventListener('dragover', event => { event.preventDefault(); item.classList.add('drag-over'); });
    item.addEventListener('dragleave', () => item.classList.remove('drag-over'));
    item.addEventListener('drop', event => {
      event.preventDefault();
      const from = Number(event.dataTransfer.getData('text/plain'));
      const to = Number(item.dataset.index);
      if (from === to || !Number.isInteger(from) || from < 0 || from >= appState.queue.length) return;
      const [moved] = appState.queue.splice(from, 1);
      appState.queue.splice(to, 0, moved);
      persistState();
    });
  });
}
function renderHistory(filter='') {
  const section=$('#history-section'); if(!section)return;
  section.hidden=historyItems.length===0;
  const list=$('#history-list'); if(!list)return;
  const query=filter.trim().toLocaleLowerCase(); const filtered=historyItems.filter(item=>item.title.toLocaleLowerCase().includes(query));
  if(!filtered.length){list.innerHTML=`<div class="small-muted">${query?t('historyEmptyFiltered'):t('noHistory')}</div>`;return;}
  list.innerHTML=filtered.map(item=>`<button class="history-card" type="button" data-history-id="${escapeHtml(item.id)}" data-tooltip-i18n="tipHistoryResume"><img src="${escapeHtml(item.thumbnail||'')}" alt="" loading="lazy"><div class="history-card-body"><strong>${escapeHtml(item.title)}</strong><span>${t('resumeFrom')} ${formatTime(item.lastTimestamp)} · ${durationLabel(item.duration)}</span></div></button>`).join('');
  $$('.history-card',list).forEach(card=>card.addEventListener('click',()=>openHistoryItem(card.dataset.historyId)));
}
async function openHistoryItem(id) {
  const item=historyItems.find(entry=>entry.id===id); if(!item)return;
  const canResume=Number(item.lastTimestamp)>0 && (!item.duration || item.lastTimestamp<item.duration-5);
  const body=`<p>${t('historyResumeHint')}</p><p><strong>${escapeHtml(item.title)}</strong><br>${t('playedAt')}: ${new Date(item.playedAt).toLocaleString(appLanguage==='it'?'it-IT':'en-GB')}</p>`;
  const actions=[];
  if(canResume) actions.push({label:`${t('resumeFrom')} ${formatTime(item.lastTimestamp)}`,primary:true,value:'resume'});
  actions.push({label:t('restartFrom'),value:'restart'}); actions.push({label:t('cancel'),value:false});
  const choice=await openModal({title:t('resumeTitle'),body,symbol:'↺',actions});
  if(!choice)return;
  const doPlay=()=>setCurrentSong(item,choice==='resume'&&canResume?item.lastTimestamp:0);
  if(appState.song&&appState.isPlaying&&appState.song.id!==id){const confirmed=await confirmAction(t('confirmReplace'));if(confirmed)doPlay();}else doPlay();
}

function renderSingerManager() {
  const list = $('#singer-options-list');
  const count = $('#singer-options-count');
  const toggle = $('#singer-feature-toggle');
  const removeSelected = $('#remove-selected-singers');
  const clearAll = $('#clear-all-singers');
  if (count) count.textContent = `${singerOptions.length} / ${MAX_SINGER_OPTIONS}`;
  if (toggle && typeof appState !== 'undefined' && appState) toggle.checked = Boolean(appState.singersEnabled);
  if (!list) return;
  if (!singerOptions.length) {
    list.innerHTML = `<p class="singer-empty-state">${escapeHtml(t('singerNoNames'))}</p>`;
  } else {
    list.innerHTML = singerOptions.map((name, index) => `<label class="singer-option-row"><input type="checkbox" value="${escapeHtml(name)}"><span class="singer-option-index">${String(index + 1).padStart(2, '0')}</span><strong>${escapeHtml(name)}</strong><span class="singer-option-check" aria-hidden="true">✓</span></label>`).join('');
  }
  const selectedCount = $$('.singer-option-row input:checked', list).length;
  if (removeSelected) removeSelected.disabled = selectedCount === 0;
  if (clearAll) clearAll.disabled = singerOptions.length === 0;
  const addInput = $('#singer-new-name');
  const addButton = $('#singer-add-form button[type="submit"]');
  if (addInput) addInput.disabled = singerOptions.length >= MAX_SINGER_OPTIONS;
  if (addButton) addButton.disabled = singerOptions.length >= MAX_SINGER_OPTIONS;
}
function openSingerManager() {
  const layer = $('#singer-manager-layer');
  if (!layer) return;
  renderSingerManager();
  layer.hidden = false;
  document.body.classList.add('modal-open');
  $('#singer-new-name')?.focus();
}
function closeSingerManager() {
  const layer = $('#singer-manager-layer');
  if (layer) layer.hidden = true;
  if ($('#help-guide-layer')?.hidden !== false) document.body.classList.remove('modal-open');
}
function openHelpGuide() {
  const layer = $('#help-guide-layer');
  if (!layer) return;
  layer.hidden = false;
  document.body.classList.add('modal-open');
}
function closeHelpGuide() {
  const layer = $('#help-guide-layer');
  if (layer) layer.hidden = true;
  if ($('#singer-manager-layer')?.hidden !== false) document.body.classList.remove('modal-open');
}
function addSingerOption(rawName) {
  const name = String(rawName || '').trim().replace(/\s+/g, ' ').slice(0, 32);
  if (!name) { showToast(t('singerNameRequired'), 'warning'); return ''; }
  if (singerOptions.some(item => item.toLocaleLowerCase() === name.toLocaleLowerCase())) {
    showToast(t('singerDuplicate'), 'warning');
    return singerOptions.find(item => item.toLocaleLowerCase() === name.toLocaleLowerCase()) || '';
  }
  if (singerOptions.length >= MAX_SINGER_OPTIONS) { showToast(t('singerLimitReached'), 'warning'); return ''; }
  singerOptions.push(name);
  saveSingerOptions();
  showToast(t('singerAdded'), 'success');
  return name;
}
async function promptNewSinger() {
  const result = await openModal({
    title: t('addSinger'),
    body: `<label class="modal-input-label" for="modal-singer-name">${escapeHtml(t('addSingerLabel'))}</label><input id="modal-singer-name" class="input modal-text-input" type="text" maxlength="32" autocomplete="off" placeholder="${escapeHtml(t('singerNamePlaceholder'))}">`,
    symbol: '+',
    actions: [{ label:t('cancel'), value:false }, { label:t('addSinger'), primary:true, value:true }]
  });
  if (!result) return '';
  const input = $('#modal-singer-name');
  return addSingerOption(input?.value || '');
}
function setSingerFeatureEnabled(enabled) {
  if (!appState) return;
  appState.singersEnabled = Boolean(enabled);
  storageSet(APP_KEYS.singerEnabled, String(appState.singersEnabled));
  persistState();
  renderSingerManager();
  if (!appState.singersEnabled) hideProjectorSingerCue();
  showToast(t(appState.singersEnabled ? 'singerFeatureEnabled' : 'singerFeatureDisabled'), 'success');
}
function removeSingerOptions(names) {
  const removeSet = new Set(names);
  singerOptions = singerOptions.filter(name => !removeSet.has(name));
  if (appState?.queue) appState.queue.forEach(song => { if (removeSet.has(song.singer)) song.singer = ''; });
  if (appState?.song && removeSet.has(appState.song.singer)) appState.song.singer = '';
  saveSingerOptions();
  if (appState) { persistState(); updatePlayerPanel(); }
}
function hideProjectorSingerCue() {
  if (projectorSingerTimer) clearTimeout(projectorSingerTimer);
  projectorSingerTimer = null;
  const cue = $('#projector-singer-cue');
  if (!cue) return;
  cue.classList.remove('is-visible');
  setTimeout(() => { cue.hidden = true; }, 600);
  projectorSingerKey = null;
}
function showProjectorSingerCue() {
  const cue = $('#projector-singer-cue');
  const nameNode = $('#projector-singer-name');
  const song = projectorState?.song;
  if (!cue || !nameNode || !projectorState.singersEnabled || !song?.singer || projectorState.hidden || projectorState.presentation) {
    hideProjectorSingerCue();
    return;
  }
  const cueKey = `${song.id}:${song.singer}:${song.playbackToken || ''}`;
  if (projectorSingerKey === cueKey) return;
  projectorSingerKey = cueKey;
  if (projectorSingerTimer) clearTimeout(projectorSingerTimer);
  nameNode.textContent = song.singer;
  cue.hidden = false;
  cue.classList.remove('is-visible');
  requestAnimationFrame(() => cue.classList.add('is-visible'));
  projectorSingerTimer = setTimeout(() => {
    cue.classList.remove('is-visible');
    projectorSingerTimer = setTimeout(() => { cue.hidden = true; }, 600);
  }, 5200);
}

function renderSearchResults(results) {
  lastSearchResults = results;
  const list=$('#search-results');
  if(!results.length){list.innerHTML=`<div class="empty-state"><strong>${t('searchNoResults')}</strong></div>`;return;}
  list.innerHTML=results.map((song,index)=>`<article class="result-item" data-result-id="${escapeHtml(song.id)}"><div class="result-thumb-wrap"><img class="result-thumb" src="${escapeHtml(song.thumbnail||'')}" alt="" loading="lazy"></div><div class="result-info"><strong>${escapeHtml(song.title)}</strong><span>${escapeHtml(song.channel||t('channelUnknown'))}</span><small class="result-duration">${durationLabel(song.duration)}</small></div><div class="result-actions"><button class="mini-action" data-action="add" data-index="${index}" type="button" aria-label="${t('resultAdd')}"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"></path></svg></button><button class="mini-action" data-action="play" data-index="${index}" type="button" aria-label="${t('resultPlay')}"><svg viewBox="0 0 24 24"><path d="m8 5 11 7-11 7z"></path></svg></button></div></article>`).join('');
  const items=$$('.result-item',list);
  items.forEach((card,index)=>{
    const song=results[index]; let iframe=null; let previewTimer=null;
    card.addEventListener('pointerenter',()=>{clearTimeout(previewTimer);previewTimer=setTimeout(()=>{if(!card.isConnected)return;const wrap=$('.result-thumb-wrap',card);if(!wrap||iframe)return;iframe=document.createElement('iframe');iframe.title='Anteprima';iframe.allow='autoplay; encrypted-media';iframe.referrerPolicy='strict-origin-when-cross-origin';iframe.src=`https://www.youtube-nocookie.com/embed/${encodeURIComponent(song.id)}?autoplay=1&mute=1&controls=0&loop=1&playlist=${encodeURIComponent(song.id)}&playsinline=1&rel=0`;iframe.style.cssText='position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:8px';wrap.append(iframe);},550);});
    card.addEventListener('pointerleave',()=>{clearTimeout(previewTimer);iframe?.remove();iframe=null;});
  });
  $('#search-results').dataset.results=JSON.stringify(results);
}
function countdownLabel(milliseconds) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

function stopAntiSpamTicker() {
  if (antiSpamTick !== null) clearInterval(antiSpamTick);
  antiSpamTick = null;
}

function refreshAntiSpamUI() {
  if (!rateLimiter) return;
  const status = rateLimiter.getStatus();
  const badge = $('#anti-spam-badge');
  const layer = $('#anti-spam-layer');
  const input = $('#search-query');
  const submit = $('#search-submit');
  if (!badge || !layer || !input || !submit) return;

  if (!status.blocked) {
    rateLimiter.clearExpiredBlock();
    layer.hidden = true;
    if (!badge.hidden) {
      badge.classList.add('is-leaving');
      clearTimeout(antiSpamBadgeHideTimer);
      antiSpamBadgeHideTimer = setTimeout(() => { badge.hidden = true; badge.classList.remove('is-leaving'); }, 180);
    }
    input.disabled = false;
    submit.disabled = false;
    stopAntiSpamTicker();
    return;
  }

  input.disabled = true;
  submit.disabled = true;
  clearTimeout(antiSpamBadgeHideTimer);
  badge.classList.remove('is-leaving');
  badge.hidden = false;
  const badgeTimer = badge.querySelector('#anti-spam-badge-timer');
  const modalTimer = $('#anti-spam-modal-timer');
  const progressFill = $('#anti-spam-progress-fill');
  const message = $('#anti-spam-message');
  const timerText = countdownLabel(status.remainingMs);
  if (badgeTimer) badgeTimer.textContent = timerText;
  if (modalTimer) modalTimer.textContent = timerText;
  const ratio = Math.max(0, Math.min(1, status.remainingMs / Math.max(1, status.durationMs)));
  if (progressFill) progressFill.style.transform = `scaleX(${ratio})`;
  if (message) message.textContent = `${t('antiSpamMessage')} ${t('antiSpamPenalty').replace('{level}', String(status.penaltyStage))}.`;
  if (!antiSpamDismissed) layer.hidden = false;
}

function showAntiSpamBlock() {
  antiSpamDismissed = false;
  refreshAntiSpamUI();
  stopAntiSpamTicker();
  antiSpamTick = setInterval(refreshAntiSpamUI, 100);
}

function setupAntiSpamUI() {
  on('#anti-spam-dismiss', 'click', () => {
    antiSpamDismissed = true;
    $('#anti-spam-layer').hidden = true;
  });
  on('#anti-spam-badge', 'click', () => {
    antiSpamDismissed = false;
    $('#anti-spam-layer').hidden = false;
    refreshAntiSpamUI();
  });
  const status = rateLimiter?.getStatus();
  if (status?.blocked) showAntiSpamBlock();
  else refreshAntiSpamUI();
}

async function runSearch(query) {
  const clean = String(query || '').trim().replace(/\s+/g, ' ');
  if (!clean) return;
  const normalized = clean.toLocaleLowerCase();
  const searchInput = $('#search-query');
  const loadingNode = $('#search-loading');
  const resultsNode = $('#search-results');
  if (!searchInput || !loadingNode || !resultsNode) {
    console.error('SingTube: mancano uno o più elementi della ricerca nel DOM.');
    showToast(appLanguage === 'it' ? 'La sezione di ricerca non è disponibile in questa pagina.' : 'The search section is not available on this page.', 'error');
    return;
  }
  // Reuse the active request for the same term; never count a double submit as spam.
  if (activeSearchPromise && activeSearchQuery === normalized && !activeSearchController?.signal.aborted) return activeSearchPromise;

  // Direct video links do not hit search providers, so they bypass request throttling.
  if (rateLimiter && !extractYouTubeVideoId?.(clean)) {
    const gate = rateLimiter.check(clean);
    if (!gate.allowed) {
      activeSearchController?.abort();
      activeSearchController = null;
      activeSearchPromise = null;
      activeSearchQuery = '';
      showAntiSpamBlock();
      return;
    }
  }

  activeSearchController?.abort();
  const controller = new AbortController();
  activeSearchController = controller;
  activeSearchQuery = normalized;
  const sequence = ++activeSearchSequence;
  setSessionActive();
  searchInput.value = clean;
  loadingNode.hidden = false;
  resultsNode.innerHTML = '';

  const request = (async () => {
    try {
      const response = await searchManager.search(clean, { signal: controller.signal });
      if (sequence !== activeSearchSequence || controller.signal.aborted) return;
      renderSearchResults(response.results || []);
      if (response.direct && response.results[0]) {
        const directTrack = response.results[0];
        if (appState.song && appState.isPlaying && appState.song.id !== directTrack.id) {
          if (await confirmAction(t('confirmReplace')) && sequence === activeSearchSequence) setCurrentSong(directTrack);
        } else if (sequence === activeSearchSequence) {
          setCurrentSong(directTrack);
        }
        if (sequence === activeSearchSequence) showToast(t('directVideoLoaded'), 'success');
      }
    } catch (error) {
      if (sequence !== activeSearchSequence || controller.signal.aborted || error?.code === 'SEARCH_ABORTED' || error?.name === 'AbortError') return;
      const details = Array.isArray(error?.details) ? error.details : [];
      const diagnostics = details.length
        ? `<details class="server-diagnostics"><summary data-tooltip-i18n="tipDiagnostics">${appLanguage === 'it' ? 'Dettagli tecnici' : 'Technical details'} (${details.length})</summary><ul>${details.map(item => `<li><strong>${escapeHtml(item.source || item.server || 'Source')}</strong> — ${escapeHtml(item.code || 'ERROR')}${item.status ? ` (${item.status})` : ''}${item.message ? `: ${escapeHtml(item.message)}` : ''}</li>`).join('')}</ul></details>`
        : '';
      resultsNode.innerHTML = `<div class="search-error-card"><div class="search-error-icon">!</div><strong>${appLanguage === 'it' ? 'Ricerca non riuscita' : 'Search failed'}</strong><p>${escapeHtml(error?.message || t('searchError'))}</p>${diagnostics}<button type="button" class="button button-danger" data-action="open-api-settings" data-tooltip-i18n="tipOpenApiSettings">${appLanguage === 'it' ? 'Configura la tua API Key YouTube' : 'Configure your YouTube API key'}</button><a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener noreferrer">Google Cloud Console</a></div>`;
      resultsNode.dataset.results = '[]';
      showToast(error.message || t('searchError'), 'error');
      const expertSettings = $('#expert-settings'); if (expertSettings) expertSettings.open = true;
    } finally {
      if (sequence === activeSearchSequence) {
        loadingNode.hidden = true;
        activeSearchController = null;
        activeSearchPromise = null;
        activeSearchQuery = '';
      }
    }
  })();
  activeSearchPromise = request;
  return request;
}
function syncTooltipToggle() {
  const input = $('#tooltipsToggleInput');
  if (!input) return;
  input.checked = adminTooltipsEnabled;
  input.setAttribute('aria-pressed', String(adminTooltipsEnabled));
}
function setAdminTooltipsEnabled(enabled) {
  adminTooltipsEnabled = Boolean(enabled);
  storageSet(APP_KEYS.tooltips, String(adminTooltipsEnabled));
  syncTooltipToggle();
  const tooltip = $('#admin-tooltip');
  if (!adminTooltipsEnabled && tooltip) {
    clearTimeout(tooltipDelay);
    tooltip.hidden = true;
    activeTooltipTarget = null;
  }
}
function setupAdminTooltips() {
  const tooltip = $('#admin-tooltip');
  if (!tooltip) return;
  const hide = () => {
    clearTimeout(tooltipDelay);
    tooltip.hidden = true;
    activeTooltipTarget = null;
  };
  const show = (target, delay = 2000) => {
    clearTimeout(tooltipDelay);
    if (!adminTooltipsEnabled || !target?.dataset?.tooltipI18n) { hide(); return; }
    activeTooltipTarget = target;
    tooltipDelay = setTimeout(() => {
      if (!adminTooltipsEnabled || !target.isConnected) return;
      tooltip.textContent = t(target.dataset.tooltipI18n);
      tooltip.hidden = false;
      const rect = target.getBoundingClientRect();
      const width = Math.min(260, Math.max(150, tooltip.offsetWidth || 220));
      const left = Math.max(10, Math.min(window.innerWidth - width - 10, rect.left + rect.width / 2 - width / 2));
      const above = rect.top - tooltip.offsetHeight - 10;
      tooltip.style.left = `${left}px`;
      tooltip.style.top = `${above >= 10 ? above : Math.min(window.innerHeight - tooltip.offsetHeight - 10, rect.bottom + 10)}px`;
    }, delay);
  };
  document.addEventListener('pointerover', event => {
    const target = event.target.closest?.('[data-tooltip-i18n]');
    if (target && !target.contains(event.relatedTarget)) show(target);
  });
  document.addEventListener('pointerout', event => {
    const target = event.target.closest?.('[data-tooltip-i18n]');
    if (target && !target.contains(event.relatedTarget)) hide();
  });
  document.addEventListener('focusin', event => show(event.target.closest?.('[data-tooltip-i18n]'), 0));
  document.addEventListener('focusout', event => {
    if (event.target.closest?.('[data-tooltip-i18n]')) hide();
  });
  window.addEventListener('scroll', hide, true);
  window.addEventListener('resize', hide);
}
function updateSourceBadge(info={}) {
  if (Object.prototype.hasOwnProperty.call(info,'source')) lastSearchSource = info;
  const active = Object.prototype.hasOwnProperty.call(info,'source') ? info : lastSearchSource;
  const badge=$('#source-badge');if(!badge)return;
  if(active?.source){const source=active.source;const label=source.type==='youtube-api'?t('sourceOfficial'):source.type==='youtube-proxy'?t('sourceProxy'):source.type==='direct-link'?t('sourceDirect'):`${t('sourcePublic')} · ${source.serverName||source.label||''}`;badge.innerHTML=`<span class="status-dot"></span><span>${escapeHtml(label)}${active.fromCache?t('cacheSuffix'):''}</span>`;}
  else if(active && Object.prototype.hasOwnProperty.call(active,'source')) badge.innerHTML=`<span class="status-dot offline"></span><span>${t('sourceUnavailable')}</span>`;
  if (searchManager && $('#official-api-toggle')) { const state=searchManager.getState(); $('#official-api-toggle').checked=state.useOfficialApi; $('#api-key-status').textContent=state.hasApiKey?(state.useOfficialApi?t('apiLabelActive'):t('apiLabelInactive')):t('apiLabelNone'); $('#remove-api-key').disabled=!state.hasApiKey; }
}
async function setupApiSettings() {
  if (!searchManager) return;
  const update = state => {
    const toggle = $('#official-api-toggle'); if (toggle) toggle.checked = Boolean(state.useOfficialApi);
    const status = $('#api-key-status'); if (status) status.textContent = state.hasApiKey ? (state.useOfficialApi ? t('apiLabelActive') : t('apiLabelInactive')) : t('apiLabelNone');
    const remove = $('#remove-api-key'); if (remove) remove.disabled = !state.hasApiKey;
  };
  update(searchManager.getState());
  try { await searchManager.initialize(); } catch {}
  update(searchManager.getState());
}

function receiveAdminMessage(message) {
  const {type,payload={}}=message;
  if(type==='projector-online'){appState.projectorOnline=true;updateProjectorStatus();persistState(false);tabSync.send('state',appState);}
  if(type==='projector-offline'){appState.projectorOnline=false;appState.presentation=false;appState.hidden=false;updateProjectorStatus();persistState(false);updatePresentationControl();}
  if(type==='telemetry'){
    if(payload.songId && appState.song?.id===payload.songId){appState.currentTime=Math.max(0,Number(payload.currentTime)||0);if(Number(payload.duration)>0)appState.duration=Number(payload.duration);appState.isPlaying=Boolean(payload.isPlaying);appState.status=appState.isPlaying?'playing':'paused';updatePlayerPanel();if(Date.now()-lastHistoryPersist>5000){lastHistoryPersist=Date.now();updateLastHistoryTime();}}
  }
  if(type==='player-ended'){onPlaybackEnded();}
  if(type==='presentation-ended'){appState.presentation=false;appState.hidden=false;persistState();updatePresentationControl();if(!payload.manual)showToast(t('presentationEnded'),'success');}
  if(type==='request-state')tabSync.send('state',appState);
}
function openProjector() {
  const url = getProjectorUrl();
  if (projectorWindow && !projectorWindow.closed) {
    projectorWindow.focus();
    showToast(t('projectorOpened'), 'success');
    return;
  }
  // A plain _blank target opens a normal browser tab and is less likely to be
  // treated as an unsolicited popup by Chromium/Firefox.
  projectorWindow = window.open(url, '_blank');
  if (!projectorWindow) {
    showToast(appLanguage === 'it' ? 'Il browser ha bloccato la nuova scheda. Apri la proiezione tramite questo collegamento.' : 'The browser blocked the new tab. Open the projector using this link.', 'warning', { href: url, label: appLanguage === 'it' ? 'Apri proiezione' : 'Open projector' });
    return;
  }
  projectorWindow.focus();
  showToast(t('projectorOpened'), 'success');
}
async function closeProjector() {
  if(!appState.projectorOnline && !projectorWindow){showToast(t('projectorNotOpen'),'warning');return;}
  if(!await confirmAction(t('confirmCloseProjector')))return;
  pushCommand('close'); try{projectorWindow?.close();}catch{} projectorWindow=null; appState.projectorOnline=false;persistState(false);showToast(t('projectorClosed'),'success');
}
async function startPresentation() {
  if (appState.presentation) {
    appState.presentation = false;
    appState.hidden = false;
    persistState();
    pushCommand('stop-presentation');
    updatePresentationControl();
    showToast(t('presentationStopped'), 'success');
    return;
  }
  if (!appState.projectorOnline) { showToast(t('projectorNotOpen'), 'warning'); return; }
  if (!await confirmAction(t('confirmStartPresentation'))) return;
  appState.presentation = true;
  appState.hidden = true;
  persistState();
  pushCommand('presentation');
  updatePresentationControl();
  showToast(t('presentationStarted'), 'success');
}
function applyTelemetry(payload) { /* reserved for direct projector state refresh */ }

function setupAdminEvents() {
  on('#search-form', 'submit', e => {
    e.preventDefault();
    clearTimeout(searchDebounceTimer);
    const input = $('#search-query'); if (!input) return;
    const query = input.value.trim().replace(/\s+/g, ' ');
    const normalized = query.toLocaleLowerCase();
    const now = Date.now();
    if (!query) return;
    // Enter immediately after the 500ms auto-search should not submit the same request twice.
    if (normalized === lastAutoSearchQuery && now - lastAutoSearchAt < 1200) return;
    if (normalized === lastSearchSubmittedQuery && now - lastSearchSubmittedAt < 650) return;
    lastSearchSubmittedAt = now;
    lastSearchSubmittedQuery = normalized;
    lastDebouncedQuery = query;
    void runSearch(query);
  });
  on('#search-query', 'input', e => {
    clearTimeout(searchDebounceTimer);
    const query = e.currentTarget.value.trim().replace(/\s+/g, ' ');
    if (activeSearchPromise && query.toLocaleLowerCase() !== activeSearchQuery) activeSearchController?.abort();
    if (!query) { lastDebouncedQuery = ''; lastAutoSearchQuery = ''; return; }
    if (query === lastDebouncedQuery) return;
    searchDebounceTimer = setTimeout(() => {
      lastDebouncedQuery = query;
      lastAutoSearchAt = Date.now();
      lastAutoSearchQuery = query.toLocaleLowerCase();
      void runSearch(query);
    }, 500);
  });
  on('#search-query', 'keydown',e=>{if(e.key==='Escape')e.currentTarget.blur();});
  on('#search-results', 'click',async e=>{const btn=e.target.closest('button[data-action]');if(!btn)return;if (btn.dataset.action === 'open-api-settings') { const settings = $('#expert-settings'); const keyInput = $('#api-key-input'); if (settings) { settings.open = true; settings.scrollIntoView?.({ behavior: 'smooth', block: 'center' }); } keyInput?.focus?.(); return; }const results=JSON.parse($('#search-results').dataset.results||'[]');const song=results[Number(btn.dataset.index)];if(!song)return;if(btn.dataset.action==='add')void addToQueue(song);else if(btn.dataset.action==='play'){if(appState.song&&appState.isPlaying){if(await confirmAction(t('confirmReplace')))setCurrentSong(song);}else setCurrentSong(song);}});
  on('#queue-list', 'click',async e=>{const btn=e.target.closest('button[data-action]');if(!btn)return;const index=Number(btn.dataset.index);if(btn.dataset.action==='remove'){appState.queue.splice(index,1);persistState();showToast(t('queueRemoved'));}if(btn.dataset.action==='play')playQueued(index);});
  on('#queue-list', 'change', async e => { const select = e.target.closest('.queue-singer-select'); if (!select) return; const index = Number(select.dataset.index); const song = appState.queue[index]; if (!song) return; if (select.value === '__add_singer__') { const name = await promptNewSinger(); if (name) song.singer = name; renderQueue(); persistState(); return; } song.singer = select.value; persistState(); });
  on('#clear-queue', 'click',async()=>{if(!appState.queue.length)return;if(await confirmAction(t('confirmClearQueue'))){appState.queue=[];persistState();showToast(t('queueCleared'));}});
  on('#play-next', 'click',()=>playQueued(0));
  on('#open-projector', 'click',openProjector);
  on('#close-projector', 'click',closeProjector);
  on('#start-presentation', 'click',startPresentation);
  on('#hide-video', 'click',()=>{appState.hidden=!appState.hidden;persistState();pushCommand('hide',{hidden:appState.hidden});showToast(appState.hidden?t('projectorHidden'):t('projectorShown'));});
  on('#play-pause', 'click',togglePlayback);
  on('#skip-back', 'click',()=>updateSeek(Math.max(0,appState.currentTime-10)));
  on('#skip-forward', 'click',()=>updateSeek(Math.min(appState.duration||0,appState.currentTime+10)));
  on('#skip-track', 'click',skipTrack);
  on('#seek-slider', 'input',e=>{const value=Number(e.target.value);const percent=100*value/Math.max(1,Number(e.currentTarget.max));$('#current-time').textContent=formatTime(value);e.currentTarget.style.background=`linear-gradient(90deg,var(--accent) ${percent}%,var(--panel-soft) 0)`;const fill=$('#player-progress');if(fill)fill.style.width=`${percent}%`;});
  on('#seek-slider', 'change',e=>updateSeek(Number(e.target.value)));
  on('#seek-input', 'keydown',e=>{if(e.key==='Enter')$('#seek-button').click();});
  on('#seek-button', 'click',()=>{const value=parseTime($('#seek-input').value);if(value===null){showToast(t('jumpInvalid'),'error');return;}if(appState.duration&&value>appState.duration){showToast(t('jumpTooFar'),'error');return;}updateSeek(value);});
  on('#volume-slider', 'input',e=>{appState.volume=Number(e.target.value);appState.muted=appState.volume===0;$('#volume-value').textContent=`${appState.volume}%`;e.currentTarget.style.background=`linear-gradient(90deg,var(--accent) ${appState.volume}%,var(--panel-soft) 0)`;pushCommand('volume',{volume:appState.volume});persistState();});
  on('#mute-button', 'click',()=>{appState.muted=!appState.muted;pushCommand('mute',{muted:appState.muted});persistState();});
  on('#auto-next-toggle', 'change',e=>{appState.autoNext=e.target.checked;persistState();pushCommand('auto-next',{enabled:appState.autoNext});});
  on('#captions-toggle', 'click',()=>{appState.subtitles=!appState.subtitles;persistState();pushCommand('captions',{enabled:appState.subtitles});});
  on('#history-filter', 'input',e=>renderHistory(e.target.value));
  on('#clear-history', 'click',async()=>{if(!historyItems.length)return;if(await confirmAction(t('confirmClearHistory'))){historyItems=[];storeJson(APP_KEYS.history,historyItems);renderHistory();}});
  on('#theme-toggle', 'change', event => setTheme(event.currentTarget.checked ? 'dark' : 'light'));
  on('#language-flag', 'click', toggleLanguageWithAnimation);
  on('#api-help-button', 'click', event => { event.preventDefault(); event.stopPropagation(); const popover = $('#api-popover'); if (popover) popover.hidden = !popover.hidden; });
  on('#save-api-key', 'click',async()=>{const key=$('#api-key-input').value.trim();if(!key){showToast(t('apiKeyEmpty'),'error');return;}const button=$('#save-api-key');button.disabled=true;button.textContent=appLanguage==='it'?'Verifica…':'Checking…';try{await searchManager.setApiKey(key);$('#api-key-input').value='';await setupApiSettings();showToast(t('apiSaved'),'success');}catch(error){showToast(error.message||t('searchError'),'error');}finally{button.disabled=false;button.textContent=t('verifySave');}});
  on('#official-api-toggle', 'change',async e=>{const enabled=e.target.checked;try{await searchManager.setOfficialApiEnabled(enabled);await setupApiSettings();}catch(error){e.target.checked=false;showToast(error.message||t('apiToggleMissing'),'error');await setupApiSettings();}});
  on('#api-key-visibility', 'click',()=>{const input=$('#api-key-input');if(!input)return;input.type=input.type==='password'?'text':'password';updateApiKeyVisibilityLabel();});
  on('#remove-api-key', 'click',()=>{searchManager.clearApiKey();$('#api-key-input').value='';setupApiSettings();showToast(t('apiRemoved'),'success');});
  on('#manage-singers', 'click', openSingerManager);
  on('#singer-manager-close', 'click', closeSingerManager);
  $$('[data-singer-manager-close]').forEach(node => node.addEventListener('click', closeSingerManager));
  on('#singer-feature-toggle', 'change', event => setSingerFeatureEnabled(event.currentTarget.checked));
  on('#singer-add-form', 'submit', event => { event.preventDefault(); const input = $('#singer-new-name'); const added = addSingerOption(input?.value || ''); if (added && input) { input.value = ''; input.focus(); } });
  on('#singer-options-list', 'change', () => { const selected = $$('.singer-option-row input:checked', $('#singer-options-list')).length; const button = $('#remove-selected-singers'); if (button) button.disabled = selected === 0; });
  on('#remove-selected-singers', 'click', async () => { const selected = $$('.singer-option-row input:checked', $('#singer-options-list')).map(input => input.value); if (!selected.length) return; removeSingerOptions(selected); showToast(t('singerRemoved'), 'success'); });
  on('#clear-all-singers', 'click', async () => { if (!singerOptions.length) return; if (!await confirmAction(t('clearAllNames'))) return; removeSingerOptions([...singerOptions]); showToast(t('singerAllRemoved'), 'success'); });
  on('#open-help-guide', 'click', openHelpGuide);
  on('#guide-close', 'click', closeHelpGuide);
  $$('[data-guide-close]').forEach(node => node.addEventListener('click', closeHelpGuide));
  on('#privacy-open', 'click',()=>openModal({title:t('privacyTitle'),body:t('privacyBody'),symbol:'◈',actions:[{label:t('close'),primary:true,value:true}]}));
  on('#copy-projector-link', 'click',async()=>{const url=getProjectorUrl();try{await navigator.clipboard.writeText(url);showToast(t('projectorLinkCopied'),'success');}catch{showToast(url,'info');}});
  on('#mobile-notice-close', 'click',()=>{$('#mobile-notice').hidden=true;storageSet(APP_KEYS.mobileNotice,'1');});
  $$('[data-modal-close]').forEach(el=>el.addEventListener('click',()=>closeModal(false)));
  window.addEventListener('keydown', e => { if (e.key === 'Escape') { const modal = $('#modal-layer'); if (modal && !modal.hidden) closeModal(false); const popover = $('#api-popover'); if (popover) popover.hidden = true; closeSingerManager(); closeHelpGuide(); } });
  window.addEventListener('beforeunload',e=>{if(appState.projectorOnline||appState.queue.length){e.preventDefault();e.returnValue='';}});
}

async function initAdmin() {
  const adminRoot = $('#admin-app');
  const projectorRoot = $('#projector-app');
  if (!adminRoot || !projectorRoot) { console.error('SingTube: struttura Admin/Proiezione incompleta.'); return; }
  try {
  adminRoot.hidden=false; projectorRoot.hidden=true;
  document.title='SingTube';
  $$('.editorial-image img').forEach(image => {
    const hideMissingImage = () => { if (!image.naturalWidth) image.hidden = true; };
    if (image.complete) hideMissingImage();
    else image.addEventListener('error', hideMissingImage, { once: true });
  });
  appState={...defaultAppState(),...safeJson(APP_KEYS.liveState,{})};
  const storedQueue = safeJson(APP_KEYS.queue, appState.queue || []);
  appState.queue = Array.isArray(storedQueue) ? storedQueue.slice(0, MAX_QUEUE_ITEMS) : [];
  singerOptions = normalizeSingerOptions(safeJson(APP_KEYS.singers, []));
  storeJson(APP_KEYS.singers, singerOptions);
  appState.singersEnabled = storageGet(APP_KEYS.singerEnabled) !== 'false';
  appState.projectorOnline=false;
  const storedHistory = safeJson(APP_KEYS.history, []);
  historyItems = Array.isArray(storedHistory) ? storedHistory.slice(0, 20) : [];
  storeJson(APP_KEYS.history, historyItems);
  adminTooltipsEnabled = true;
  setTheme(storageGet(APP_KEYS.theme) || 'dark');
  setLanguage(storageGet(APP_KEYS.language) || appLanguage || 'it');
  const yearNode = $('#year'); if (yearNode) yearNode.textContent = String(new Date().getFullYear());
  sessionStartedAt = Date.now();
  const updateClock = () => { const clock = $('#session-clock'); if (!clock) return; clock.textContent = formatQueueDuration(Math.floor((Date.now() - sessionStartedAt) / 1000)); };
  updateClock();
  if (sessionClockTimer) clearInterval(sessionClockTimer);
  sessionClockTimer = setInterval(updateClock, 1000);
  tabSync=new TabSync(receiveAdminMessage);
  tabSync.send('request-state');
  searchManager = new (YouTubeSearchManager || UnavailableSearchManager)({ onNotice: toastFromSearch, onSourceChange: updateSourceBadge });
  if (!YouTubeSearchManager) { console.error('SingTube: searchEngine.global.js non caricato; modalità degradata attiva.'); showToast('Modulo di ricerca non caricato: controlli, tema e proiezione restano disponibili.', 'warning'); }
  rateLimiter = RateLimiter ? new RateLimiter() : null;
  setupAdminEvents();
  setupAntiSpamUI();
  setupAdminTooltips();
  await setupApiSettings();
  renderQueue();renderHistory();renderSingerManager();updatePlayerPanel();updateProjectorStatus();updatePresentationControl();
  const savedState=safeJson(APP_KEYS.liveState,null);if(savedState&&savedState.song){tabSync.send('state',appState);}
  if(location.protocol === 'file:') showToast('Stai aprendo il file direttamente: interfaccia e controlli locali funzionano, ma ricerca remota e sincronizzazione tra schede richiedono l’URL HTTPS di GitHub Pages o un server locale (Live Server) per i limiti CORS del browser.','warning');
  if(isMobileDevice()&&!storageGet(APP_KEYS.mobileNotice) && $('#mobile-notice')) $('#mobile-notice').hidden=false;
  } catch (error) { console.error('SingTube: errore durante l’avvio Admin.', error); showToast(`Errore di avvio: ${error?.message || 'controlla la console del browser'}`, 'error'); }
}

// ---------- Projection tab and YouTube IFrame Player ----------
let player=null;let playerReady=false;let lastLoadedVideoId=null;let projectorState=defaultAppState();let projectorSync;let telemetryTimer=null;let presentationFrame=null;let presentationStartedAt=0;let presentationLanguage='it';let shouldResumeAfterIntro=false;
function loadYouTubeApi() {
  if(window.YT?.Player)return Promise.resolve(window.YT);
  return new Promise((resolve,reject)=>{
    const prior=window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady=()=>{prior?.();resolve(window.YT);};
    if(!document.querySelector(`script[src="${YT_IFRAME_API}"]`)){const script=document.createElement('script');script.src=YT_IFRAME_API;script.async=true;script.onerror=()=>reject(new Error('YouTube API unavailable'));document.head.append(script);}
    setTimeout(()=>{if(!window.YT?.Player)reject(new Error('YouTube player timeout'));},15000);
  });
}
async function ensurePlayer() {
  if(player||!projectorState.song)return;
  try {
    const YT=await loadYouTubeApi();
    if(player||!projectorState.song)return;
    player=new YT.Player('youtube-player',{height:'100%',width:'100%',videoId:projectorState.song.id,playerVars:{autoplay:1,controls:1,rel:0,modestbranding:1,playsinline:1,enablejsapi:1,iv_load_policy:3,fs:1,origin:location.origin},events:{onReady:onPlayerReady,onStateChange:onPlayerStateChange,onError:onPlayerError}});
  } catch {showProjectorToast(t('playerError'));}
}
function onPlayerReady() {
  playerReady=true;lastLoadedVideoId=projectorState.song?.id||null;
  applyPlayerSettings();
  if(projectorState.currentTime>0)player.seekTo(projectorState.currentTime,true);
  if(projectorState.isPlaying)player.playVideo();else player.pauseVideo();
  startTelemetry();
}
function onPlayerStateChange(event) {
  if(!window.YT)return;
  if(event.data===window.YT.PlayerState.ENDED)projectorSync.send('player-ended',{songId:projectorState.song?.id});
  if(event.data===window.YT.PlayerState.PLAYING)projectorState.isPlaying=true;
  if(event.data===window.YT.PlayerState.PAUSED)projectorState.isPlaying=false;
  projectorState.status=projectorState.isPlaying?'playing':'paused';
}
function onPlayerError() { showProjectorToast(t('playerError')); }
function applyPlayerSettings() {
  if(!playerReady||!player)return;
  player.setVolume(Number(projectorState.volume)||0);
  if(projectorState.muted)player.mute();else player.unMute();
  if(projectorState.subtitles){try{player.loadModule('captions');player.setOption('captions','track',{languageCode:presentationLanguage==='it'?'it':'en'});}catch{}}
  else {try{player.unloadModule('captions');}catch{}}
}
function startTelemetry() {
  if(telemetryTimer)clearInterval(telemetryTimer);
  telemetryTimer=setInterval(()=>{
    if(!playerReady||!player||!projectorState.song)return;
    let currentTime=0,duration=Number(projectorState.song.duration)||0,isPlaying=projectorState.isPlaying;
    try{currentTime=player.getCurrentTime()||0;duration=player.getDuration()||duration;const state=player.getPlayerState();isPlaying=state===window.YT.PlayerState.PLAYING;}catch{}
    projectorState.currentTime=currentTime;projectorState.duration=duration;projectorState.isPlaying=isPlaying;
    projectorSync.send('telemetry',{songId:projectorState.song.id,currentTime,duration,isPlaying});
  },800);
}
function showProjectorPanels() {
  const intro=Boolean(projectorState.presentation);
  const hasSong=Boolean(projectorState.song);
  const covered=Boolean(projectorState.hidden||intro);
  $('#presentation-view').hidden=!intro;
  // Keep the iframe laid out under the branded standby layer: display:none can
  // cause some browsers to suspend an embedded player and lose live progress.
  $('#projector-player-view').hidden=!hasSong;
  $('#projector-player-view').classList.toggle('covered',covered);
  $('#projector-standby').hidden=(hasSong&&!projectorState.hidden)||intro;
}
function renderProjectorState() {
  showProjectorPanels();
  showProjectorSingerCue();
  if(projectorState.presentation){if(!presentationFrame)startCanvasPresentation();return;}
  stopCanvasPresentation();
  if(!projectorState.song){if(playerReady&&player){try{player.stopVideo();}catch{}}return;}
  ensurePlayer();
  if(playerReady&&player&&lastLoadedVideoId!==projectorState.song.id){lastLoadedVideoId=projectorState.song.id;player.loadVideoById({videoId:projectorState.song.id,startSeconds:projectorState.currentTime||0});}
  else if(playerReady&&player)applyPlayerSettings();
}
function handleProjectorMessage(message) {
  const {type,payload={}}=message;
  if(type==='language'){appLanguage=payload.language==='en'?'en':'it';presentationLanguage=appLanguage;storageSet(APP_KEYS.language,appLanguage);setLanguage(appLanguage);return;}
  if(type==='request-state'){projectorSync.send('projector-online');projectorSync.send('telemetry',{songId:projectorState.song?.id,currentTime:projectorState.currentTime,duration:projectorState.duration,isPlaying:projectorState.isPlaying});return;}
  if(type==='state'){
    const oldId=projectorState.song?.id;const oldPlaybackToken=projectorState.song?.playbackToken;projectorState={...projectorState,...payload};
    if(oldId!==projectorState.song?.id || oldPlaybackToken!==projectorState.song?.playbackToken){lastLoadedVideoId=null;if(projectorState.song)projectorState.isPlaying=true;}
    presentationLanguage=appLanguage;renderProjectorState();
  }
  if(type==='command'){
    const {command}=payload;
    if(command==='close'){projectorSync.send('projector-offline');window.close();}
    if(command==='play'){projectorState.isPlaying=true;try{player?.playVideo();}catch{}}
    if(command==='pause'){projectorState.isPlaying=false;try{player?.pauseVideo();}catch{}}
    if(command==='seek'&&playerReady){try{player.seekTo(Math.max(0,Math.min(Number(payload.seconds)||0,player.getDuration()||0)),true);}catch{}}
    if(command==='volume'){projectorState.volume=payload.volume;applyPlayerSettings();}
    if(command==='mute'){projectorState.muted=payload.muted;applyPlayerSettings();}
    if(command==='captions'){projectorState.subtitles=payload.enabled;applyPlayerSettings();}
    if(command==='hide'){projectorState.hidden=payload.hidden;renderProjectorState();}
    if(command==='presentation'){projectorState.presentation=true;projectorState.hidden=true;renderProjectorState();}
    if(command==='stop-presentation'){projectorState.presentation=false;projectorState.hidden=false;stopCanvasPresentation();renderProjectorState();projectorSync.send('presentation-ended',{manual:true});}
    if(command==='stop'){projectorState.song=null;projectorState.isPlaying=false;renderProjectorState();}
  }
}
function initProjector() {
  const adminRoot = $('#admin-app'); const projectorRoot = $('#projector-app');
  if (!adminRoot || !projectorRoot) { console.error('SingTube: struttura proiettore incompleta.'); return; }
  adminRoot.hidden=true; projectorRoot.hidden=false;
  document.title='SingTube : Proiezione';document.body.dataset.theme='dark';
  appLanguage=storageGet(APP_KEYS.language)||'it';setLanguage(appLanguage);
  projectorState={...defaultAppState(),...safeJson(APP_KEYS.liveState,{})};projectorState.singersEnabled=storageGet(APP_KEYS.singerEnabled)!=='false';projectorState.projectorOnline=true;
  projectorSync=new TabSync(handleProjectorMessage);
  updatePresentationAudioButton();
  projectorSync.send('projector-online');projectorSync.send('request-state');
  window.addEventListener('beforeunload',()=>{projectorSync.send('projector-offline');if(telemetryTimer)clearInterval(telemetryTimer);stopCanvasPresentation();});
  renderProjectorState();
}


let presentationAudioContext = null;
let presentationAudioMaster = null;
let presentationAudioEnabled = false;
function updatePresentationAudioButton() {
  const button = $('#presentation-audio-toggle');
  const label = $('#presentation-audio-label');
  if (!button || !label) return;
  const key = presentationAudioEnabled ? 'disableIntroSound' : 'enableIntroSound';
  label.textContent = t(key);
  button.dataset.tooltipI18n = key;
  button.setAttribute('aria-label', t(key));
  button.setAttribute('aria-pressed', String(presentationAudioEnabled));
}
function getPresentationAudioContext() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) throw new Error(t('audioUnavailable'));
  if (!presentationAudioContext) {
    presentationAudioContext = new AudioContextClass();
    presentationAudioMaster = presentationAudioContext.createGain();
    presentationAudioMaster.gain.value = 0;
    presentationAudioMaster.connect(presentationAudioContext.destination);
  }
  return presentationAudioContext;
}
function playPresentationTone(frequency, startAt, duration, type='sine', volume=.16) {
  if (!presentationAudioContext || !presentationAudioMaster || !presentationAudioEnabled) return;
  const ctx = presentationAudioContext;
  const oscillator = ctx.createOscillator();
  const envelope = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, startAt);
  envelope.gain.setValueAtTime(.0001, startAt);
  envelope.gain.exponentialRampToValueAtTime(volume, startAt + .035);
  envelope.gain.exponentialRampToValueAtTime(.0001, startAt + duration);
  oscillator.connect(envelope);
  envelope.connect(presentationAudioMaster);
  oscillator.start(startAt);
  oscillator.stop(startAt + duration + .04);
  oscillator.onended = () => { try { oscillator.disconnect(); envelope.disconnect(); } catch {} };
}
function playPresentationSoundCue() {
  if (!presentationAudioEnabled || !presentationAudioContext || presentationAudioContext.state !== 'running') return;
  const now = presentationAudioContext.currentTime + .04;
  const notes = [
    [392, 0, .34], [523.25, .26, .34], [659.25, .52, .42],
    [783.99, 1.02, .44], [659.25, 1.52, .34], [783.99, 1.78, .34], [987.77, 2.08, .72]
  ];
  notes.forEach(([frequency, offset, duration], index) => {
    playPresentationTone(frequency, now + offset, duration, index > 4 ? 'triangle' : 'sine', .11);
    if (index === 2 || index === 6) playPresentationTone(frequency / 2, now + offset, duration * 1.15, 'sine', .045);
  });
}
async function togglePresentationAudio() {
  const button = $('#presentation-audio-toggle');
  if (!button) return;
  if (presentationAudioEnabled) {
    presentationAudioEnabled = false;
    if (presentationAudioContext && presentationAudioMaster) {
      presentationAudioMaster.gain.setTargetAtTime(0, presentationAudioContext.currentTime, .06);
    }
    updatePresentationAudioButton();
    showProjectorToast(t('audioDisabled'));
    return;
  }
  try {
    const ctx = getPresentationAudioContext();
    await ctx.resume();
    if (ctx.state !== 'running') throw new Error(t('audioUnavailable'));
    presentationAudioEnabled = true;
    presentationAudioMaster.gain.setTargetAtTime(.72, ctx.currentTime, .08);
    updatePresentationAudioButton();
    playPresentationSoundCue();
    showProjectorToast(t('audioEnabled'));
  } catch (error) {
    presentationAudioEnabled = false;
    updatePresentationAudioButton();
    showProjectorToast(error?.message || t('audioUnavailable'));
  }
}
function fadePresentationAudioOut() {
  if (presentationAudioContext && presentationAudioMaster) {
    try { presentationAudioMaster.gain.setTargetAtTime(0, presentationAudioContext.currentTime, .12); } catch {}
  }
}

// Canvas intro: opening theatre curtains, animated welcome type and a drawn stage microphone.
function startCanvasPresentation() {
  const canvas=$('#presentation-canvas');if(!canvas)return;
  presentationStartedAt=performance.now();presentationLanguage=storageGet(APP_KEYS.language)||'it';
  updatePresentationAudioButton();
  if (presentationAudioEnabled && presentationAudioContext?.state === 'running') {
    presentationAudioMaster?.gain.setTargetAtTime(.72, presentationAudioContext.currentTime, .08);
    playPresentationSoundCue();
  }
  if (presentationFrame) cancelAnimationFrame(presentationFrame);
  if (presentationResizeHandler) window.removeEventListener('resize', presentationResizeHandler);
  const ctx=canvas.getContext('2d');if(!ctx)return;
  presentationResizeHandler=()=>{const rect=canvas.getBoundingClientRect();const dpr=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.floor(rect.width*dpr);canvas.height=Math.floor(rect.height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);};
  presentationResizeHandler();window.addEventListener('resize',presentationResizeHandler,{passive:true});
  const W=()=>canvas.clientWidth,H=()=>canvas.clientHeight;
  const ease=x=>{x=Math.max(0,Math.min(1,x));return 1-Math.pow(1-x,3);};
  function drawMic(c,x,y,scale,alpha){c.save();c.globalAlpha=alpha;c.translate(x,y);c.rotate(-.16);c.scale(scale,scale);const g=c.createLinearGradient(-18,-45,15,45);g.addColorStop(0,'#f5f2fb');g.addColorStop(.3,'#8e899b');g.addColorStop(.57,'#302b3b');g.addColorStop(1,'#d7d1e4');c.shadowColor='rgba(0,0,0,.4)';c.shadowBlur=22;c.fillStyle=g;c.beginPath();c.roundRect(-13,-49,26,65,13);c.fill();c.shadowBlur=0;c.strokeStyle='#f0edf8';c.lineWidth=1;c.stroke();c.save();c.beginPath();c.roundRect(-10,-45,20,33,10);c.clip();for(let i=-9;i<=9;i+=3){c.strokeStyle='rgba(36,32,45,.8)';c.lineWidth=.8;c.beginPath();c.moveTo(i,-44);c.lineTo(i, -11);c.stroke();}for(let j=-41;j<=-13;j+=4){c.strokeStyle='rgba(45,40,52,.65)';c.beginPath();c.moveTo(-11,j);c.lineTo(11,j);c.stroke();}c.restore();c.strokeStyle='#bbb4cb';c.lineWidth=2;c.beginPath();c.moveTo(-11,18);c.lineTo(11,18);c.moveTo(-10,22);c.lineTo(10,22);c.stroke();c.beginPath();c.moveTo(0,16);c.lineTo(0,28);c.stroke();c.strokeStyle='#a79bbf';c.lineWidth=2.2;c.beginPath();c.moveTo(0,28);c.bezierCurveTo(8,48,28,40,33,29);c.stroke();c.restore();}
  function frame(now){
    const w=W(),h=H(),elapsed=(now-presentationStartedAt)/1000;
    ctx.clearRect(0,0,w,h);
    const bg=ctx.createRadialGradient(w*.5,h*.45,10,w*.5,h*.5,Math.max(w,h)*.8);bg.addColorStop(0,'#302044');bg.addColorStop(.48,'#171125');bg.addColorStop(1,'#080710');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    // stage floor and soft spotlights
    for(let i=0;i<5;i++){const x=w*(.12+i*.19);const beam=ctx.createLinearGradient(x,0,x+(i-2)*45,h*.9);beam.addColorStop(0,'rgba(187,151,244,.14)');beam.addColorStop(1,'rgba(181,157,231,0)');ctx.fillStyle=beam;ctx.beginPath();ctx.moveTo(x-25,0);ctx.lineTo(x+25,0);ctx.lineTo(x+(i-2)*90,h*.85);ctx.lineTo(x+(i-2)*90-100,h*.85);ctx.fill();}
    const floorY=h*.82;const floor=ctx.createLinearGradient(0,floorY,0,h);floor.addColorStop(0,'#4a315c');floor.addColorStop(1,'#100b1b');ctx.fillStyle=floor;ctx.fillRect(0,floorY,w,h-floorY);
    ctx.strokeStyle='rgba(207,181,255,.24)';ctx.lineWidth=1;for(let i=0;i<13;i++){const x=w*i/12;ctx.beginPath();ctx.moveTo(w*.5,floorY);ctx.lineTo(x,h);ctx.stroke();}
    ctx.fillStyle='#c5a6fa';for(let i=0;i<18;i++){ctx.beginPath();ctx.arc(w*(.08+i*.049),floorY+7,2.4,0,Math.PI*2);ctx.fill();}
    // drifting dust
    for(let i=0;i<26;i++){const x=(i*173+elapsed*12*(i%3+1))%w;const y=(i*89+Math.sin(elapsed*.55+i)*22)%h*.82;ctx.fillStyle=`rgba(222,207,255,${.045+.075*Math.abs(Math.sin(elapsed+i))})`;ctx.beginPath();ctx.arc(x,y,(i%3)*.55+.55,0,Math.PI*2);ctx.fill();}
    // curtains part away over 3.4 sec
    const open=ease(elapsed/3.5);const curtainWidth=w*.5*(1-open)+w*.025;
    const drawCurtain=(x,flip)=>{ctx.save();ctx.translate(flip?w:0,0);ctx.scale(flip?-1:1,1);const grad=ctx.createLinearGradient(0,0,curtainWidth,0);grad.addColorStop(0,'#24142f');grad.addColorStop(.38,'#705083');grad.addColorStop(.7,'#45264f');grad.addColorStop(1,'#1d1228');ctx.fillStyle=grad;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(curtainWidth,0);ctx.lineTo(curtainWidth*.94,h*.9);ctx.quadraticCurveTo(curtainWidth*.46,h*.96,0,h*.9);ctx.closePath();ctx.fill();ctx.strokeStyle='rgba(221,199,255,.16)';for(let p=0;p<9;p++){const px=p*curtainWidth/8;ctx.beginPath();ctx.moveTo(px,0);ctx.bezierCurveTo(px+curtainWidth*.03,h*.3,px-curtainWidth*.02,h*.65,px,h*.91);ctx.stroke();}ctx.restore();};
    drawCurtain(0,false);drawCurtain(0,true);
    // valance
    ctx.fillStyle='#24132f';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(w,0);ctx.lineTo(w,h*.07);for(let i=10;i>=0;i--)ctx.quadraticCurveTo(w*i/10-w*.025,h*.13,w*(i-.5)/10,h*.075);ctx.lineTo(0,0);ctx.fill();
    if(elapsed>1.3){const a=ease((elapsed-1.3)/1.2);ctx.save();ctx.globalAlpha=a;ctx.textAlign='center';ctx.fillStyle='#eee5ff';ctx.font=`600 ${Math.max(17,w*.025)}px Manrope, sans-serif`;ctx.letterSpacing='0.16em';ctx.fillText(presentationLanguage==='it'?'BENVENUTI ALLA SERATA':'WELCOME TO THE NIGHT',w*.5,h*.31);ctx.restore();}
    const titleProgress=ease((elapsed-2.6)/1.0);if(elapsed>2.6){ctx.save();ctx.globalAlpha=titleProgress;ctx.textAlign='center';ctx.shadowColor='rgba(185,145,250,.48)';ctx.shadowBlur=30;ctx.fillStyle='#f7f3ff';ctx.font=`800 ${Math.min(88,w*.09)}px Manrope, sans-serif`;ctx.fillText('KARAOKE',w*.5,h*.52+Math.sin(elapsed*3)*3);ctx.shadowBlur=0;ctx.fillStyle='#c9b8e9';ctx.font=`500 ${Math.max(11,w*.018)}px Manrope, sans-serif`;ctx.letterSpacing='.18em';ctx.fillText(presentationLanguage==='it'?'LA VOCE È VOSTRA. LA SCENA È VOSTRA.':'YOUR VOICE. YOUR STAGE.',w*.5,h*.61);ctx.textAlign='center';ctx.shadowColor='rgba(12,7,22,.38)';ctx.shadowBlur=9;ctx.fillStyle='#f4ecff';ctx.font=`700 ${Math.min(27,Math.max(16,w*.02))}px Manrope, sans-serif`;ctx.letterSpacing='.025em';ctx.fillText('Giuseppe Caldarola',w*.56,h*.69);ctx.restore();}
    if(elapsed>3.1){const micA=ease((elapsed-3.1)/.8);drawMic(ctx,w*.76,h*.48+Math.sin(elapsed*1.6)*3,.78,micA);}
    if(elapsed<8.8)presentationFrame=requestAnimationFrame(frame);else{presentationFrame=null;stopCanvasPresentation();projectorState.presentation=false;projectorState.hidden=false;renderProjectorState();projectorSync.send('presentation-ended');}
  }
  presentationFrame=requestAnimationFrame(frame);
}
function stopCanvasPresentation(){if(presentationFrame){cancelAnimationFrame(presentationFrame);presentationFrame=null;}if(presentationResizeHandler){window.removeEventListener('resize',presentationResizeHandler);presentationResizeHandler=null;}fadePresentationAudioOut();}

const mode = new URLSearchParams(location.search).get('mode');
if (mode === 'projector') { try { initProjector(); } catch (error) { console.error('SingTube: errore nella proiezione.', error); showProjectorToast(error?.message || 'Errore nella proiezione.'); } }
else { initAdmin().catch(error => { console.error('SingTube: errore fatale in Admin.', error); showToast(error?.message || 'Errore durante l’avvio di SingTube.', 'error'); }); }
