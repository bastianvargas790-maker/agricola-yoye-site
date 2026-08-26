(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  const normal = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const numberOrNull = value => value === '' || value == null || !Number.isFinite(Number(value)) ? null : Number(value);
  const finite = value => value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value));
  const dateLabel = value => value ? new Intl.DateTimeFormat('es-CL', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(`${value}T12:00:00`)) : 'Sin información';
  const gvizDateLabel = value => {
    if (value === null || value === undefined || value === '') return null;
    const match = /^Date\((\d+),(\d+),(\d+)/.exec(String(value));
    if (match) {
      const [, year, month, day] = match.map(Number);
      return new Intl.DateTimeFormat('es-CL', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(year, month, day, 12));
    }
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? String(value) : new Intl.DateTimeFormat('es-CL', { day: '2-digit', month: 'short', year: 'numeric' }).format(parsed);
  };
  const formatHa = value => finite(value) ? `${Number(value).toLocaleString('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ha` : 'Sin información';
  const fmt = (value, digits = 1) => finite(value) ? Number(value).toLocaleString('es-CL', { maximumFractionDigits: digits }) : '—';
  const unique = values => [...new Set(values.filter(Boolean).map(value => String(value).trim()))].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
  const todayIso = () => new Date().toISOString().slice(0, 10);
  const CALICATAS_APP_URL = 'https://bastianvargas790-maker.github.io/-ficha-cerezo-agricola-yoye./calicatas/registro-v16.html?release=dedicated-v21-2';
  const AFORO_APP_URL = 'https://bastianvargas790-maker.github.io/-ficha-cerezo-agricola-yoye./aforo-rinconada/index.html';
  const CALICATA_PROFILES = [['linea_izquierda','Línea izquierda'],['punto_cero','Punto 0 · Corona'],['linea_derecha','Línea derecha']];
  const CALICATA_OPTIONS = {
    horizontes: ['Cambio de color','Cambio de textura','Cambio de estructura','Cambio de humedad','Piedras o grava','Capa endurecida o limitante','Napa o agua libre'],
    raices: ['Raíces finas blancas o crema','Raíces activas y ramificadas','Distribución amplia y profunda','Pocas raíces finas','Raíces concentradas','Raíces superficiales','Crecimiento horizontal sobre una capa','Raíces desviadas','Raíces negras u oscuras','Raíces blandas','Mal olor','Raíces secas','Lesiones visibles','Agallas','Signos de pudrición','Ausencia de raíces'],
    estructura_compactacion: ['Estructura granular','Bloques estables','Poros visibles','Agregados que se desarman','Compactación baja','Compactación media','Compactación alta','Terrones masivos','Laminación','Posible pie de arado','Estrato endurecido','Caras lisas','Raíces desviadas por compactación'],
    humedad_riego: ['Suelo seco','Humedad baja','Humedad adecuada','Humedad alta','Suelo saturado','Agua libre','Bulbo superficial','Profundidad mojada adecuada','Percolación profunda','Zona seca bajo la corona','Bulbos unidos','Bulbos parcialmente unidos','Bulbos no unidos','Diferencia entre líneas','Humedad uniforme en zona radicular'],
    drenaje_aireacion: ['Color uniforme','Poros con aire','Olor normal a suelo','Drenaje funcional','Saturación persistente','Moteados grises','Moteados azulados','Moteados rojizos u óxidos','Olor anaeróbico','Posible falta de oxígeno','Raíces superficiales por exceso de humedad','Posible napa cercana'],
    sales_indicadores: ['Sin señales visibles de sales','Costras blancas','Cristales visibles','Salinidad sospechada por CE','Posible presencia de carbonatos','Piedras o estratos restrictivos','Fragmentos gruesos','Rellenos o escombros','Capas enterradas','Lombrices presentes','Galerías','Residuos orgánicos','Actividad biológica visible','Requiere análisis de laboratorio']
  };
  const OBS_TITLES = { horizontes:'Horizontes y profundidad',raices:'Estado de las raíces',estructura_compactacion:'Estructura y compactación',humedad_riego:'Humedad y riego',drenaje_aireacion:'Drenaje y aireación',sales_indicadores:'Sales y otros indicadores' };

  const cropInfo = {
    cerezo: { name: 'Cerezo', scientific: 'Prunus avium', image: 'cerezo.webp', accent: '#8a2035' },
    nogal: { name: 'Nogal', scientific: 'Juglans regia', image: 'nogal.webp', accent: '#708040' },
    ciruelo: { name: 'Ciruelo', scientific: 'Prunus domestica / salicina', image: 'ciruelo.webp', accent: '#754178' },
    naranjo: { name: 'Naranjo', scientific: 'Citrus sinensis', image: 'naranjo.webp', accent: '#d97925' },
    duraznero: { name: 'Duraznero', scientific: 'Prunus persica', image: 'duraznero.webp', accent: '#d56559' },
    nectarino: { name: 'Nectarino', scientific: 'Prunus persica var. nucipersica', image: 'nectarino.webp', accent: '#c75268' }
  };

  const operationalPanels = {
    acid: {
      eyebrow: 'Aplicaciones · Dashboard',
      title: 'Control de ácido peracético',
      description: 'Litros aplicados y pendientes, consumo por caseta y equipo, bidones y proyección de temporada.',
      source: '/api/panels?panel=acid',
      gviz: 'https://docs.google.com/spreadsheets/d/1-HA_ZnwSb63cDKr6lxfw7ydtV4Hcy6CsXQl50TFPHPQ/gviz/tq?sheet=Registro%20Aplicaciones&range=A5%3AU1000&headers=1',
      external: 'https://docs.google.com/spreadsheets/d/1-HA_ZnwSb63cDKr6lxfw7ydtV4Hcy6CsXQl50TFPHPQ/edit',
      note: 'Dashboard propio calculado desde la base de registros. El Excel no se proyecta.'
    },
    descole: {
      eyebrow: 'Mantención · Dashboard',
      title: 'Estado de descoles',
      description: 'Avance y estado operacional por sector desde el dashboard del documento oficial.',
      source: '/api/panels?panel=descole',
      gviz: 'https://docs.google.com/spreadsheets/d/1-HA_ZnwSb63cDKr6lxfw7ydtV4Hcy6CsXQl50TFPHPQ/gviz/tq?sheet=Registro%20Aplicaciones&range=A5%3AU1000&headers=1',
      external: 'https://docs.google.com/spreadsheets/d/1-HA_ZnwSb63cDKr6lxfw7ydtV4Hcy6CsXQl50TFPHPQ/edit',
      note: 'Criterio maestro: “No aplica” se excluye; “No aplica (plantación nueva)” y “Descolado” cuentan como superficie resuelta.'
    },
    aforo: {
      eyebrow: 'Uniformidad · Dashboard',
      title: 'Aforo Rinconada',
      description: 'Coeficiente de uniformidad, presiones, clasificación y sectores que requieren atención.',
      source: '/api/panels?panel=aforo',
      gviz: 'https://docs.google.com/spreadsheets/d/1LvjVudRJOVSvECWLiUp8txZfB9aNLGvk-zWd5MY9o7A/gviz/tq?sheet=DB_Aforos&range=A1%3ACC1000&headers=1',
      external: AFORO_APP_URL,
      note: 'Este panel resume el histórico de DB_Aforos. Los aforos nuevos se registran y sincronizan desde Aforo Rinconada.'
    },
    calicatas: {
      eyebrow: 'Suelo · Registro de calicatas',
      title: 'Registro de calicatas',
      description: 'Seguimiento de humedad, conductividad eléctrica y temperatura del suelo por calicata y profundidad.',
      source: null,
      external: CALICATAS_APP_URL,
      note: 'Visualización y análisis desde Supabase. Los registros se crean y editan en Calicatas Campo.'
    }
  };

  const state = {
    db: null,
    session: null,
    profile: null,
    quarters: [],
    probes: [],
    recentIrrigations: [],
    currentIrrigations: [],
    technical: [],
    technicalLoaded: false,
    operational: {},
    activePanel: null,
    selectedCrop: null,
    selectedQuarter: null,
    dashboardDays: '30',
    generalDays: 'season',
    formStep: 1,
    installPrompt: null,
    currentView: 'inicio',
    editingQuarter: null
    ,calicataDepths: [30,60,90]
  };

  const OFFLINE_DB = 'yoye-offline-v1';
  const OFFLINE_STORE = 'pending-irrigations';
  const SNAPSHOT_STORE = 'core-snapshots';
  const PANEL_CACHE = 'yoye-operational-panels-v2';
  const TECHNICAL_CACHE = 'yoye-technical-library-v1';
  let offlineDbPromise;
  let queueSyncRunning = false;
  const donutCharts = {};
  const calicataCharts = {};

  function irrigationStatus(rows, quarter = null) {
    const counts = { inRange: 0, low: 0, high: 0, noData: 0 };
    rows.forEach(row => {
      const etc = numberOrNull(row.etc_mm);
      const water = recordMm(row, quarter || quarterFor(row));
      const rain = numberOrNull(row.lluvia_efectiva_mm) || 0;
      if (etc === null || etc <= 0 || water === null) { counts.noData += 1; return; }
      const ratio = (water + rain) / etc;
      if (ratio < .9) counts.low += 1;
      else if (ratio > 1.1) counts.high += 1;
      else counts.inRange += 1;
    });
    return counts;
  }

  function renderDonut(canvasId, legendId, percentId, counts) {
    const items = [
      ['En rango', counts.inRange, '#397653'],
      ['Bajo aporte', counts.low, '#d79b3d'],
      ['Sobre aporte', counts.high, '#4f84a6'],
      ['Sin datos', counts.noData, '#c9cec5']
    ];
    const total = items.reduce((sum, item) => sum + item[1], 0);
    const percent = total ? counts.inRange / total * 100 : null;
    $(`#${percentId}`).textContent = percent === null ? '—' : `${fmt(percent, 0)}%`;
    $(`#${legendId}`).innerHTML = items.map(([label, value, color]) => `<article><i style="background:${color}"></i><div><b>${label}</b><small>${value} de ${total} registros</small></div><strong>${total ? `${fmt(value / total * 100, 0)}%` : '—'}</strong></article>`).join('');
    donutCharts[canvasId]?.destroy();
    const canvas = $(`#${canvasId}`);
    if (!canvas || !globalThis.Chart) return;
    donutCharts[canvasId] = new globalThis.Chart(canvas, {
      type: 'doughnut',
      data: { labels: items.map(item => item[0]), datasets: [{ data: total ? items.map(item => item[1]) : [1], backgroundColor: total ? items.map(item => item[2]) : ['#e4e8df'], borderWidth: 0, hoverOffset: 3 }] },
      options: { responsive: true, maintainAspectRatio: true, cutout: '72%', animation: { duration: 450 }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: context => total ? `${context.label}: ${context.raw} (${fmt(context.raw / total * 100, 0)}%)` : 'Sin registros' } } } }
    });
  }

  function offlineDb() {
    if (!('indexedDB' in window)) return Promise.reject(new Error('IndexedDB no disponible'));
    if (offlineDbPromise) return offlineDbPromise;
    offlineDbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(OFFLINE_DB, 2);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(OFFLINE_STORE)) db.createObjectStore(OFFLINE_STORE, { keyPath: 'local_id' });
        if (!db.objectStoreNames.contains(SNAPSHOT_STORE)) db.createObjectStore(SNAPSHOT_STORE, { keyPath: 'user_id' });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('No fue posible abrir la cola local'));
    });
    return offlineDbPromise;
  }

  async function queueTransaction(mode, action) {
    const db = await offlineDb();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(OFFLINE_STORE, mode);
      const request = action(transaction.objectStore(OFFLINE_STORE));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Error en la cola local'));
    });
  }

  const queuedIrrigations = () => queueTransaction('readonly', store => store.getAll());
  const putQueuedIrrigation = item => queueTransaction('readwrite', store => store.put(item));
  const deleteQueuedIrrigation = id => queueTransaction('readwrite', store => store.delete(id));

  async function snapshotTransaction(mode, action) {
    const db = await offlineDb();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(SNAPSHOT_STORE, mode);
      const request = action(transaction.objectStore(SNAPSHOT_STORE));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Error al guardar los datos auxiliares'));
    });
  }

  async function saveCoreSnapshot() {
    if (!state.session?.user?.id || !state.quarters.length) return;
    try {
      await snapshotTransaction('readwrite', store => store.put({
        user_id: state.session.user.id,
        saved_at: new Date().toISOString(),
        quarters: state.quarters,
        probes: state.probes,
        profile: state.profile,
        recentIrrigations: state.recentIrrigations
      }));
    } catch (error) {
      console.warn('No fue posible actualizar la copia auxiliar', error);
    }
  }

  async function restoreCoreSnapshot() {
    const userId = state.session?.user?.id;
    if (!userId) return false;
    try {
      const snapshot = await snapshotTransaction('readonly', store => store.get(userId));
      if (!snapshot?.quarters?.length) return false;
      state.quarters = snapshot.quarters;
      state.probes = snapshot.probes || [];
      state.profile = snapshot.profile || null;
      state.recentIrrigations = snapshot.recentIrrigations || [];
      renderProfile();
      renderHome();
      renderQuarterFilters();
      renderQuarters();
      $('#syncText').textContent = `Copia del dispositivo · ${dateLabel(snapshot.saved_at.slice(0, 10))}`;
      return true;
    } catch (error) {
      console.warn('No fue posible recuperar la copia auxiliar', error);
      return false;
    }
  }

  async function updateOfflineQueueState() {
    const banner = $('#offlineQueueState');
    if (!banner) return;
    try {
      const userId = state.session?.user?.id;
      const items = (await queuedIrrigations()).filter(item => !userId || item.user_id === userId);
      const conflicts = items.filter(item => item.status === 'conflict' || item.status === 'error').length;
      banner.hidden = items.length === 0;
      banner.classList.toggle('conflict', conflicts > 0);
      $('#offlineQueueTitle').textContent = conflicts ? `${conflicts} registros requieren revisión` : `${items.length} ${items.length === 1 ? 'registro pendiente' : 'registros pendientes'}`;
      $('#offlineQueueDetail').textContent = conflicts ? 'No se sobrescribió información existente. Revisa la conexión o el registro de la misma fecha.' : navigator.onLine ? 'Listos para sincronizar con la base.' : 'Guardados en este dispositivo; se subirán al recuperar conexión.';
      $('#syncOfflineQueue').disabled = !navigator.onLine || queueSyncRunning;
    } catch (error) {
      console.warn('No fue posible revisar la cola local', error);
      banner.hidden = true;
    }
  }

  async function syncPendingIrrigations(manual = false) {
    if (queueSyncRunning || !navigator.onLine || !state.db || !state.session) return;
    queueSyncRunning = true;
    const banner = $('#offlineQueueState');
    banner?.classList.add('syncing');
    await updateOfflineQueueState();
    let synced = 0;
    let conflicts = 0;
    try {
      const items = (await queuedIrrigations()).filter(item => item.user_id === state.session.user.id);
      for (const item of items) {
        const duplicate = await state.db.from('registros_riego').select('id').eq('cuartel_id', item.payload.cuartel_id).eq('fecha', item.payload.fecha).eq('activo', true).limit(1);
        if (duplicate.error) {
          item.status = 'error';
          item.last_error = 'No fue posible comprobar duplicados.';
          item.retries = (item.retries || 0) + 1;
          await putQueuedIrrigation(item);
          conflicts += 1;
          continue;
        }
        if (duplicate.data?.length) {
          item.status = 'conflict';
          item.last_error = 'Ya existe un registro activo para este cuartel y fecha.';
          await putQueuedIrrigation(item);
          conflicts += 1;
          continue;
        }
        const result = await state.db.from('registros_riego').insert(item.payload).select('id').single();
        if (result.error) {
          item.status = 'error';
          item.last_error = 'El servidor rechazó el registro o la conexión se interrumpió.';
          item.retries = (item.retries || 0) + 1;
          await putQueuedIrrigation(item);
          conflicts += 1;
          continue;
        }
        await deleteQueuedIrrigation(item.local_id);
        synced += 1;
      }
      if (synced) {
        await refreshCoreData(false);
        showStatus(`${synced} ${synced === 1 ? 'registro sincronizado' : 'registros sincronizados'} con la base.`, 'success', 5000);
      } else if (manual && conflicts) showStatus('Hay registros pendientes que requieren revisión; no se sobrescribió ningún dato.', 'error', 6000);
    } catch (error) {
      console.error(error);
      if (manual) showStatus('La sincronización se interrumpió. Los registros siguen guardados en el dispositivo.', 'error', 6000);
    } finally {
      queueSyncRunning = false;
      banner?.classList.remove('syncing');
      await updateOfflineQueueState();
    }
  }

  const cropKey = value => {
    const cleaned = normal(value);
    if (cleaned.includes('durazn')) return 'duraznero';
    if (cleaned.includes('nectarin')) return 'nectarino';
    return Object.keys(cropInfo).find(key => cleaned.includes(key)) || cleaned;
  };

  function showStatus(message, tone = '', timeout = 3200) {
    const element = $('#appStatus');
    element.textContent = message;
    element.className = `app-status ${tone}`.trim();
    element.hidden = false;
    clearTimeout(showStatus.timer);
    if (timeout) showStatus.timer = setTimeout(() => { element.hidden = true; }, timeout);
  }

  function panelRefreshMessage(error) {
    const message = String(error?.message || '');
    if (/401|403|autoriz|privad|permiso/i.test(message)) {
      return 'La fuente está privada y no autorizó la actualización. Abre la fuente, inicia sesión y vuelve a intentarlo.';
    }
    if (/502|conexión|red|fetch|network/i.test(message)) {
      return 'No se pudo conectar con la fuente. Revisa la conexión e inténtalo nuevamente.';
    }
    return 'No se pudo actualizar la fuente. Se mantienen los últimos datos disponibles.';
  }

  function setConnection(online) {
    const pill = $('#connectionStatus');
    pill.classList.toggle('offline', !online);
    $('span', pill).textContent = online ? 'En línea' : 'Sin conexión';
    pill.setAttribute('aria-label', online ? 'Estado: en línea' : 'Estado: sin conexión, los registros nuevos se guardan en el dispositivo');
    if (!online) showStatus('Sin conexión: los riegos nuevos se guardarán en este dispositivo hasta recuperar señal.', '', 5000);
  }

  function greeting() {
    const hour = new Date().getHours();
    return hour < 12 ? 'Buenos días' : hour < 20 ? 'Buenas tardes' : 'Buenas noches';
  }

  function go(id) {
    const target = $(`.view#${CSS.escape(id)}`);
    if (!target) return;
    state.currentView = id;
    $$('.view').forEach(view => view.classList.toggle('active', view === target));
    const navId = id === 'general' ? 'paneles' : id === 'dashboard' ? 'cuarteles' : id;
    $$('.bottom-nav [data-go]').forEach(button => button.classList.toggle('active', button.dataset.go === navId));
    $('#viewTitle').textContent = target.dataset.title || 'Agrícola Yoye';
    history.replaceState(null, '', `#${id}`);
    $('#moreDialog')?.close();
    scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    if (id === 'general') loadGeneralDashboard();
    if (id === 'tecnico') loadTechnical();
    if (id === 'riego') prepareIrrigationForm();
    if (id === 'calicata') prepareCalicataForm();
  }

  function observationTone(label) {
    const positive = /sanas|activas|blancas|crema|amplia|profunda|granular|estables|poros|adecuada|unidos$|uniforme|normal|funcional|lombrices|actividad biologica|sin señales/i.test(normal(label));
    const critical = /napa|agua libre|anaerobico|falta de oxigeno|pudricion|ausencia de raices|pie de arado|compactacion alta|saturacion persistente|no unidos/i.test(normal(label));
    return critical ? 'critica' : positive ? 'positiva' : /costras|cristales|salinidad|carbonatos|secas|negras|blandas|agallas|lesiones|limitante|endurecido|percolacion|saturado|moteados/i.test(normal(label)) ? 'alerta' : 'observacion';
  }

  function renderCalicataReadings() {
    const host = $('#calicataReadings');
    if (!host) return;
    host.innerHTML = state.calicataDepths.map(depth => `<article class="depth-card" data-depth="${depth}"><header><label>Profundidad <span class="input-unit"><input class="depth-value" type="number" min="1" step="1" value="${depth}" inputmode="numeric"><b>cm</b></span></label>${state.calicataDepths.length > 1 ? '<button type="button" class="remove-depth" aria-label="Eliminar profundidad">×</button>' : ''}</header><div class="profile-grid">${CALICATA_PROFILES.map(([code,label]) => `<fieldset data-profile="${code}"><legend>${label}</legend><label>H %<input data-reading="humedad_pct" type="number" min="0" max="100" step="0.01" inputmode="decimal"></label><label>CE mS/cm<input data-reading="ce_ms_cm" type="number" min="0" step="0.001" inputmode="decimal"></label><label>T °C<input data-reading="temperatura_c" type="number" min="-20" max="80" step="0.1" inputmode="decimal"></label><label class="not-measured"><input data-reading="not_measured" type="checkbox"> No realizada</label></fieldset>`).join('')}</div></article>`).join('');
  }

  function renderCalicataObservations() {
    const host = $('#calicataObservations');
    if (!host) return;
    host.innerHTML = Object.entries(CALICATA_OPTIONS).map(([category,options]) => `<details class="observation-group"><summary><span>${OBS_TITLES[category]}</span><b>Seleccionar</b></summary><div>${options.map((label,index) => { const tone=observationTone(label); return `<article class="observation-option ${tone}"><label><input type="checkbox" data-observation data-category="${category}" data-code="${category}_${index+1}" data-label="${esc(label)}" data-tone="${tone}"><span>${esc(label)}</span></label><div class="observation-context"><select data-ob-profile aria-label="Perfil"><option value="">Todo el perfil</option>${CALICATA_PROFILES.map(([code,name])=>`<option value="${code}">${name}</option>`).join('')}</select><input data-ob-depth type="number" min="0" step="1" inputmode="numeric" placeholder="Prof. cm" aria-label="Profundidad en centímetros"></div></article>`; }).join('')}</div></details>`).join('');
  }

  function prepareCalicataForm() {
    if (!$('#calicataDate')?.value) $('#calicataDate').value = todayIso();
    if (!$('#calicataTime')?.value) $('#calicataTime').value = new Date().toTimeString().slice(0,5);
    if (!$('#calicataResponsible')?.value) $('#calicataResponsible').value = state.profile?.nombre_completo || '';
    renderCalicataReadings(); renderCalicataObservations();
  }

  const panelApi = () => globalThis.YOYE_PANEL_API || null;
  const field = (row, aliases) => {
    const keys = Object.keys(row || {});
    // First require an exact normalized header. Short labels such as "CU" must
    // never match unrelated fields such as "ID_Cuartel".
    const exact = keys.find(key => aliases.some(alias => normal(key) === normal(alias)));
    if (exact) return row[exact];
    const found = keys.find(key => aliases.some(alias => {
      const token = normal(alias);
      return token.length >= 4 && normal(key).includes(token);
    }));
    return found ? row[found] : null;
  };
  const statusText = (row, key = state.activePanel) => normal(field(row, key === 'descole' ? ['estado descole'] : key === 'acid' ? ['estado aplicacion', 'estado de aplicacion'] : ['clasificacion', 'estado', 'resultado']));
  const rowSurface = row => numberOrNull(field(row, ['superficie ha', 'superficie', 'hectareas', 'ha']));
  const rowCode = row => {
    const rawCode = field(row, ['ID_Cuartel', 'cuartel', 'codigo', 'sector', 'valvula']);
    const canonicalize = globalThis.YOYE_CANONICAL_CUARTEL || (value => value === null || value === undefined ? null : String(value).trim());
    const code = canonicalize(rawCode);
    if (!code) return 'Sin identificación';
    return /^C\s*-/i.test(code) ? code.replace(/^C\s*-/i, 'C-') : `C-${code}`;
  };
  const plainNoApply = status => status === 'no aplica';
  const plantingResolved = status => /no aplica plantacion nueva/.test(status);
  const completed = status => plantingResolved(status) || (/aplicad|descolad|complet|realizad|terminad/.test(status) && !/sin aplic/.test(status));
  // El estado maestro manda sobre el nombre o el tipo del cuartel:
  // "No aplica" se excluye; "No aplica (plantación nueva)" cuenta como
  // superficie resuelta; y un cuartel nuevo marcado "Aplicado" cuenta como tal.
  const excluded = (row, key) => {
    const status = statusText(row, key);
    return plainNoApply(status);
  };

  function parseGviz(text) {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start < 0 || end < start) throw new Error('La respuesta de Google no contiene datos válidos.');
    const table = JSON.parse(text.slice(start, end + 1)).table;
    const headers = (table?.cols || []).map((column, index) => column.label || column.id || `Columna ${index + 1}`);
    return (table?.rows || []).map(row => Object.fromEntries(headers.map((header, index) => [header, row.c?.[index]?.v ?? null]))).filter(row => Object.values(row).some(value => value !== null && value !== ''));
  }

  function operationalSummary(key, rows = state.operational[key]?.rows || []) {
    if (!rows.length) return { percent: null, completedSurface: null, totalSurface: null };
    if (key === 'acid') {
      const required = rows.map(row => numberOrNull(field(row, ['litros requeridos', 'litros totales', 'litros a aplicar', 'dosis total']))).filter(finite);
      const applied = rows.map(row => numberOrNull(field(row, ['litros aplicados', 'litros usado', 'litros utilizados']))).filter(finite);
      const applicable = rows.filter(row => !excluded(row, key));
      const withSurface = applicable.filter(row => rowSurface(row) !== null);
      if (required.length && applied.length && withSurface.length) {
        const totalRequired = required.reduce((a, b) => a + b, 0);
        const appliedLiters = applied.reduce((a, b) => a + b, 0);
        const totalSurface = withSurface.reduce((sum, row) => sum + rowSurface(row), 0);
        const completedSurface = withSurface.filter(row => completed(statusText(row, key))).reduce((sum, row) => sum + rowSurface(row), 0);
        return { percent: totalSurface > 0 ? Math.min(100, completedSurface / totalSurface * 100) : null, totalRequired, applied: appliedLiters, totalSurface, completedSurface };
      }
    }
    const applicable = rows.filter(row => !excluded(row, key));
    const withSurface = applicable.filter(row => rowSurface(row) !== null);
    if (withSurface.length) {
      const totalSurface = withSurface.reduce((sum, row) => sum + rowSurface(row), 0);
      const completedSurface = withSurface.filter(row => completed(statusText(row, key))).reduce((sum, row) => sum + rowSurface(row), 0);
      return { percent: totalSurface > 0 ? completedSurface / totalSurface * 100 : null, completedSurface, totalSurface };
    }
    return { percent: applicable.length ? applicable.filter(row => completed(statusText(row, key))).length / applicable.length * 100 : null, completedCount: applicable.filter(row => completed(statusText(row, key))).length, totalCount: applicable.length };
  }

  function savePanelCache() {
    try { localStorage.setItem(PANEL_CACHE, JSON.stringify(state.operational)); } catch {}
  }

  function restorePanelCache() {
    try {
      const cached = JSON.parse(localStorage.getItem(PANEL_CACHE) || '{}');
      if (cached && typeof cached === 'object') state.operational = cached;
    } catch { state.operational = {}; }
  }

  async function fetchOperationalPanel(key) {
    const panel = operationalPanels[key];
    const api = panelApi();
    const url = api ? `${api}${api.includes('?') ? '&' : '?'}panel=${encodeURIComponent(key)}` : panel.source;
    if (!url) throw new Error(key === 'aforo' ? 'Falta autorizar la conexión de Aforo Rinconada con Google Sheets.' : 'Este panel requiere su conexión segura.');
    const freshUrl = `${url}${url.includes('?') ? '&' : '?'}refresh=${Date.now()}`;
    let rows;
    try {
      const response = await fetch(freshUrl, {
        cache: 'no-store',
        credentials: 'omit',
        headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' }
      });
      const text = await response.text();
      if (!response.ok) {
        let detail = '';
        try { detail = JSON.parse(text)?.error || ''; } catch {}
        throw new Error(detail || `La fuente respondió con estado ${response.status}.`);
      }
      try {
        const json = JSON.parse(text);
        rows = Array.isArray(json) ? json : json.rows || json.data;
        if (!rows && json.error) throw new Error(json.error);
      } catch { rows = parseGviz(text); }
    } catch (serverError) {
      // A private sheet cannot be recovered by a browser-side fallback;
      // fail fast with the authorization message instead of waiting for a
      // JSONP timeout on every refresh tap.
      if (!panel.gviz || /401|403|autoriz|privad|permiso/i.test(String(serverError?.message || ''))) throw serverError;
      rows = await fetchGvizInBrowser(panel.gviz);
    }
    // Google GViz can return the requested range all the way to row 1000.
    // Empty spreadsheet rows may still contain calculated zeroes, so a
    // generic "has any value" check would incorrectly create a
    // "Sin identificación" group in the comparison chart. Keep only rows
    // that have a real operational identity.
    const identityAliases = ['id registro', 'id aforo', 'id cuartel', 'cuartel', 'caseta', 'equipo'];
    if (!Array.isArray(rows)) throw new Error('La fuente no entregó filas reconocibles.');
    rows = rows.filter(row => identityAliases.some(alias => {
      const value = field(row, [alias]);
      return value !== null && value !== undefined && String(value).trim() !== '';
    }));
    if (!rows.length) throw new Error('La fuente no entregó filas reconocibles.');
    state.operational[key] = { rows, updatedAt: new Date().toISOString(), cached: false, error: null };
    savePanelCache();
    return rows;
  }

  function rowsFromGvizPayload(payload) {
    const table = payload?.table;
    if (!table?.cols || !table?.rows) return [];
    const headers = table.cols.map((column, index) => column?.label || column?.id || `Columna ${index + 1}`);
    return table.rows.map(row => Object.fromEntries(headers.map((header, index) => [header, row?.c?.[index]?.v ?? null])))
      .filter(row => Object.values(row).some(value => value !== null && value !== ''));
  }

  function fetchGvizInBrowser(url) {
    return new Promise((resolve, reject) => {
      const callback = `__yoyeGviz_${Date.now()}_${Math.random().toString(36).slice(2)}`;
      const script = document.createElement('script');
      const cleanup = () => { delete globalThis[callback]; script.remove(); clearTimeout(timer); };
      const timer = setTimeout(() => { cleanup(); reject(new Error('Google Sheets no autorizó la lectura desde este dispositivo.')); }, 12000);
      globalThis[callback] = payload => {
        const rows = rowsFromGvizPayload(payload);
        cleanup();
        if (rows.length) resolve(rows);
        else reject(new Error(payload?.errors?.[0]?.detailed_message || 'La hoja no entregó registros.'));
      };
      script.onerror = () => { cleanup(); reject(new Error('No fue posible abrir la conexión directa con Google Sheets.')); };
      script.src = `${url}${url.includes('?') ? '&' : '?'}tqx=${encodeURIComponent(`out:json;responseHandler:${callback}`)}&refresh=${Date.now()}`;
      document.head.appendChild(script);
    });
  }

  async function loadOperationalData(render = true, requestedKeys = null) {
    const keys = requestedKeys || ['acid', 'descole', 'aforo'];
    const failures = [];
    await Promise.all(keys.map(async key => {
      try { await fetchOperationalPanel(key); }
      catch (error) {
        failures.push({ key, error });
        const snapshot = globalThis.YOYE_PANEL_SNAPSHOT?.[key];
        if (Array.isArray(snapshot) && snapshot.length) state.operational[key] = { rows: snapshot, updatedAt: globalThis.YOYE_PANEL_SNAPSHOT.updatedAt, cached: true, error: null };
        else state.operational[key] ||= { rows: [], updatedAt: null };
        state.operational[key].cached = Boolean(state.operational[key].rows?.length);
        state.operational[key].error = state.operational[key].cached ? null : error.message;
      }
    }));
    renderHome();
    if (render && state.activePanel && state.activePanel !== 'calicatas') renderNativePanel(state.activePanel);
    return failures;
  }

  function openOperationalPanel(key) {
    const panel = operationalPanels[key];
    if (!panel) return;
    $$('.operation-card').forEach(card => card.classList.toggle('active', card.dataset.panel === key));
    $('#panelEyebrow').textContent = panel.eyebrow;
    $('#panelTitle').textContent = panel.title;
    $('#panelDescription').textContent = panel.description;
    $('#panelNote').textContent = panel.note;
    state.activePanel = key;
    const external = $('#openExternalPanel');
    if (panel.external) external.href = panel.external;
    else external.removeAttribute('href');
    external.textContent = 'Abrir fuente ↗';
    external.onclick = null;
    external.hidden = !panel.external;
    $('#refreshPanel').hidden = false;
    if (key === 'calicatas') {
      renderCalicataDashboard();
    } else {
      renderNativePanel(key);
    }
    requestAnimationFrame(() => $('#panelViewer')?.scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'start'
    }));
  }

  async function refreshActivePanel() {
    const key = state.activePanel;
    if (!key) return;
    const button = $('#refreshPanel');
    const panelOnly = key === 'aforo';
    button.disabled = true;
    button.textContent = panelOnly ? '↻ Actualizando Aforo…' : '↻ Actualizando todo…';
    showStatus(panelOnly ? 'Actualizando Aforo desde AFORO RINCONADA…' : 'Actualizando la base y todos los paneles…', '', 0);
    try {
      const [coreOk, panelFailures] = await Promise.all([
        panelOnly ? Promise.resolve(true) : refreshCoreData(false, false),
        loadOperationalData(false, panelOnly ? [key] : null)
      ]);
      renderHome();
      let calicataOk = true;
      if (key === 'calicatas') {
        calicataOk = await renderCalicataDashboard(
          $('#calicataDashboardQuarter')?.value || '',
          $('#calicataDashboardProfile')?.value || ''
        );
      } else renderNativePanel(key);
      if (panelOnly && panelFailures.length === 0) {
        showStatus('Aforo actualizado directamente desde AFORO RINCONADA.', 'success');
      } else if (coreOk && panelFailures.length === 0 && calicataOk) {
        showStatus('Base de datos y todos los paneles actualizados.', 'success');
      } else if (!calicataOk) {
        showStatus('La base principal respondió, pero Calicatas no pudo actualizarse. Se mantienen los últimos datos visibles.', 'error', 7000);
      } else if (panelFailures.length) {
        const labels = panelFailures.map(item => operationalPanels[item.key]?.title || item.key).join(', ');
        showStatus(coreOk ? `Base actualizada. Paneles pendientes: ${labels}.` : 'La actualización fue parcial. Revisa la conexión y los permisos de las fuentes.', 'error', 7000);
      } else {
        showStatus('La base principal no respondió. Se mantienen los últimos datos disponibles.', 'error', 7000);
      }
    } catch (error) {
      showStatus(panelRefreshMessage(error), 'error', 7000);
    } finally {
      button.disabled = false;
      button.textContent = '↻ Actualizar todo';
    }
  }

  function renderNativePanel(key) {
    const data = state.operational[key] || { rows: [] };
    const rows = data.rows || [];
    const summary = operationalSummary(key, rows);
    const updated = data.updatedAt ? new Date(data.updatedAt).toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' }) : 'Sin sincronización';
    $('#panelNote').textContent = data.error ? data.error : data.cached ? `Datos guardados — sin conexión · ${updated}` : `Última actualización: ${updated}`;
    if (!rows.length) {
      $('#panelFrameWrap').innerHTML = `<div class="empty-state"><strong>Conexión de datos pendiente</strong><span>${esc(data.error || 'Autoriza la fuente para construir este dashboard sin mostrar el Excel.')}</span><button class="primary-button" data-retry-panel="${key}" type="button">Reintentar conexión</button></div>`;
      return;
    }
    const percent = summary.percent === null ? '—' : `${fmt(summary.percent, 1)}%`;
    const cards = key === 'acid'
      ? [['Avance aplicado', percent, 'Desde datos reales'], ['Litros requeridos', summary.totalRequired ?? null, 'L'], ['Litros aplicados', summary.applied ?? null, 'L'], ['Litros pendientes', (summary.totalRequired ?? 0) - (summary.applied ?? 0), 'L']]
      : key === 'descole'
        ? [['Superficie total aplicable', summary.totalSurface ?? null, 'ha'], ['Superficie descolada', summary.completedSurface ?? null, 'ha'], ['Superficie pendiente', (summary.totalSurface ?? 0) - (summary.completedSurface ?? 0), 'ha'], ['Avance del campo', percent, 'Por superficie aplicable']]
        : (() => {
          const evaluated = rows.map(row => ({ row, cu: numberOrNull(field(row, ['CU'])) })).filter(item => finite(item.cu));
          const values = evaluated.map(item => item.cu);
          const average = values.length ? values.reduce((a,b) => a+b, 0) / values.length : null;
          // "Aceptable" = cualquier nivel salvo "Bajo" (Excelente/Bueno/Medio),
          // usando el mismo clasificador que Aforo Rinconada -- ver
          // aforo-formulas.js. No reimplementar el umbral acá.
          const accepted = evaluated.filter(item => globalThis.YOYE_AFORO_FORMULAS?.clasificarCU(item.cu) !== 'Bajo').length;
          const best = evaluated.reduce((winner, item) => !winner || item.cu > winner.cu ? item : winner, null);
          const worst = evaluated.reduce((loser, item) => !loser || item.cu < loser.cu ? item : loser, null);
          return [
            ['Sectores evaluados', values.length, 'registros con CU'],
            ['CU promedio general', average, '%'],
            ['En rango aceptable', values.length ? accepted / values.length * 100 : null, 'CU ≥ 70% · criterio oficial'],
            ['Mejor desempeño', best ? `${rowCode(best.row)} · ${fmt(best.cu, 1)}%` : '—', 'Mayor CU registrado'],
            ['Atención prioritaria', worst ? `${rowCode(worst.row)} · ${fmt(worst.cu, 1)}%` : '—', 'Menor CU registrado']
          ];
        })();
    const groups = new Map();
    rows.forEach(row => {
      const group = key === 'aforo'
        ? rowCode(row)
        : [field(row, ['caseta']), field(row, ['equipo'])].filter(value => value !== null && value !== '').join(' · E') || rowCode(row);
      const list = groups.get(String(group)) || [];
      list.push(row);
      groups.set(String(group), list);
    });
    const bars = [...groups.entries()].map(([label, groupRows]) => {
      const groupSummary = operationalSummary(key, groupRows);
      const value = key === 'aforo' ? numberOrNull(field(groupRows[0], ['CU'])) : groupSummary.percent;
      const width = value === null ? 0 : Math.max(2, Math.min(100, Number(value)));
      return `<div class="native-bar"><span>${esc(label)}</span><div><i style="width:${width}%"></i></div><b>${value === null ? '—' : `${fmt(value, 1)}${key === 'aforo' ? '' : '%'}`}</b></div>`;
    }).join('');
    const details = rows.slice(0, 60).map(row => {
      const visibleStatus = key === 'acid' ? field(row, ['estado aplicacion', 'estado de aplicacion']) : key === 'descole' ? field(row, ['estado descole']) : field(row, ['clasificacion', 'estado', 'resultado']);
      return `<article><div><b>${esc(rowCode(row))}</b><small>${esc([field(row, ['caseta']), field(row, ['equipo']), gvizDateLabel(field(row, ['fecha']))].filter(Boolean).join(' · ') || 'Registro conectado')}</small></div><span class="record-state">${esc(visibleStatus || 'Sin estado')}</span></article>`;
    }).join('');
    $('#panelFrameWrap').innerHTML = `<div class="native-dashboard ${key}"><div class="native-kpis">${cards.map(([label, value, unit]) => `<article><span>${label}</span><strong>${typeof value === 'string' ? esc(value) : value === null ? '—' : fmt(value, 1)}</strong><small>${unit}</small></article>`).join('')}</div><section class="native-chart"><header><div><span class="eyebrow">Comparación</span><h3>${key === 'aforo' ? 'Resultados por sector' : 'Avance por grupo'}</h3></div></header><div class="native-bars">${bars || '<p>Sin grupos reconocibles.</p>'}</div></section><section class="native-records"><span class="eyebrow">Detalle</span><h3>Registros de la fuente</h3>${details}</section></div>`;
  }

  function rangeFor(period) {
    const end = new Date();
    const start = new Date(end);
    if (period === 'month') start.setDate(1);
    else if (period === 'season') {
      const seasonYear = end.getMonth() >= 6 ? end.getFullYear() : end.getFullYear() - 1;
      start.setFullYear(seasonYear, 6, 1);
    } else start.setDate(end.getDate() - Number(period) + 1);
    return { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) };
  }

  function quarterFor(record) {
    return state.quarters.find(quarter => String(quarter.id) === String(record.cuartel_id));
  }

  function recordMm(record, quarter = quarterFor(record)) {
    if (finite(record.riego_aplicado_mm)) return Number(record.riego_aplicado_mm);
    const volume = numberOrNull(record.volumen_real_m3 ?? record.volumen_calculado_m3);
    const hectares = numberOrNull(quarter?.superficie_ha);
    return volume !== null && hectares > 0 ? volume / (hectares * 10) : null;
  }

  function sum(rows, key) {
    const values = rows.map(row => numberOrNull(row[key])).filter(value => value !== null);
    return values.length ? values.reduce((total, value) => total + value, 0) : null;
  }

  function statsByCrop() {
    const result = {};
    state.quarters.forEach(quarter => {
      const key = cropKey(quarter.cultivo);
      if (!cropInfo[key]) return;
      result[key] ||= { count: 0, surface: 0, surfaceCount: 0, varieties: new Set() };
      result[key].count += 1;
      if (finite(quarter.superficie_ha)) {
        result[key].surface += Number(quarter.superficie_ha);
        result[key].surfaceCount += 1;
      }
      if (quarter.variedad) result[key].varieties.add(quarter.variedad);
    });
    return result;
  }

  function cropCard(key, compact = false) {
    const info = cropInfo[key];
    const stat = statsByCrop()[key] || { count: 0, surface: 0, surfaceCount: 0, varieties: new Set() };
    const varieties = [...stat.varieties];
    return `<button class="crop-card" data-crop="${key}" style="--accent:${info.accent}" aria-label="Abrir ficha de ${info.name}">
      <img src="../assets/img/portada/${info.image}" alt="Fotografía representativa de ${info.name}" loading="lazy" decoding="async">
      <span class="content"><span class="eyebrow" style="color:#fff">Ficha técnica</span><h3>${info.name}</h3><p><i>${info.scientific}</i></p>
      <span class="crop-meta"><span>${varieties.length ? esc(varieties.slice(0, 2).join(' · ')) : 'Contenido agronómico'}</span>${compact ? '' : '<span>Ver ficha técnica ›</span>'}</span></span>
    </button>`;
  }

  function renderHome() {
    const quartersWithArea = state.quarters.filter(quarter => finite(quarter.superficie_ha));
    const surface = quartersWithArea.reduce((total, quarter) => total + Number(quarter.superficie_ha), 0);
    const crops = new Set(state.quarters.map(quarter => cropKey(quarter.cultivo)).filter(key => cropInfo[key]));
    const descole = operationalSummary('descole');
    const acid = operationalSummary('acid');
    // Aforo has no field comparable to "completed surface" (its rows are
    // classified by coefficient of uniformity, not a status/progress column),
    // so this card intentionally shows the real record count instead of a
    // fabricated percentage — see PROMPT_MAESTRO §1.
    const aforoRows = state.operational.aforo?.rows || [];
    $('#homeKpis').innerHTML = `
      <button class="kpi primary kpi-action" data-go="mapa"><span>Superficie registrada</span><strong>${quartersWithArea.length ? formatHa(surface) : '—'}</strong><small>Ver mapa del campo ›</small></button>
      <button class="kpi kpi-action descole-kpi" data-open-panel="descole"><span>Campo descolado</span><strong>${descole.percent === null ? '—' : `${fmt(descole.percent, 1)}%`}</strong><small>${state.operational.descole?.updatedAt ? 'Ver detalle ›' : 'Conexión pendiente'}</small></button>
      <button class="kpi kpi-action acid-kpi" data-open-panel="acid"><span>Ácido aplicado</span><strong>${acid.percent === null ? '—' : `${fmt(acid.percent, 1)}%`}</strong><small>${state.operational.acid?.updatedAt ? 'Ver detalle ›' : 'Conexión pendiente'}</small></button>
      <button class="kpi kpi-action aforo-kpi" data-open-panel="aforo"><span>Aforo Rinconada</span><strong>${aforoRows.length ? aforoRows.length : '—'}</strong><small>${state.operational.aforo?.updatedAt ? 'Aforos registrados · Ver dashboard ›' : 'Conexión pendiente'}</small></button>
      <button class="kpi kpi-action" data-go="cuarteles"><span>Cuarteles</span><strong>${state.quarters.length}</strong><small>${crops.size} cultivos · Ver base ›</small></button>`;
    $('#homeCrops').innerHTML = Object.keys(cropInfo).map(key => cropCard(key, true)).join('');
    $('#cropList').innerHTML = Object.keys(cropInfo).map(key => cropCard(key)).join('');
    $$('[data-crop]').forEach(card => {
      card.onclick = () => {
        openCropDetail(card.dataset.crop);
      };
    });
    renderHomeAlerts();
  }

  async function openCropDetail(key) {
    state.selectedCrop = key;
    if (!state.technicalLoaded) await loadTechnical();
    renderCropDetail(key);
    go('fichaCultivo');
  }

  function renderCropDetail(key) {
    const info = cropInfo[key];
    if (!info) return;
    const guide = globalThis.YOYE_CROP_GUIDES?.[key];
    if (!guide) return;
    const actions = text => text.length < 110 ? '' : `<span class="guide-actions"><button data-guide-read aria-label="Reproducir" title="Reproducir">▶</button><button data-guide-copy aria-label="Copiar" title="Copiar">⧉</button></span>`;
    const stages = guide.stages.map((stage, index) => {
      const text = `${stage.name}. Objetivo: ${stage.objective}. Nutrientes relevantes: ${stage.nutrients}. Revisar: ${stage.observe}. Alertas: ${stage.alert}`;
      return `<details class="stage-card" ${index === 0 ? 'open' : ''}><summary><span class="stage-visual">${stage.icon}</span><span><small>Etapa ${index + 1}</small><b>${esc(stage.name)}</b></span><i>＋</i></summary><div class="stage-body" data-guide-text="${esc(text)}"><p><b>Objetivo fisiológico</b>${esc(stage.objective)}</p><p><b>Nutrientes relevantes</b>${esc(stage.nutrients)}</p><p><b>Qué observar</b>${esc(stage.observe)}</p><p class="stage-alert"><b>Atención</b>${esc(stage.alert)}</p>${actions(text)}</div></details>`;
    }).join('');
    const nutrients = guide.nutrients.map(item => { const text = `${item.name}. Función: ${item.role}. Momento: ${item.moment}. Precaución: ${item.risk}`; return `<article class="nutrient-card" data-guide-text="${esc(text)}"><span>${esc(item.symbol)}</span><div><h3>${esc(item.name)}</h3><p>${esc(item.role)}</p><small><b>Momento/criterio:</b> ${esc(item.moment)}</small><small><b>Precaución:</b> ${esc(item.risk)}</small></div>${actions(text)}</article>`; }).join('');
    const diagnosis = guide.diagnosis.map(item => `<details class="diagnosis-row"><summary><span>◉</span><b>${esc(item[0])}</b><i>＋</i></summary><div><p><b>Separar causas:</b> ${esc(item[1])}</p><p><b>Confirmar:</b> ${esc(item[2])}</p></div></details>`).join('');
    const calendar = guide.calendar.map(item => `<article><b>${esc(item[0])}</b><span>${esc(item[1])}</span></article>`).join('');
    $('#cropDetail').innerHTML = `<div class="crop-detail-hero" style="--accent:${info.accent}"><img src="../assets/img/portada/${info.image}" alt="${info.name}"><div class="crop-detail-overlay"><button class="back-button" data-go="cultivos" aria-label="Volver a cultivos">‹</button><span class="eyebrow">Ficha agronómica interactiva</span><h1>${info.name}</h1><p><i>${info.scientific}</i></p></div></div><nav class="guide-nav"><a href="#guide-stages">Ciclo</a><a href="#guide-nutrition">Nutrición</a><a href="#guide-diagnosis">Diagnóstico</a><a href="#guide-calendar">Calendario</a></nav><section class="guide-intro" data-guide-text="${esc(guide.summary)}"><span class="guide-leaf">♧</span><div><span class="eyebrow">Lectura por etapa</span><h2>Del ciclo a la decisión</h2><p>${esc(guide.summary)}</p></div>${actions(guide.summary)}</section><section class="guide-section" id="guide-stages"><div class="guide-heading"><span class="eyebrow">Ciclo del cultivo</span><h2>Línea fenológica</h2><p>Toca cada etapa para abrir sus objetivos, nutrientes y alertas.</p></div><div class="stage-timeline">${stages}</div></section><section class="guide-section" id="guide-nutrition"><div class="guide-heading"><span class="eyebrow">Nutrición</span><h2>Macro y micronutrientes</h2><p>Función, momento de relevancia y riesgo de desequilibrio.</p></div><div class="nutrient-grid">${nutrients}</div><p class="guide-warning">${esc(guide.warning)}</p></section><section class="guide-section" id="guide-diagnosis"><div class="guide-heading"><span class="eyebrow">Diagnóstico</span><h2>Observar, contrastar y confirmar</h2><p>Un síntoma orienta hipótesis; no confirma por sí solo una carencia.</p></div><div class="diagnosis-list">${diagnosis}</div></section><section class="guide-section" id="guide-calendar"><div class="guide-heading"><span class="eyebrow">Temporada</span><h2>Calendario orientativo</h2><p>Ajustar a la fenología observada, variedad y temporada de Cuncumén.</p></div><div class="season-calendar">${calendar}</div></section>`;
  }

  function renderHomeAlerts() {
    const latest = new Map();
    state.recentIrrigations.forEach(record => {
      if (!latest.has(String(record.cuartel_id))) latest.set(String(record.cuartel_id), record.fecha);
    });
    const incomplete = state.quarters.filter(quarter => !quarter.cultivo || !quarter.variedad || !finite(quarter.superficie_ha));
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 14);
    const stale = state.quarters.filter(quarter => {
      const date = latest.get(String(quarter.id));
      return !date || new Date(`${date}T12:00:00`) < cutoff;
    });
    const alerts = [];
    if (stale.length) alerts.push({ tone: '#a75c22', title: `${stale.length} cuarteles sin riego reciente`, detail: 'Dato detectado: no existe un registro en los últimos 14 días. Revisar si corresponde registrar o si el cuartel está sin riego.', go: 'general' });
    if (incomplete.length) alerts.push({ tone: '#386b8f', title: `${incomplete.length} cuarteles con información incompleta`, detail: 'Dato detectado: falta cultivo, variedad o superficie. Confianza alta según campos vacíos de la base.', go: 'cuarteles' });
    $('#homeAlerts').innerHTML = alerts.length ? alerts.map(alert => `<article class="alert-item" style="--tone:${alert.tone}"><i aria-hidden="true"></i><div><b>${esc(alert.title)}</b><span>${esc(alert.detail)} · ${dateLabel(todayIso())}</span></div><button data-go="${alert.go}" aria-label="Revisar ${esc(alert.title)}">›</button></article>`).join('') : '<div class="empty-state compact"><strong>Información al día</strong><span>No se detectaron registros incompletos ni atrasados con los criterios actuales.</span></div>';
  }

  function fillSelect(selector, values, firstLabel) {
    const select = $(selector);
    const current = select.value;
    select.innerHTML = `<option value="">${firstLabel}</option>${values.map(value => `<option value="${esc(value)}">${esc(value)}</option>`).join('')}`;
    if ([...select.options].some(option => option.value === current)) select.value = current;
  }

  function renderQuarterFilters() {
    fillSelect('#filterCrop', unique(state.quarters.map(quarter => quarter.cultivo)), 'Todos');
    fillSelect('#filterHouse', unique(state.quarters.map(quarter => quarter.caseta)), 'Todas');
    fillSelect('#filterEquipment', unique(state.quarters.map(quarter => quarter.equipo)), 'Todos');
    const quarterSelect = $('#irrigationQuarter');
    quarterSelect.innerHTML = '<option value="">Selecciona un cuartel</option>' + state.quarters.map(quarter => `<option value="${esc(quarter.id)}">${esc(quarter.codigo)} · ${esc(quarter.cultivo || 'Sin cultivo')}</option>`).join('');
    const calicataSelect = $('#calicataQuarter');
    if (calicataSelect) calicataSelect.innerHTML = '<option value="">Selecciona un cuartel</option>' + state.quarters.map(quarter => `<option value="${esc(quarter.id)}">${esc(quarter.codigo)} · ${esc(quarter.cultivo || 'Sin cultivo')}</option>`).join('');
  }

  function filteredQuarters() {
    const term = normal($('#quarterSearch').value);
    const crop = normal($('#filterCrop').value);
    const house = normal($('#filterHouse').value);
    const equipment = normal($('#filterEquipment').value);
    const probe = $('#filterProbe').value;
    const probeQuarterIds = new Set(state.probes.map(item => String(item.cuartel_id)));
    const rows = state.quarters.filter(quarter => {
      const haystack = normal([quarter.codigo, quarter.cultivo, quarter.variedad, quarter.caseta, quarter.equipo].join(' '));
      const hasProbe = probeQuarterIds.has(String(quarter.id)) || quarter.tiene_sonda === true;
      return (!term || haystack.includes(term)) && (!crop || normal(quarter.cultivo) === crop) && (!house || normal(quarter.caseta) === house) && (!equipment || normal(quarter.equipo) === equipment) && (!probe || (probe === 'yes') === hasProbe);
    });
    const sort = $('#quarterSort').value;
    rows.sort((a, b) => {
      if (term) {
        const relevance = quarterSearchRank(a, term) - quarterSearchRank(b, term);
        if (relevance) return relevance;
      }
      if (sort === 'crop') return String(a.cultivo || '').localeCompare(String(b.cultivo || ''), 'es') || String(a.codigo).localeCompare(String(b.codigo), 'es', { numeric: true });
      if (sort === 'surface-desc') return (Number(b.superficie_ha) || -1) - (Number(a.superficie_ha) || -1);
      if (sort === 'updated') return String(b.actualizado_en || '').localeCompare(String(a.actualizado_en || ''));
      return String(a.codigo || '').localeCompare(String(b.codigo || ''), 'es', { numeric: true });
    });
    return rows;
  }

  function quarterSearchRank(quarter, term) {
    const code = normal(quarter.codigo);
    if (code === term) return 0;
    if (code.startsWith(term)) return 1;
    if ([quarter.cultivo, quarter.variedad].some(value => normal(value) === term)) return 2;
    return 3;
  }

  function renderQuarters() {
    const rows = filteredQuarters();
    const probeByQuarter = new Map(state.probes.map(probe => [String(probe.cuartel_id), probe]));
    $('#quarterCount').textContent = `${rows.length} de ${state.quarters.length} cuarteles`;
    $('#quarterList').innerHTML = rows.length ? rows.map(quarter => {
      const info = cropInfo[cropKey(quarter.cultivo)] || { accent: '#6f8d70' };
      const probe = probeByQuarter.get(String(quarter.id));
      const complete = Boolean(quarter.cultivo && quarter.variedad && finite(quarter.superficie_ha));
      return `<article class="quarter-card" style="--accent:${info.accent}">
        <header><div><span class="eyebrow">${esc(quarter.cultivo || 'Sin cultivo')}</span><h3>${esc(quarter.codigo || 'Sin código')}</h3></div><div class="quarter-card-status"><span class="state ${complete ? '' : 'incomplete'}">${complete ? 'Activo' : 'Incompleto'}</span><button class="quarter-edit-button" data-edit-quarter="${esc(quarter.id)}" type="button" aria-label="Editar cuartel ${esc(quarter.codigo)}">Editar</button></div></header>
        <button class="quarter-card-main" data-quarter="${esc(quarter.id)}" type="button" aria-label="Abrir dashboard del cuartel ${esc(quarter.codigo)}"><p>${esc(quarter.variedad || 'Variedad sin información')}</p>
        <div class="quarter-data"><span>Superficie<b>${formatHa(quarter.superficie_ha)}</b></span><span>Caseta<b>${esc(quarter.caseta || '—')}</b></span><span>Equipo<b>${esc(quarter.equipo || '—')}</b></span></div>
        <div class="quarter-footer"><span>${probe ? `Sonda ${esc(probe.identificador || 'configurada')}` : 'Sin sonda'}</span><span>${quarter.actualizado_en ? `Actualizado ${dateLabel(quarter.actualizado_en.slice(0, 10))}` : 'Sin fecha de actualización'}</span></div></button>
      </article>`;
    }).join('') : '<div class="empty-state"><strong>Sin resultados</strong><span>Prueba con otros filtros o términos de búsqueda.</span></div>';
    $$('[data-quarter]').forEach(card => { card.onclick = () => openDashboard(card.dataset.quarter); });
    $$('[data-edit-quarter]').forEach(button => { button.onclick = () => openQuarterEditor(button.dataset.editQuarter); });
  }

  const quarterFieldLabels = {
    codigo: 'Código del cuartel', cultivo: 'Cultivo', variedad: 'Variedad', portainjerto: 'Portainjerto', caseta: 'Caseta', equipo: 'Equipo', superficie_ha: 'Superficie (ha)', marco_plantacion: 'Marco de plantación', ano_plantacion: 'Año de plantación', edad: 'Edad', tipo_suelo: 'Tipo de suelo', textura_suelo: 'Textura del suelo', profundidad_efectiva_cm: 'Profundidad efectiva (cm)', sistema_riego: 'Sistema de riego', lineas_riego: 'Cantidad de líneas de riego', cantidad_lineas_riego: 'Cantidad de líneas de riego', emisores_por_planta: 'Emisores por planta', distancia_emisores_m: 'Distancia entre emisores (m)', espaciamiento_emisores_m: 'Distancia entre emisores (m)', caudal_emisor_l_h: 'Caudal del emisor (L/h)', precipitacion_mm_h: 'Precipitación (mm/h)', presion_bar: 'Presión (bar)', volumen_m3: 'Volumen (m³)', volumen_sector_m3: 'Volumen del sector (m³)', tiene_sonda: 'Tiene sonda', estado_fenologico: 'Estado fenológico', estado: 'Estado', observaciones: 'Observaciones', activo: 'Registro activo', id: 'Identificador interno', creado_en: 'Fecha de creación', actualizado_en: 'Última actualización'
  };
  const protectedQuarterFields = new Set(['id', 'creado_en', 'created_at', 'actualizado_en', 'updated_at', 'activo']);
  const numericQuarterPattern = /(ha|mm|cm|metros?|distancia|espaciamiento|caudal|presion|volumen|lineas|emisores|edad|ano|año|precipitacion)/i;

  function quarterFieldLabel(key) {
    return quarterFieldLabels[key] || key.replaceAll('_', ' ').replace(/^./, character => character.toUpperCase());
  }

  function quarterFieldControl(key, value) {
    const protectedField = protectedQuarterFields.has(key);
    const label = quarterFieldLabel(key);
    const fieldType = value === null ? 'Sin dato' : Array.isArray(value) ? 'Lista' : typeof value === 'boolean' ? 'Sí/No' : typeof value === 'number' ? 'Número' : 'Texto';
    if (typeof value === 'boolean') return `<label><span>${esc(label)} <small class="field-type">${fieldType}${protectedField ? ' · protegido' : ''}</small></span><select data-quarter-field="${esc(key)}" data-kind="boolean" ${protectedField ? 'disabled' : ''}><option value="true" ${value ? 'selected' : ''}>Sí</option><option value="false" ${!value ? 'selected' : ''}>No</option></select></label>`;
    const stringValue = value == null ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value);
    const isLong = /observ|descripcion|nota|suelo|problema|detalle/i.test(key) || stringValue.length > 100;
    const numeric = typeof value === 'number' || (value === null && numericQuarterPattern.test(key));
    const input = isLong
      ? `<textarea data-quarter-field="${esc(key)}" data-kind="text" ${protectedField ? 'disabled' : ''}>${esc(stringValue)}</textarea>`
      : `<input data-quarter-field="${esc(key)}" data-kind="${numeric ? 'number' : 'text'}" type="${numeric ? 'number' : 'text'}" ${numeric ? 'step="any" inputmode="decimal"' : ''} value="${esc(stringValue)}" ${protectedField ? 'disabled' : ''}>`;
    return `<label class="${isLong ? 'wide' : ''}"><span>${esc(label)} <small class="field-type">${fieldType}${protectedField ? ' · protegido' : ''}</small></span>${input}</label>`;
  }

  function openQuarterEditor(id) {
    const quarter = state.quarters.find(item => String(item.id) === String(id));
    if (!quarter) return;
    state.editingQuarter = quarter;
    $('#quarterEditTitle').textContent = `Editar ${quarter.codigo || 'cuartel'}`;
    $('#quarterEditMessage').textContent = '';
    $('#quarterEditMessage').className = 'form-message';
    $('#quarterEditConfirm').checked = false;
    const probe = state.probes.find(item => String(item.cuartel_id) === String(quarter.id));
    $('#quarterSchema').innerHTML = Object.entries(quarter).map(([key, value]) => quarterFieldControl(key, value)).join('') + `<div class="related-field"><b>Sonda relacionada:</b> ${probe ? esc(probe.identificador || 'Sí, configurada en la tabla Sondas') : 'No existe una sonda relacionada'}${Object.prototype.hasOwnProperty.call(quarter, 'tiene_sonda') ? ' · El campo “Tiene sonda” puede editarse arriba.' : ' · Este dato pertenece a la tabla Sondas y no se modificará desde esta ficha.'}</div>`;
    $('#quarterEditDialog').showModal();
  }

  async function saveQuarterChanges(event) {
    event.preventDefault();
    const quarter = state.editingQuarter;
    const message = $('#quarterEditMessage');
    if (!quarter || !$('#quarterEditConfirm').checked) { message.textContent = 'Confirma la revisión antes de guardar.'; message.className = 'form-message error'; return; }
    const changes = {};
    $$('[data-quarter-field]', $('#quarterSchema')).forEach(control => {
      if (control.disabled) return;
      const key = control.dataset.quarterField;
      let value = control.value.trim();
      if (control.dataset.kind === 'boolean') value = value === 'true';
      else if (control.dataset.kind === 'number') value = value === '' ? null : Number(value);
      else value = value === '' ? null : value;
      const original = quarter[key];
      if (JSON.stringify(value) !== JSON.stringify(original)) changes[key] = value;
    });
    if (!Object.keys(changes).length) { message.textContent = 'No hay cambios para guardar.'; message.className = 'form-message'; return; }
    const saveButton = $('#saveQuarterEdit');
    saveButton.disabled = true;
    message.textContent = 'Guardando cambios…'; message.className = 'form-message';
    const result = await state.db.from('cuarteles').update(changes).eq('id', quarter.id).select('*').single();
    saveButton.disabled = false;
    if (result.error) { console.error(result.error); message.textContent = 'No fue posible guardar. Revisa tus permisos o el formato de los datos.'; message.className = 'form-message error'; return; }
    const index = state.quarters.findIndex(item => String(item.id) === String(quarter.id));
    if (index >= 0) state.quarters[index] = result.data;
    state.editingQuarter = result.data;
    renderHome(); renderQuarterFilters(); renderQuarters(); await saveCoreSnapshot();
    message.textContent = 'Cuartel actualizado correctamente.'; message.className = 'form-message success';
    setTimeout(() => $('#quarterEditDialog').close(), 900);
  }

  async function refreshCoreData(announce = false, loadPanels = true) {
    if (!state.db || !state.session) return false;
    if (announce) showStatus('Actualizando cuarteles…', '', 0);
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const [quartersResult, probesResult, recentResult] = await Promise.all([
      state.db.from('cuarteles').select('*').eq('activo', true).order('codigo'),
      state.db.from('sondas').select('*'),
      state.db.from('registros_riego').select('*').eq('activo', true).gte('fecha', thirtyDaysAgo.toISOString().slice(0, 10)).order('fecha', { ascending: false }).limit(1200)
    ]);
    const error = quartersResult.error || probesResult.error || recentResult.error;
    if (error) {
      console.error(error);
      $('#syncText').textContent = 'No fue posible sincronizar';
      showStatus('No fue posible sincronizar con la base.', 'error');
      if (!state.quarters.length) await restoreCoreSnapshot();
      return false;
    }
    state.quarters = quartersResult.data || [];
    state.probes = probesResult.data || [];
    state.recentIrrigations = recentResult.data || [];
    renderProfile();
    renderHome();
    renderQuarterFilters();
    renderQuarters();
    await saveCoreSnapshot();
    $('#syncText').textContent = `Sincronizado · ${new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })}`;
    if (announce) showStatus('Información actualizada.', 'success');
    if (loadPanels) loadOperationalData(false);
    return true;
  }

  function renderProfile() {
    const fallbackName = state.session?.user?.user_metadata?.full_name || state.session?.user?.email?.split('@')[0] || 'Usuario';
    let name = state.profile?.nombre_completo || fallbackName;
    if (/^bastian(?:vargas790|\s+vargas)?$/i.test(name.trim())) name = 'Bastián Vargas';
    const profileCargo = state.profile?.cargo || state.session?.user?.user_metadata?.cargo;
    const cargo = profileCargo || (/^Bastián Vargas$/i.test(name.trim()) ? 'Jefe de riego' : 'Cargo no registrado');
    const initials = name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
    $('#profileDisplayName').textContent = name;
    $('#profileJobTitle').textContent = cargo;
    $('#profileInitials').textContent = initials || 'AY';
    $('#profileName').textContent = name;
    $('#profileJob').textContent = cargo;
    $('#profileEmail').textContent = state.profile?.correo || state.session?.user?.email || 'Sin información';
    $('#profileRole').textContent = state.profile?.rol ? state.profile.rol.replace('_', ' ') : 'Sin información';
  }

  async function fetchIrrigations(range, quarterId = null) {
    let query = state.db.from('registros_riego').select('*').eq('activo', true).gte('fecha', range.start).lte('fecha', range.end).order('fecha', { ascending: true }).limit(2000);
    if (quarterId) query = query.eq('cuartel_id', quarterId);
    const result = await query;
    if (result.error) throw result.error;
    return result.data || [];
  }

  async function openDashboard(id) {
    state.selectedQuarter = state.quarters.find(quarter => String(quarter.id) === String(id));
    if (!state.selectedQuarter) return;
    state.dashboardDays = '30';
    $$('.period-tabs [data-days]').forEach(button => button.classList.toggle('active', button.dataset.days === '30'));
    go('dashboard');
    await loadQuarterDashboard();
  }

  async function loadQuarterDashboard() {
    const quarter = state.selectedQuarter;
    if (!quarter || !state.db) return;
    const range = rangeFor(state.dashboardDays);
    $('#dashboardTitle').textContent = `${quarter.codigo} · ${quarter.cultivo || 'Sin cultivo'}`;
    $('#dashboardMeta').textContent = [quarter.variedad, quarter.portainjerto].filter(Boolean).join(' · ') || 'Variedad y portainjerto sin información';
    $('#quarterDetails').innerHTML = [
      ['Caseta', quarter.caseta], ['Equipo', quarter.equipo], ['Superficie', finite(quarter.superficie_ha) ? formatHa(quarter.superficie_ha) : null], ['Fenología', quarter.estado_fenologico], ['Sonda', state.probes.find(probe => String(probe.cuartel_id) === String(quarter.id))?.identificador]
    ].map(([label, value]) => `<span>${label}: <b>${esc(value || 'Sin información')}</b></span>`).join('');
    $('#dashboardRange').textContent = 'Consultando registros del periodo…';
    $('#dashboardKpis').innerHTML = '<div class="empty-state compact"><strong>Cargando indicadores…</strong></div>';
    try {
      state.currentIrrigations = await fetchIrrigations(range, quarter.id);
      renderQuarterDashboard(range, state.currentIrrigations);
    } catch (error) {
      console.error(error);
      $('#dashboardRange').textContent = 'No fue posible cargar los registros.';
      showStatus('Error al cargar el dashboard.', 'error');
    }
  }

  function renderQuarterDashboard(range, rows) {
    const quarter = state.selectedQuarter;
    const eto = sum(rows, 'eto_mm');
    const etc = sum(rows, 'etc_mm');
    const rain = sum(rows, 'lluvia_efectiva_mm');
    const waterValues = rows.map(row => recordMm(row, quarter)).filter(value => value !== null);
    const water = waterValues.length ? waterValues.reduce((total, value) => total + value, 0) : null;
    const plannedHours = sum(rows, 'horas_programadas');
    const realHours = sum(rows, 'horas_reales');
    const plannedVolume = sum(rows, 'volumen_calculado_m3');
    const realVolumeValues = rows.map(row => numberOrNull(row.volumen_real_m3) ?? ((numberOrNull(row.caudal_real_m3_h) !== null && numberOrNull(row.horas_reales) !== null) ? Number(row.caudal_real_m3_h) * Number(row.horas_reales) : null)).filter(value => value !== null);
    const realVolume = realVolumeValues.length ? realVolumeValues.reduce((total, value) => total + value, 0) : null;
    const balance = water !== null && etc !== null ? water + (rain ?? 0) - etc : null;
    const last = rows.length ? rows[rows.length - 1].fecha : null;
    $('#dashboardRange').textContent = `${dateLabel(range.start)} al ${dateLabel(range.end)} · ${rows.length} registros utilizados`;
    const metrics = [
      ['ETo acumulada', eto, 'mm', ''], ['ETc acumulada', etc, 'mm', ''], ['Riego aplicado', water, 'mm', 'green'], ['Riego aplicado', realVolume ?? plannedVolume, 'm³', ''], ['Horas reales', realHours, 'h', ''], ['Lluvia efectiva', rain, 'mm', ''], ['Balance hídrico', balance, 'mm', balance !== null && Math.abs(balance) > 5 ? 'warn' : 'green'], ['Número de riegos', rows.length, '', ''], ['Último riego', last ? dateLabel(last) : null, '', '']
    ];
    $('#dashboardKpis').innerHTML = metrics.map(([label, value, unit, tone]) => `<article class="metric ${tone}"><span>${label}</span><strong>${typeof value === 'string' ? esc(value) : value === null ? '—' : `${fmt(value)} ${unit}`}</strong></article>`).join('');
    renderDonut('quarterDonut', 'quarterDonutLegend', 'quarterDonutPercent', irrigationStatus(rows, quarter));
    renderDailyChart(rows);
    renderExecution(plannedHours, realHours, plannedVolume, realVolume);
  }

  function renderDailyChart(rows) {
    $('.chart-legend')?.remove();
    if (!rows.length) {
      $('#dashboardChart').innerHTML = '<div class="empty-state"><strong>Sin datos para este periodo</strong><span>No se estiman valores que no estén registrados.</span></div>';
      $('#chartSummary').textContent = 'No hay registros disponibles para resumir.';
      return;
    }
    const values = rows.flatMap(row => [numberOrNull(row.eto_mm), numberOrNull(row.etc_mm), recordMm(row), numberOrNull(row.lluvia_efectiva_mm)]).filter(value => value !== null);
    const max = Math.max(...values, 1);
    $('#dashboardChart').innerHTML = rows.map(row => `<div class="chart-day"><span>${esc(row.fecha.slice(5))}</span><i class="bar eto" title="ETo ${fmt(row.eto_mm)} mm" style="height:${(numberOrNull(row.eto_mm) || 0) / max * 92}%"></i><i class="bar etc" title="ETc ${fmt(row.etc_mm)} mm" style="height:${(numberOrNull(row.etc_mm) || 0) / max * 92}%"></i><i class="bar water" title="Riego ${fmt(recordMm(row))} mm" style="height:${(recordMm(row) || 0) / max * 92}%"></i><i class="bar rain" title="Lluvia ${fmt(row.lluvia_efectiva_mm)} mm" style="height:${(numberOrNull(row.lluvia_efectiva_mm) || 0) / max * 92}%"></i></div>`).join('');
    $('#dashboardChart').insertAdjacentHTML('afterend', '<div class="chart-legend"><span><i style="background:#e2aa48"></i>ETo</span><span><i style="background:#c16c4d"></i>ETc</span><span><i style="background:#3d83b6"></i>Riego</span><span><i style="background:#76a9c7"></i>Lluvia</span></div>');
    $('#chartSummary').textContent = `El gráfico contiene ${rows.length} registros y compara solamente ETo, ETc, riego y lluvia en milímetros.`;
  }

  function renderExecution(plannedHours, realHours, plannedVolume, realVolume) {
    const pairs = [['Horas', plannedHours, realHours, 'h'], ['Volumen', plannedVolume, realVolume, 'm³']];
    $('#executionChart').innerHTML = pairs.map(([label, planned, real, unit]) => {
      const max = Math.max(planned || 0, real || 0, 1);
      return `<div><b>${label}</b><div class="comparison-list"><div class="comparison-row"><span>Programado</span><div class="comparison-track"><i style="width:${(planned || 0) / max * 100}%"></i></div><b>${planned === null ? '—' : `${fmt(planned)} ${unit}`}</b></div><div class="comparison-row"><span>Real</span><div class="comparison-track"><i style="width:${(real || 0) / max * 100}%;background:#3d83b6"></i></div><b>${real === null ? '—' : `${fmt(real)} ${unit}`}</b></div></div></div>`;
    }).join('');
  }

  function weightedMm(rows, getter) {
    const perQuarter = new Map();
    rows.forEach(record => {
      const quarter = quarterFor(record);
      const area = numberOrNull(quarter?.superficie_ha);
      const value = getter(record, quarter);
      if (area === null || area <= 0 || value === null) return;
      const key = String(quarter.id);
      const current = perQuarter.get(key) || { area, total: 0 };
      current.total += value;
      perQuarter.set(key, current);
    });
    if (!perQuarter.size) return null;
    let weighted = 0;
    let area = 0;
    perQuarter.forEach(item => { weighted += item.total * item.area; area += item.area; });
    return area ? weighted / area : null;
  }

  async function loadGeneralDashboard() {
    if (!state.db) return;
    const range = rangeFor(state.generalDays);
    $('#generalKpis').innerHTML = '<div class="empty-state compact"><strong>Calculando resumen…</strong></div>';
    try {
      const rows = await fetchIrrigations(range);
      renderGeneralDashboard(rows, range);
    } catch (error) {
      console.error(error);
      $('#generalKpis').innerHTML = '<div class="empty-state"><strong>No fue posible cargar el resumen</strong><span>Revisa la conexión e inténtalo nuevamente.</span></div>';
    }
  }

  function renderGeneralDashboard(rows, range) {
    const known = state.quarters.filter(quarter => finite(quarter.superficie_ha));
    const surface = known.reduce((total, quarter) => total + Number(quarter.superficie_ha), 0);
    const eto = weightedMm(rows, record => numberOrNull(record.eto_mm));
    const etc = weightedMm(rows, record => numberOrNull(record.etc_mm));
    const water = weightedMm(rows, (record, quarter) => recordMm(record, quarter));
    const rain = weightedMm(rows, record => numberOrNull(record.lluvia_efectiva_mm));
    const difference = water !== null && etc !== null ? water + (rain ?? 0) - etc : null;
    const quarterIds = new Set(rows.map(record => String(record.cuartel_id)));
    const latest = new Map();
    rows.forEach(record => latest.set(String(record.cuartel_id), record.fecha));
    const withoutRecent = state.quarters.filter(quarter => !quarterIds.has(String(quarter.id)));
    $('#generalKpis').innerHTML = [
      ['Superficie total', known.length ? formatHa(surface) : '—', 'Base de cuarteles'], ['Cuarteles con registros', quarterIds.size, `de ${state.quarters.length}`], ['Riego acumulado', water === null ? '—' : `${fmt(water)} mm`, 'Promedio ponderado'], ['ETc acumulada', etc === null ? '—' : `${fmt(etc)} mm`, 'Promedio ponderado'], ['Diferencia aporte/demanda', difference === null ? '—' : `${fmt(difference)} mm`, 'No equivale a estrés'], ['Última sincronización', new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' }), `${dateLabel(range.start)}–${dateLabel(range.end)}`]
    ].map(([label, value, note], index) => `<article class="kpi ${index === 0 ? 'primary' : ''}"><span>${label}</span><strong>${value}</strong><small>${note}</small></article>`).join('');
    renderDonut('generalDonut', 'generalDonutLegend', 'generalDonutPercent', irrigationStatus(rows));
    const cropStats = statsByCrop();
    const maxSurface = Math.max(...Object.values(cropStats).map(item => item.surface), 1);
    $('#surfaceBars').innerHTML = Object.entries(cropStats).map(([key, item]) => `<div class="horizontal-row"><span>${cropInfo[key].name}</span><div class="track"><i style="width:${item.surface / maxSurface * 100}%;--bar:${cropInfo[key].accent}"></i></div><b>${item.surfaceCount ? fmt(item.surface, 2) : '—'}</b></div>`).join('') || '<div class="empty-state compact"><strong>Sin superficies registradas</strong></div>';
    const waterValues = [['ETo', eto, '#e2aa48'], ['ETc', etc, '#c16c4d'], ['Riego', water, '#3d83b6'], ['Lluvia', rain, '#76a9c7']];
    const maxWater = Math.max(...waterValues.map(item => item[1] || 0), 1);
    $('#generalWaterBars').innerHTML = waterValues.map(([label, value, color]) => `<div class="summary-bar"><b>${value === null ? '—' : fmt(value)}</b><i style="height:${value === null ? 2 : value / maxWater * 110}px;--bar:${color}"></i><span>${label}</span></div>`).join('');
    $('#generalSummary').textContent = `Resumen de ${rows.length} registros. Los milímetros son promedios acumulados ponderados por la superficie registrada de los cuarteles con datos.`;
    $('#staleQuarters').innerHTML = withoutRecent.length ? withoutRecent.map(quarter => `<article class="review-item"><i aria-hidden="true"></i><div><b>${esc(quarter.codigo)} · ${esc(quarter.cultivo || 'Sin cultivo')}</b><span>Sin registros en el periodo seleccionado. Revisar si corresponde registrar.</span></div><button data-review-quarter="${esc(quarter.id)}" aria-label="Abrir ${esc(quarter.codigo)}">›</button></article>`).join('') : '<div class="empty-state compact"><strong>Todos los cuarteles tienen registros en el periodo</strong></div>';
    $$('[data-review-quarter]').forEach(button => { button.onclick = () => openDashboard(button.dataset.reviewQuarter); });
  }

  function setFormStep(step) {
    state.formStep = Math.max(1, Math.min(4, step));
    $$('.form-step').forEach(section => section.classList.toggle('active', Number(section.dataset.step) === state.formStep));
    $$('#irrigationStepper li').forEach((item, index) => {
      item.classList.toggle('active', index + 1 === state.formStep);
      item.classList.toggle('done', index + 1 < state.formStep);
    });
    $('#prevStep').hidden = state.formStep === 1;
    $('#nextStep').hidden = state.formStep === 4;
    $('#saveIrrigation').hidden = state.formStep !== 4;
    if (state.formStep === 4) renderIrrigationReview();
    $('#irrigationForm').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }

  function prepareIrrigationForm(quarterId = null) {
    if (!$('#irrigationDate').value) $('#irrigationDate').value = todayIso();
    if (quarterId) $('#irrigationQuarter').value = String(quarterId);
    if (!$('#irrigationResponsible').value) $('#irrigationResponsible').value = state.profile?.nombre_completo || '';
  }

  function validateCurrentStep() {
    $$('#irrigationForm [aria-invalid="true"]').forEach(field => field.removeAttribute('aria-invalid'));
    if (state.formStep === 1) {
      if (!$('#irrigationQuarter').value) return markFieldInvalid($('#irrigationQuarter'), 'Selecciona un cuartel.');
      if (!$('#irrigationDate').value) return markFieldInvalid($('#irrigationDate'), 'Selecciona la fecha del riego.');
    }
    const active = $('.form-step.active');
    const invalid = [...active.querySelectorAll('input,select,textarea')].find(field => !field.checkValidity());
    if (invalid) return markFieldInvalid(invalid, invalid.validationMessage || 'Revisa los campos del paso actual.');
    return '';
  }

  function markFieldInvalid(field, message) {
    field.setAttribute('aria-invalid', 'true');
    const descriptions = new Set((field.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean));
    descriptions.add('formMessage');
    field.setAttribute('aria-describedby', [...descriptions].join(' '));
    field.focus();
    return message;
  }

  function calculateEtc() {
    const eto = numberOrNull($('#irrigationEto').value);
    const kc = numberOrNull($('#irrigationKc').value);
    if (eto !== null && kc !== null) $('#irrigationEtc').value = (eto * kc).toFixed(2);
  }

  function renderIrrigationReview() {
    const quarter = state.quarters.find(item => String(item.id) === $('#irrigationQuarter').value);
    const items = [
      ['Cuartel', quarter ? `${quarter.codigo} · ${quarter.cultivo || 'Sin cultivo'}` : 'Sin información'], ['Fecha', dateLabel($('#irrigationDate').value)], ['ETo', numberOrNull($('#irrigationEto').value) === null ? 'Sin información' : `${fmt($('#irrigationEto').value)} mm`], ['ETc', numberOrNull($('#irrigationEtc').value) === null ? 'Sin información' : `${fmt($('#irrigationEtc').value)} mm`], ['Horas programadas', numberOrNull($('#irrigationHoursPlanned').value) === null ? 'Sin información' : `${fmt($('#irrigationHoursPlanned').value)} h`], ['Horas reales', numberOrNull($('#irrigationHoursReal').value) === null ? 'Sin información' : `${fmt($('#irrigationHoursReal').value)} h`]
    ];
    $('#irrigationReview').innerHTML = items.map(([label, value]) => `<div><span>${label}</span><b>${esc(value)}</b></div>`).join('');
  }

  function resetIrrigationForm() {
    $('#irrigationForm').reset();
    $('#irrigationDate').value = todayIso();
    $('#irrigationResponsible').value = state.profile?.nombre_completo || '';
    $('#formMessage').textContent = '';
    $('#formMessage').className = 'form-message';
    setFormStep(1);
  }

  async function saveIrrigation(event) {
    event.preventDefault();
    const message = $('#formMessage');
    const error = validateCurrentStep();
    if (error || !$('#irrigationConfirm').checked) {
      message.textContent = error || 'Confirma los datos antes de guardar.';
      message.className = 'form-message error';
      return;
    }
    const quarter = state.quarters.find(item => String(item.id) === $('#irrigationQuarter').value);
    if (!quarter?.organizacion_id) {
      message.textContent = 'El cuartel no tiene una organización válida.';
      message.className = 'form-message error';
      return;
    }
    $('#saveIrrigation').disabled = true;
    message.className = 'form-message';
    const flow = numberOrNull($('#irrigationFlow').value);
    const hoursReal = numberOrNull($('#irrigationHoursReal').value);
    const calculatedVolume = flow !== null && hoursReal !== null ? flow * hoursReal : numberOrNull($('#irrigationVolumePlanned').value);
    const payload = {
      organizacion_id: quarter.organizacion_id,
      cuartel_id: quarter.id,
      fecha: $('#irrigationDate').value,
      estado_fenologico: $('#irrigationPhenology').value.trim() || null,
      eto_mm: numberOrNull($('#irrigationEto').value),
      kc: numberOrNull($('#irrigationKc').value),
      etc_mm: numberOrNull($('#irrigationEtc').value),
      lluvia_efectiva_mm: numberOrNull($('#irrigationRain').value) ?? 0,
      volumen_calculado_m3: calculatedVolume,
      horas_programadas: numberOrNull($('#irrigationHoursPlanned').value),
      horas_reales: hoursReal,
      caudal_real_m3_h: flow,
      presion_bar: numberOrNull($('#irrigationPressure').value),
      estrategia: $('#irrigationStrategy').value || null,
      responsable: $('#irrigationResponsible').value.trim() || null,
      observaciones: $('#irrigationNotes').value.trim() || null,
      creado_por: state.session.user.id,
      actualizado_por: state.session.user.id
    };
    if (!navigator.onLine) {
      message.textContent = 'Guardando de forma segura en este dispositivo…';
      try {
        const localId = globalThis.crypto?.randomUUID?.() || `offline-${Date.now()}-${Math.random().toString(16).slice(2)}`;
        await putQueuedIrrigation({
          local_id: localId,
          user_id: state.session.user.id,
          organization_id: quarter.organizacion_id,
          quarter_code: quarter.codigo,
          queued_at: new Date().toISOString(),
          status: 'pending',
          retries: 0,
          payload
        });
        $('#saveIrrigation').disabled = false;
        message.textContent = 'Registro guardado en el dispositivo. Se sincronizará automáticamente cuando vuelva internet.';
        message.className = 'form-message success';
        showStatus('Riego guardado sin conexión.', 'success', 5000);
        await updateOfflineQueueState();
        setTimeout(() => { resetIrrigationForm(); go('inicio'); }, 1100);
      } catch (queueError) {
        console.error(queueError);
        $('#saveIrrigation').disabled = false;
        message.textContent = 'Este dispositivo no pudo guardar el registro localmente. No cierres el formulario e intenta nuevamente.';
        message.className = 'form-message error';
      }
      return;
    }
    message.textContent = 'Verificando duplicados…';
    const duplicate = await state.db.from('registros_riego').select('id').eq('cuartel_id', quarter.id).eq('fecha', $('#irrigationDate').value).eq('activo', true).limit(1);
    if (duplicate.error) {
      message.textContent = 'No fue posible verificar el registro. Intenta nuevamente.';
      message.className = 'form-message error';
      $('#saveIrrigation').disabled = false;
      return;
    }
    if (duplicate.data?.length) {
      message.textContent = 'Ya existe un registro activo para este cuartel y fecha. Ábrelo desde el dashboard antes de crear otro.';
      message.className = 'form-message error';
      $('#saveIrrigation').disabled = false;
      return;
    }
    message.textContent = 'Guardando en el servidor…';
    const result = await state.db.from('registros_riego').insert(payload).select('id').single();
    $('#saveIrrigation').disabled = false;
    if (result.error) {
      console.error(result.error);
      message.textContent = 'El servidor rechazó el registro. Revisa tus permisos y vuelve a intentar.';
      message.className = 'form-message error';
      return;
    }
    message.textContent = 'Registro guardado y confirmado por el servidor.';
    message.className = 'form-message success';
    showStatus('Riego guardado correctamente.', 'success');
    await refreshCoreData(false);
    const savedQuarter = quarter.id;
    setTimeout(() => { resetIrrigationForm(); openDashboard(savedQuarter); }, 900);
  }

  function collectCalicataReadings() {
    const rows = [];
    $$('.depth-card', $('#calicataReadings')).forEach(card => {
      const depth = numberOrNull($('.depth-value', card).value);
      $$('fieldset[data-profile]', card).forEach(profile => {
        const value = key => numberOrNull($(`[data-reading="${key}"]`, profile).value);
        const notMeasured = $('[data-reading="not_measured"]', profile).checked;
        rows.push({ perfil: profile.dataset.profile, profundidad_cm: depth, humedad_pct: notMeasured ? null : value('humedad_pct'), ce_ms_cm: notMeasured ? null : value('ce_ms_cm'), temperatura_c: notMeasured ? null : value('temperatura_c'), estado: notMeasured ? 'no_realizada' : 'medida' });
      });
    });
    return rows;
  }

  function collectCalicataObservations() {
    return $$('[data-observation]:checked', $('#calicataObservations')).map(input => {
      const card = input.closest('.observation-option');
      return { categoria: input.dataset.category, opcion_codigo: input.dataset.code, opcion_etiqueta: input.dataset.label, tipo: input.dataset.tone, perfil: $('[data-ob-profile]', card).value || null, profundidad_cm: numberOrNull($('[data-ob-depth]', card).value) };
    });
  }

  async function saveCalicata(event) {
    event.preventDefault();
    const message = $('#calicataMessage');
    const quarter = state.quarters.find(item => String(item.id) === $('#calicataQuarter').value);
    if (!quarter) { message.textContent='Selecciona un cuartel.'; message.className='form-message error'; return; }
    if (!$('#calicataDate').value || !$('#calicataConfirm').checked) { message.textContent='Completa la fecha y confirma el registro.'; message.className='form-message error'; return; }
    const readings = collectCalicataReadings();
    if (readings.some(row => !finite(row.profundidad_cm))) { message.textContent='Todas las profundidades deben ser mayores que cero.'; message.className='form-message error'; return; }
    if (!readings.some(row => row.estado === 'no_realizada' || [row.humedad_pct,row.ce_ms_cm,row.temperatura_c].some(finite))) { message.textContent='Ingresa al menos una lectura o marca una medición como no realizada.'; message.className='form-message error'; return; }
    const button=$('#saveCalicata'); button.disabled=true; message.textContent='Guardando ficha y lecturas…'; message.className='form-message';
    const base={ organizacion_id:quarter.organizacion_id,cuartel_id:quarter.id,fecha:$('#calicataDate').value,hora:$('#calicataTime').value||null,ubicacion:$('#calicataLocation').value.trim()||null,horas_desde_ultimo_riego:numberOrNull($('#calicataHoursSince').value),duracion_ultimo_riego_h:numberOrNull($('#calicataLastDuration').value),profundidad_hoyo_cm:numberOrNull($('#calicataPitDepth').value),profundidad_efectiva_raices_cm:numberOrNull($('#calicataRootDepth').value),union_bulbos:$('[name="bulbUnion"]:checked').value,responsable:$('#calicataResponsible').value.trim()||null,observaciones_generales:$('#calicataNotes').value.trim()||null,creado_por:state.session.user.id,actualizado_por:state.session.user.id };
    const created=await state.db.from('calicatas').insert(base).select('id').single();
    if (created.error) { console.error(created.error); button.disabled=false; message.textContent='No fue posible guardar. Revisa tus permisos y la conexión.'; message.className='form-message error'; return; }
    const childReadings=readings.map(row=>({...row,organizacion_id:quarter.organizacion_id,calicata_id:created.data.id}));
    const observations=collectCalicataObservations().map(row=>({...row,organizacion_id:quarter.organizacion_id,calicata_id:created.data.id}));
    const readingResult=await state.db.from('lecturas_calicata').insert(childReadings);
    const observationResult=observations.length ? await state.db.from('observaciones_calicata').insert(observations) : {error:null};
    if (readingResult.error || observationResult.error) { console.error(readingResult.error||observationResult.error); await state.db.from('calicatas').delete().eq('id',created.data.id); button.disabled=false; message.textContent='La ficha no quedó completa y fue anulada. Intenta nuevamente.'; message.className='form-message error'; return; }
    button.disabled=false; message.textContent='Calicata guardada correctamente.'; message.className='form-message success'; showStatus('Calicata guardada correctamente.','success');
    setTimeout(()=>{ $('#calicataForm').reset(); state.calicataDepths=[30,60,90]; prepareCalicataForm(); go('paneles'); openOperationalPanel('calicatas'); },800);
  }

  const CALICATA_DISPLAY_DEPTHS = [10, 30, 60, 70, 90, 120];
  const calicataQuarter = row => Array.isArray(row?.cuarteles) ? (row.cuarteles[0] || {}) : (row?.cuarteles || {});
  const calicataReadings = row => (row?.lecturas_calicata || []).filter(item => finite(item.profundidad_cm));
  const calicataValues = (readings, key, depth = null, profile = '') => readings
    .filter(item => (depth === null || Number(item.profundidad_cm) === Number(depth)) && (!profile || item.perfil === profile) && finite(item[key]))
    .map(item => Number(item[key]));
  const calicataStats = values => {
    const clean = values.filter(value => Number.isFinite(Number(value))).map(Number);
    if (!clean.length) return null;
    const min = Math.min(...clean); const max = Math.max(...clean);
    return { count: clean.length, avg: clean.reduce((sum, value) => sum + value, 0) / clean.length, min, max, range: max - min };
  };
  const calicataStatValue = (stats, digits, unit = '') => stats ? `${fmt(stats.avg, digits)}${unit ? ` ${unit}` : ''}` : 'No registrada';
  const calicataStatDetail = (stats, digits, unit = '') => stats ? `mín. ${fmt(stats.min, digits)}${unit ? ` ${unit}` : ''} · máx. ${fmt(stats.max, digits)}${unit ? ` ${unit}` : ''} · rango ${fmt(stats.range, digits)}${unit ? ` ${unit}` : ''} · ${stats.count} mediciones válidas` : 'No registrada';
  const calicataRowHasValidReading = row => calicataReadings(row).some(item => ['humedad_pct', 'ce_ms_cm', 'temperatura_c'].some(key => finite(item[key])));
  const calicataComplete = row => [30, 60, 90].every(depth => calicataReadings(row).some(item => Number(item.profundidad_cm) === depth && ['humedad_pct', 'ce_ms_cm', 'temperatura_c'].some(key => finite(item[key]))));
  const calicataLocation = row => row?.ubicacion || row?.zona || row?.sector || 'Ubicación no estructurada';
  const calicataDateTime = row => `${row?.fecha || ''}T${row?.hora || '12:00'}:00`;
  const calicataFilterValues = () => ({
    quarterId: $('#calicataDashboardQuarter')?.value || '', profile: $('#calicataDashboardProfile')?.value || '',
    crop: $('#calicataDashboardCrop')?.value || '', variety: $('#calicataDashboardVariety')?.value || '',
    date: $('#calicataDashboardDate')?.value || '', depth: $('#calicataDashboardDepth')?.value || '', location: $('#calicataDashboardLocation')?.value || ''
  });
  const calicataFilteredRows = (rows, filters) => rows.filter(row => {
    const quarter = calicataQuarter(row); const location = normal(calicataLocation(row));
    return (!filters.quarterId || String(row.cuartel_id) === String(filters.quarterId))
      && (!filters.crop || normal(quarter.cultivo) === normal(filters.crop))
      && (!filters.variety || normal(quarter.variedad) === normal(filters.variety))
      && (!filters.date || String(row.fecha) === String(filters.date))
      && (!filters.location || location === normal(filters.location))
      && (!filters.depth || calicataReadings(row).some(item => Number(item.profundidad_cm) === Number(filters.depth)));
  });
  const calicataGroupedDepth = (rows, key, profile = '') => {
    const readings = rows.flatMap(calicataReadings);
    const depths = [...new Set(readings.map(item => Number(item.profundidad_cm)).filter(finite))].sort((a, b) => a - b);
    return depths.map(depth => ({ depth, stats: calicataStats(calicataValues(readings, key, depth, profile)) }));
  };
  const calicataObservationRows = rows => rows.flatMap(row => (row.observaciones_calicata || []).map(observation => ({ ...observation, fecha: row.fecha, cuartel: calicataQuarter(row).codigo || 'Cuartel', ubicacion: calicataLocation(row) })));
  const calicataObservationMarkup = rows => {
    const observations = calicataObservationRows(rows);
    if (!observations.length) return '<div class="empty-state compact"><strong>Sin observaciones de terreno registradas</strong><span>Las observaciones se ingresan desde Calicatas Campo.</span></div>';
    return `<div class="calicata-observation-list">${observations.map(item => `<article class="observation-chip ${esc(item.tipo || 'observacion')}"><b>${esc(item.opcion_etiqueta || item.observacion || 'Observación')}</b><small>${esc([item.categoria, item.cuartel, dateLabel(item.fecha), item.profundidad_cm ? `${fmt(item.profundidad_cm, 0)} cm` : '', item.ubicacion].filter(Boolean).join(' · '))}</small></article>`).join('')}</div>`;
  };

  function renderCalicataDepthChart(canvasId, rows, key, unit, color, title = '', profile = '') {
    calicataCharts[canvasId]?.destroy();
    const canvas = $(`#${canvasId}`); if (!canvas || !globalThis.Chart) return;
    const grouped = calicataGroupedDepth(rows, key, profile);
    const labels = grouped.map(item => `${fmt(item.depth, 0)} cm`);
    calicataCharts[canvasId] = new globalThis.Chart(canvas, { type: 'bar', data: { labels, datasets: [{ label: title || unit, data: grouped.map(item => item.stats?.avg ?? null), backgroundColor: color, borderRadius: 7, maxBarThickness: 44 }] }, options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: false, title: { display: true, text: unit } } }, plugins: { legend: { display: false }, tooltip: { callbacks: { afterLabel: context => { const stat = grouped[context.dataIndex]?.stats; const rowContext = rows.length === 1 ? `${dateLabel(rows[0].fecha)} · ${calicataQuarter(rows[0]).codigo || 'Cuartel'}` : 'Conjunto de calicatas'; return stat ? `${rowContext} · Prof. ${grouped[context.dataIndex]?.depth} cm · n=${stat.count} · mín ${fmt(stat.min, 1)} · máx ${fmt(stat.max, 1)}` : `${rowContext} · No registrada`; } } } } } });
  }

  function renderCalicataHistory(canvasId, rows, key, unit, color) {
    calicataCharts[canvasId]?.destroy();
    const canvas = $(`#${canvasId}`); if (!canvas || !globalThis.Chart) return;
    const ordered = [...rows].sort((a, b) => calicataDateTime(a).localeCompare(calicataDateTime(b)) || String(a.id).localeCompare(String(b.id)));
    const depths = [...new Set(ordered.flatMap(row => calicataReadings(row).map(item => Number(item.profundidad_cm))).filter(finite))].sort((a, b) => a - b);
    const labels = ordered.map(row => `${dateLabel(row.fecha)} · ${calicataQuarter(row).codigo || 'Cuartel'}${calicataLocation(row) !== 'Ubicación no estructurada' ? ` · ${calicataLocation(row)}` : ''}`);
    const palette = [color, '#d49b3d', '#4f84a6', '#8a6848', '#8b5689', '#6e8c55'];
    const datasets = depths.map((depth, index) => ({ label: `${fmt(depth, 0)} cm`, data: ordered.map(row => calicataStats(calicataValues(calicataReadings(row), key, depth))?.avg ?? null), borderColor: palette[index % palette.length], backgroundColor: palette[index % palette.length], spanGaps: false, tension: .2, pointRadius: 3, pointHoverRadius: 5 }));
    calicataCharts[canvasId] = new globalThis.Chart(canvas, { type: 'line', data: { labels, datasets }, options: { responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, scales: { y: { beginAtZero: false, title: { display: true, text: unit } }, x: { ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 6 } } }, plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8 } }, tooltip: { callbacks: { afterLabel: context => { const row = ordered[context.dataIndex]; const depth = depths[context.datasetIndex]; const stat = calicataStats(calicataValues(calicataReadings(row), key, depth)); return stat ? `Prof. ${depth} cm · n=${stat.count} · ${fmt(stat.min, 1)}–${fmt(stat.max, 1)}` : 'No registrada'; } } } } } });
  }

  async function renderCalicataDashboard(quarterId = '', profile = '', suppliedFilters = {}) {
    $('#panelFrameWrap').innerHTML = '<div class="empty-state"><strong>Cargando calicatas…</strong><span>Consultando registros actuales de Supabase.</span></div>';
    const result = await state.db.from('calicatas').select('*,cuarteles(codigo,cultivo,variedad),lecturas_calicata(*),observaciones_calicata(*)').eq('activo', true).order('fecha', { ascending: false }).order('hora', { ascending: false }).limit(2000);
    if (result.error) { console.error(result.error); $('#panelFrameWrap').innerHTML = '<div class="empty-state"><strong>No fue posible cargar las calicatas</strong><span>Revisa la conexión, permisos de lectura y vuelve a intentar.</span></div>'; return false; }
    const allRows = [...new Map((result.data || []).filter(row => row?.id).map(row => [String(row.id), row])).values()];
    if (allRows.length) {
      const photoResult = await state.db.from('fotos_calicata').select('id,calicata_id,url,storage_path').in('calicata_id', allRows.map(row => row.id));
      if (!photoResult.error) allRows.forEach(row => { row.fotos_calicata = (photoResult.data || []).filter(photo => String(photo.calicata_id) === String(row.id)); });
    }
    const filters = { quarterId, profile, crop: '', variety: '', date: '', depth: '', location: '', ...suppliedFilters };
    const rows = calicataFilteredRows(allRows, filters).sort((a, b) => calicataDateTime(b).localeCompare(calicataDateTime(a)));
    const allReadings = rows.flatMap(calicataReadings);
    const globalStats = { humedad_pct: calicataStats(calicataValues(allReadings, 'humedad_pct')), ce_ms_cm: calicataStats(calicataValues(allReadings, 'ce_ms_cm')), temperatura_c: calicataStats(calicataValues(allReadings, 'temperatura_c')) };
    const quarterSelected = Boolean(filters.quarterId);
    const latest = rows.find(calicataRowHasValidReading) || rows[0];
    const latestRows = latest ? [latest] : [];
    const evaluatedQuarters = unique(allRows.map(row => calicataQuarter(row).codigo || row.cuartel_id));
    const latestDate = allRows.map(row => row.fecha).filter(Boolean).sort().at(-1);
    const complete = rows.filter(calicataComplete).length; const allComplete = allRows.filter(calicataComplete).length; const partial = Math.max(0, rows.length - complete);
    const profiles = CALICATA_PROFILES.map(([code, label]) => `<option value="${code}" ${filters.profile === code ? 'selected' : ''}>${label}</option>`).join('');
    const crops = unique(allRows.map(row => calicataQuarter(row).cultivo)); const varieties = unique(allRows.map(row => calicataQuarter(row).variedad)); const locations = unique(allRows.map(calicataLocation));
    const depths = [...new Set(allRows.flatMap(row => calicataReadings(row).map(item => Number(item.profundidad_cm))).filter(finite))].sort((a, b) => a - b);
    const selectedQuarter = latest ? calicataQuarter(latest) : {};
    const selectedReadings = latestRows.flatMap(calicataReadings);
    const selectedDepths = [...new Set([...CALICATA_DISPLAY_DEPTHS, ...selectedReadings.map(item => Number(item.profundidad_cm)).filter(finite)])].sort((a, b) => a - b);
    const depthRows = selectedDepths.map(depth => { const humidity = calicataStats(calicataValues(selectedReadings, 'humedad_pct', depth, filters.profile)); const ce = calicataStats(calicataValues(selectedReadings, 'ce_ms_cm', depth, filters.profile)); const temp = calicataStats(calicataValues(selectedReadings, 'temperatura_c', depth, filters.profile)); return `<tr><th>${fmt(depth, 0)} cm</th><td>${calicataStatValue(humidity, 1, '%')}<small>${calicataStatDetail(humidity, 1, '%')}</small></td><td>${calicataStatValue(ce, 2, 'mS/cm')}<small>${calicataStatDetail(ce, 2, 'mS/cm')}</small></td><td>${calicataStatValue(temp, 1, '°C')}<small>${calicataStatDetail(temp, 1, '°C')}</small></td></tr>`; }).join('');
    const pointRows = selectedDepths.map(depth => { const values = CALICATA_PROFILES.map(([code]) => calicataStats(calicataValues(selectedReadings, 'humedad_pct', depth, code))?.avg ?? null); const average = calicataStats(values.filter(finite))?.avg ?? null; return `<tr><th>${fmt(depth, 0)} cm</th>${values.map(value => `<td>${finite(value) ? `${fmt(value, 1)}%` : 'No registrada'}</td>`).join('')}<td>${finite(average) ? `${fmt(average, 2)}%` : 'No registrada'}</td></tr>`; }).join('');
    const detail = rows.map(row => { const quarter = calicataQuarter(row); const readingCount = calicataReadings(row).reduce((sum, item) => sum + ['humedad_pct', 'ce_ms_cm', 'temperatura_c'].filter(key => finite(item[key])).length, 0); const observations = (row.observaciones_calicata || []).length; const photos = (row.fotos_calicata || []).length; return `<article><div><b>${esc(quarter.codigo || 'Cuartel')} · ${dateLabel(row.fecha)}</b><small>${esc([quarter.cultivo, quarter.variedad, calicataLocation(row), row.responsable].filter(Boolean).join(' · ') || 'Registro de calicata')}</small></div><span class="record-state">${readingCount} mediciones · ${observations} observaciones${photos ? ` · ${photos} fotos` : ''}</span></article>`; }).join('');
    const syncText = navigator.onLine ? `En línea · consulta directa a Supabase · ${new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })}` : 'Sin conexión · se muestran los últimos datos disponibles';
    const globalObservationCount = calicataObservationRows(allRows).length;
    const globalKpis = `<div class="native-kpis calicata-global-kpis"><article><span>Calicatas registradas</span><strong>${allRows.length}</strong><small>${allComplete} completas · ${Math.max(0, allRows.length - allComplete)} parciales</small></article><article><span>Cuarteles evaluados</span><strong>${evaluatedQuarters.length}</strong><small>Con al menos un registro activo</small></article><article><span>Última evaluación</span><strong>${latestDate ? dateLabel(latestDate) : 'No registrada'}</strong><small>Fecha más reciente</small></article><article><span>Humedad promedio global</span><strong>${calicataStatValue(globalStats.humedad_pct, 1, '%')}</strong><small>Basado en ${globalStats.humedad_pct?.count || 0} mediciones válidas</small></article><article><span>CE promedio global</span><strong>${calicataStatValue(globalStats.ce_ms_cm, 2, 'mS/cm')}</strong><small>Basado en ${globalStats.ce_ms_cm?.count || 0} mediciones válidas</small></article><article><span>Temperatura promedio global</span><strong>${calicataStatValue(globalStats.temperatura_c, 1, '°C')}</strong><small>Basado en ${globalStats.temperatura_c?.count || 0} mediciones válidas</small></article><article><span>Observaciones de terreno</span><strong>${globalObservationCount}</strong><small>Ingresadas desde Calicatas Campo · no diagnóstico</small></article><article><span>Estado de sincronización</span><strong class="sync-kpi">${navigator.onLine ? 'En línea' : 'Offline'}</strong><small>${esc(syncText)}</small></article></div>`;
    const quarterKpis = `<div class="native-kpis calicata-global-kpis"><article><span>Última evaluación válida</span><strong>${latest?.fecha ? dateLabel(latest.fecha) : 'No registrada'}</strong><small>${esc([selectedQuarter.cultivo, selectedQuarter.variedad].filter(Boolean).join(' · ') || 'Cultivo y variedad sin información')}</small></article><article><span>Calicatas del cuartel</span><strong>${rows.length}</strong><small>${complete} completas · ${partial} parciales</small></article><article><span>Humedad total del perfil</span><strong>${calicataStatValue(calicataStats(calicataValues(selectedReadings, 'humedad_pct', null, filters.profile)), 1, '%')}</strong><small>Basado en ${calicataStats(calicataValues(selectedReadings, 'humedad_pct', null, filters.profile))?.count || 0} mediciones válidas</small></article><article><span>Horas desde el último riego</span><strong>${finite(latest?.horas_desde_ultimo_riego) ? `${fmt(latest.horas_desde_ultimo_riego, 1)} h` : 'No registrada'}</strong><small>Desde la última calicata válida</small></article><article><span>Profundidad efectiva de raíces</span><strong>${finite(latest?.profundidad_efectiva_raices_cm) ? `${fmt(latest.profundidad_efectiva_raices_cm, 0)} cm` : 'No registrada'}</strong><small>Dato ingresado en terreno</small></article><article><span>Estado de bulbos</span><strong>${esc(latest?.union_bulbos || 'No registrada')}</strong><small>${esc(calicataLocation(latest || {}))}</small></article></div>`;
    const alertsMessage = '<div class="calicata-threshold-note"><b>Sin umbrales agronómicos configurados.</b> Se muestran datos descriptivos y observaciones de terreno.</div>';
    $('#panelFrameWrap').innerHTML = `<div class="native-dashboard calicatas"><div class="calicata-action"><button class="primary-button" data-go="calicata" type="button">＋ Registrar nueva calicata</button><span>Fuente: Calicatas Campo · solo visualización y análisis aquí</span></div><section class="calicata-filters"><label>Cuartel<select id="calicataDashboardQuarter"><option value="">Todos los cuarteles</option>${state.quarters.map(item => `<option value="${esc(item.id)}" ${String(item.id) === String(filters.quarterId) ? 'selected' : ''}>${esc(item.codigo)} · ${esc(item.cultivo || 'Sin cultivo')}</option>`).join('')}</select></label><label>Punto de medición<select id="calicataDashboardProfile"><option value="" ${!filters.profile ? 'selected' : ''}>Todos: centro · izquierda · derecha</option>${profiles}</select></label><label>Cultivo<select id="calicataDashboardCrop"><option value="">Todos los cultivos</option>${crops.map(value => `<option value="${esc(value)}" ${normal(value) === normal(filters.crop) ? 'selected' : ''}>${esc(value)}</option>`).join('')}</select></label><label>Variedad<select id="calicataDashboardVariety"><option value="">Todas las variedades</option>${varieties.map(value => `<option value="${esc(value)}" ${normal(value) === normal(filters.variety) ? 'selected' : ''}>${esc(value)}</option>`).join('')}</select></label><label>Fecha<input id="calicataDashboardDate" type="date" value="${esc(filters.date)}"></label><label>Profundidad<select id="calicataDashboardDepth"><option value="">Todas las profundidades</option>${depths.map(value => `<option value="${value}" ${String(value) === String(filters.depth) ? 'selected' : ''}>${fmt(value, 0)} cm</option>`).join('')}</select></label><label>Ubicación/zona<select id="calicataDashboardLocation"><option value="">Todas las ubicaciones</option>${locations.map(value => `<option value="${esc(value)}" ${normal(value) === normal(filters.location) ? 'selected' : ''}>${esc(value)}</option>`).join('')}</select></label></section>${quarterSelected ? `<div class="calicata-view-label"><span class="eyebrow">Análisis específico</span><b>${esc(selectedQuarter.codigo || 'Cuartel seleccionado')}</b><small>Se utiliza la última calicata válida registrada para el detalle.</small></div>${quarterKpis}<section class="native-records"><span class="eyebrow">Perfil de la última calicata</span><h3>Humedad, CE y temperatura por profundidad</h3><div class="calicata-table-wrap"><table class="calicata-table"><thead><tr><th>Profundidad</th><th>Humedad</th><th>CE</th><th>Temperatura</th></tr></thead><tbody>${depthRows || '<tr><td colspan="4">No registrada</td></tr>'}</tbody></table></div></section><section class="native-records"><span class="eyebrow">Distribución dentro del perfil</span><h3>Comparación centro · izquierda · derecha</h3><div class="calicata-table-wrap"><table class="calicata-table"><thead><tr><th>Profundidad</th><th>Centro/corona</th><th>Izquierda</th><th>Derecha</th><th>Promedio</th></tr></thead><tbody>${pointRows || '<tr><td colspan="5">No registrada</td></tr>'}</tbody></table></div></section>` : globalKpis}<section class="calicata-chart-grid"><section class="native-chart"><span class="eyebrow">Perfil descriptivo</span><h3>${quarterSelected ? `Humedad promedio por profundidad — ${esc(selectedQuarter.codigo || 'cuartel')}` : 'Humedad promedio por profundidad — conjunto de calicatas'}</h3><div class="trend-canvas"><canvas id="calicataHumidityProfileChart"></canvas></div><p class="data-note">Promedios por profundidad; cero es válido y una profundidad sin mediciones aparece como “No registrada”.</p></section><section class="native-chart"><span class="eyebrow">Conductividad eléctrica</span><h3>CE promedio por profundidad</h3><div class="trend-canvas"><canvas id="calicataCeAverageChart"></canvas></div></section><section class="native-chart"><span class="eyebrow">Conductividad eléctrica</span><h3>CE máxima por profundidad</h3><div class="trend-canvas"><canvas id="calicataCeMaxChart"></canvas></div></section><section class="native-chart"><span class="eyebrow">Temperatura</span><h3>Temperatura promedio por profundidad</h3><div class="trend-canvas"><canvas id="calicataTempProfileChart"></canvas></div></section></section><section class="native-chart"><span class="eyebrow">Histórico por fecha</span><h3>Tendencia histórica de humedad</h3>${rows.length < 2 ? '<div class="empty-state compact"><strong>Se necesita más de una evaluación para mostrar una tendencia histórica.</strong></div>' : '<div class="trend-canvas"><canvas id="calicataHumidityHistoryChart"></canvas></div>'}</section><section class="native-records"><span class="eyebrow">Observaciones y umbrales</span><h3>Observaciones de terreno</h3>${calicataObservationMarkup(quarterSelected ? latestRows : rows)}${alertsMessage}</section><section class="native-records"><span class="eyebrow">Historial sincronizado</span><h3>Registros de la fuente</h3>${detail || '<div class="empty-state compact"><strong>Aún no existen registros para esta selección</strong><span>Cambia los filtros o registra una nueva calicata en Calicatas Campo.</span></div>'}</section></div>`;
    const registerButton = $('[data-go="calicata"]', $('#panelFrameWrap'));
    if (registerButton) registerButton.outerHTML = `<a class="primary-button" href="${CALICATAS_APP_URL}" target="_blank" rel="noopener noreferrer">＋ Registrar nueva calicata</a>`;
    $('#calicataDashboardLocation')?.closest('label')?.remove();
    const rerender = () => { const next = calicataFilterValues(); renderCalicataDashboard(next.quarterId, next.profile, next); };
    ['#calicataDashboardQuarter', '#calicataDashboardProfile', '#calicataDashboardCrop', '#calicataDashboardVariety', '#calicataDashboardDate', '#calicataDashboardDepth', '#calicataDashboardLocation'].forEach(selector => { const control = $(selector); if (control) control.addEventListener(control.type === 'date' ? 'change' : 'change', rerender); });
    const chartRows = quarterSelected ? latestRows : rows;
    renderCalicataDepthChart('calicataHumidityProfileChart', chartRows, 'humedad_pct', 'H %', '#397653', 'Humedad promedio', filters.profile);
    renderCalicataDepthChart('calicataCeAverageChart', chartRows, 'ce_ms_cm', 'mS/cm', '#8a6848', 'CE promedio', filters.profile);
    const ceMaxCanvas = $('#calicataCeMaxChart');
    if (ceMaxCanvas) { const grouped = calicataGroupedDepth(chartRows, 'ce_ms_cm', filters.profile); calicataCharts.calicataCeMaxChart?.destroy(); calicataCharts.calicataCeMaxChart = new globalThis.Chart(ceMaxCanvas, { type: 'bar', data: { labels: grouped.map(item => `${fmt(item.depth, 0)} cm`), datasets: [{ label: 'CE máxima', data: grouped.map(item => item.stats?.max ?? null), backgroundColor: '#b6533c', borderRadius: 7, maxBarThickness: 44 }] }, options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, title: { display: true, text: 'mS/cm' } } }, plugins: { legend: { display: false } } } }); }
    renderCalicataDepthChart('calicataTempProfileChart', chartRows, 'temperatura_c', '°C', '#c16c4d', 'Temperatura promedio', filters.profile);
    if (rows.length >= 2) renderCalicataHistory('calicataHumidityHistoryChart', rows, 'humedad_pct', 'H %', '#397653');
    return true;
  }

  async function loadTechnical() {
    if (state.technicalLoaded || !state.db) return;
    const result = await state.db.from('datos_tecnicos').select('*,fuentes_tecnicas(*)').order('cultivo').limit(500);
    state.technicalLoaded = true;
    if (result.error) console.error(result.error);
    state.technical = result.data || [];
    const existing = new Set(state.technical.map(item => `${cropKey(item.cultivo)}|${normal(item.tema)}`));
    Object.entries(globalThis.YOYE_TECHNICAL_FALLBACK || {}).forEach(([cultivo, topics]) => Object.entries(topics).forEach(([tema, valor_texto], index) => {
      if (!existing.has(`${cultivo}|${normal(tema)}`)) state.technical.push({ id: `base-${cultivo}-${index}`, cultivo, tema, valor_texto, fuentes_tecnicas: { documento: 'Ficha técnica Agrícola Yoye', institucion: 'Biblioteca interna del campo' } });
    }));
    try { localStorage.setItem(TECHNICAL_CACHE, JSON.stringify({ savedAt: new Date().toISOString(), rows: state.technical })); } catch {}
    renderTechnical();
  }

  function renderTechnical() {
    const term = normal($('#technicalSearch').value);
    const rows = state.technical.filter(item => !/^(riego|ficha de cuartel|registro de cuartel)$/i.test(String(item.tema || '').trim())).filter(item => !term || normal([item.cultivo, item.tema, item.valor_texto, item.fuentes_tecnicas?.documento, item.fuentes_tecnicas?.institucion].join(' ')).includes(term));
    $('#technicalContent').innerHTML = rows.length ? rows.map(item => {
      const source = item.fuentes_tecnicas;
      const sourceText = source ? [source.documento, source.institucion, source.ano, source.pagina_capitulo].filter(Boolean).join(' · ') : 'Fuente sin información';
      return `<article class="technical-card"><span class="eyebrow">${esc(item.cultivo)} · ${esc(item.tema)}</span><h2>${esc(item.especie_tipo || item.tema)}</h2><p>${esc(item.valor_texto)}</p>${item.limitaciones ? `<p><b>Limitaciones:</b> ${esc(item.limitaciones)}</p>` : ''}<div class="technical-source"><b>Fuente:</b> ${esc(sourceText)}</div>${String(item.valor_texto || '').length >= 180 ? `<div class="technical-actions"><button data-read-technical="${esc(item.id)}" aria-label="Reproducir este apartado" title="Reproducir">▶</button><button data-copy-technical="${esc(item.id)}" aria-label="Copiar este apartado" title="Copiar">⧉</button></div>` : ''}</article>`;
    }).join('') : '<div class="empty-state"><strong>Sin información técnica</strong><span>No hay datos respaldados que coincidan con la búsqueda.</span></div>';
  }

  function exportCsv() {
    const rows = filteredQuarters();
    const headers = ['Código', 'Cultivo', 'Variedad', 'Caseta', 'Equipo', 'Superficie ha', 'Sonda', 'Estado', 'Última actualización'];
    const probeIds = new Set(state.probes.map(probe => String(probe.cuartel_id)));
    const csvRows = rows.map(quarter => [quarter.codigo, quarter.cultivo, quarter.variedad, quarter.caseta, quarter.equipo, quarter.superficie_ha, probeIds.has(String(quarter.id)) ? 'Sí' : 'No', quarter.estado, quarter.actualizado_en]);
    const quote = value => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const csv = '\ufeff' + [headers, ...csvRows].map(row => row.map(quote).join(';')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `cuarteles-yoye-${todayIso()}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showStatus(`${rows.length} cuarteles exportados.`, 'success');
  }

  function handleTechnicalAction(event) {
    const guideCopy = event.target.closest('[data-guide-copy]');
    const guideRead = event.target.closest('[data-guide-read]');
    if (guideCopy || guideRead) {
      const container = event.target.closest('[data-guide-text]');
      const text = container?.dataset.guideText || '';
      if (guideCopy) navigator.clipboard?.writeText(text).then(() => showStatus('Contenido técnico copiado.', 'success'));
      if (guideRead) speakTechnicalText(text, guideRead);
      return;
    }
    const copyButton = event.target.closest('[data-copy-technical]');
    const readButton = event.target.closest('[data-read-technical]');
    const id = copyButton?.dataset.copyTechnical || readButton?.dataset.readTechnical;
    if (!id) return;
    const item = state.technical.find(row => String(row.id) === String(id));
    if (!item) return;
    if (copyButton) navigator.clipboard?.writeText(item.valor_texto).then(() => showStatus('Contenido técnico copiado.', 'success'));
    if (readButton) speakTechnicalText(item.valor_texto, readButton);
  }

  function speakTechnicalText(text, button) {
      if (speechSynthesis.speaking && button?.dataset.playing === 'true') {
        speechSynthesis.cancel();
        button.dataset.playing = 'false'; button.textContent = '▶';
        return;
      }
      speechSynthesis.cancel();
      $$('[data-guide-read], [data-read-technical]').forEach(item => { item.dataset.playing = 'false'; item.textContent = '▶'; });
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'es-CL';
      utterance.rate = .94;
      utterance.pitch = .92;
      const voices = speechSynthesis.getVoices();
      const spanish = voices.filter(voice => /^es(?:-|_)/i.test(voice.lang));
      utterance.voice = spanish.find(voice => /jorge|diego|pablo|carlos|miguel|antonio|andrés|andres|male|hombre/i.test(voice.name)) || spanish.find(voice => /es[-_]CL/i.test(voice.lang)) || spanish[0] || null;
      utterance.onend = utterance.onerror = () => { if (button) { button.dataset.playing = 'false'; button.textContent = '▶'; } };
      if (button) { button.dataset.playing = 'true'; button.textContent = 'Ⅱ'; }
      speechSynthesis.speak(utterance);
  }

  function bindEvents() {
    document.addEventListener('click', event => {
      const nav = event.target.closest('[data-go]');
      if (nav) { event.preventDefault(); go(nav.dataset.go); }
      const panelShortcut = event.target.closest('[data-open-panel]');
      if (panelShortcut) {
        event.preventDefault();
        go('paneles');
        openOperationalPanel(panelShortcut.dataset.openPanel);
      }
      const retry = event.target.closest('[data-retry-panel]');
      if (retry) { state.activePanel = retry.dataset.retryPanel; refreshActivePanel(); }
      handleTechnicalAction(event);
    });
    addEventListener('online', () => { setConnection(true); updateOfflineQueueState(); syncPendingIrrigations(false); loadOperationalData(true); });
    addEventListener('offline', () => { setConnection(false); updateOfflineQueueState(); });
    $('#connectionStatus').onclick = () => showStatus(navigator.onLine ? 'Conexión activa. Los registros nuevos se guardan en Supabase y se sincroniza la cola local.' : 'Sin conexión. Puedes registrar riegos; quedarán guardados en este dispositivo hasta recuperar señal.');
    ['#quarterSearch', '#filterCrop', '#filterHouse', '#filterEquipment', '#filterProbe', '#quarterSort'].forEach(selector => $(selector).addEventListener(selector === '#quarterSearch' ? 'input' : 'change', renderQuarters));
    $('#refreshQuarters').onclick = () => refreshCoreData(true);
    $('#exportCsv').onclick = exportCsv;
    $('#printQuarters').onclick = () => window.print();
    $$('.period-tabs [data-days]').forEach(button => { button.onclick = async () => { state.dashboardDays = button.dataset.days; $$('.period-tabs [data-days]').forEach(item => item.classList.toggle('active', item === button)); await loadQuarterDashboard(); }; });
    $$('#generalPeriods [data-general-days]').forEach(button => { button.onclick = () => { state.generalDays = button.dataset.generalDays; $$('#generalPeriods button').forEach(item => item.classList.toggle('active', item === button)); loadGeneralDashboard(); }; });
    $('#irrigateSelected').onclick = () => { const id = state.selectedQuarter?.id; go('riego'); prepareIrrigationForm(id); };
    $('#nextStep').onclick = () => { const error = validateCurrentStep(); if (error) { $('#formMessage').textContent = error; $('#formMessage').className = 'form-message error'; return; } $('#formMessage').textContent = ''; setFormStep(state.formStep + 1); };
    $('#prevStep').onclick = () => setFormStep(state.formStep - 1);
    $('#cancelIrrigation').onclick = () => { resetIrrigationForm(); go('inicio'); };
    $('#irrigationForm').onsubmit = saveIrrigation;
    $('#calicataForm').onsubmit = saveCalicata;
    $('#cancelCalicata').onclick = () => go('paneles');
    $('#addCalicataDepth').onclick = () => { const next=prompt('Nueva profundidad en centímetros:','120'); const value=numberOrNull(next); if(value>0&&!state.calicataDepths.includes(value)){state.calicataDepths.push(value);state.calicataDepths.sort((a,b)=>a-b);renderCalicataReadings();} };
    $('#calicataReadings').onclick = event => { const remove=event.target.closest('.remove-depth'); if(!remove)return; const depth=numberOrNull($('.depth-value',remove.closest('.depth-card')).value); state.calicataDepths=state.calicataDepths.filter(item=>item!==depth); renderCalicataReadings(); };
    $('#quarterEditForm').onsubmit = saveQuarterChanges;
    $('#cancelQuarterEdit').onclick = () => $('#quarterEditDialog').close();
    $('#syncOfflineQueue').onclick = () => syncPendingIrrigations(true);
    $('#irrigationEto').addEventListener('input', calculateEtc);
    $('#irrigationKc').addEventListener('input', calculateEtc);
    $('#technicalSearch').addEventListener('input', renderTechnical);
    $$('.operation-card[data-panel]').forEach(card => {
      // Every operational card opens its native dashboard in this app.
      // Aforo/coeficiente de uniformidad must not redirect to the standalone
      // Calicatas/Aforo application.
      card.onclick = () => openOperationalPanel(card.dataset.panel);
    });
    $('#refreshPanel').onclick = refreshActivePanel;
    $('#moreButton').onclick = () => $('#moreDialog').showModal();
    $('#profileButton').onclick = () => $('#profileDialog').showModal();
    $('#openProfile').onclick = () => { $('#moreDialog').close(); $('#profileDialog').showModal(); };
    $('#openPasswordChange').onclick = () => { $('#moreDialog').close(); $('#profileDialog').showModal(); $('#passwordReset').focus(); };
    $('#openEmailChange').onclick = () => { $('#moreDialog').close(); $('#emailMessage').textContent = ''; $('#newEmail').value = state.profile?.correo || state.session?.user?.email || ''; $('#emailDialog').showModal(); };
    $('#openHelp').onclick = () => { $('#moreDialog').close(); $('#helpNote').value = localStorage.getItem('yoye-help-note') || ''; $('#helpMessage').textContent = ''; $('#helpDialog').showModal(); };
    $$('dialog .dialog-close').forEach(button => { button.onclick = () => button.closest('dialog').close(); });
    $('#signOut').onclick = async () => { await state.db?.auth.signOut(); location.reload(); };
    $('#passwordReset').onclick = async () => {
      const email = state.profile?.correo || state.session?.user?.email;
      if (!email) return;
      const result = await state.db.auth.resetPasswordForEmail(email, { redirectTo: new URL('../', location.href).href });
      $('#profileMessage').textContent = result.error ? 'No fue posible enviar el correo.' : 'Se envió un enlace de recuperación al correo registrado.';
    };
    $('#saveEmail').onclick = async () => {
      const email = $('#newEmail').value.trim();
      if (!/^\S+@\S+\.\S+$/.test(email)) { $('#emailMessage').textContent = 'Ingresa un correo válido.'; return; }
      const result = await state.db?.auth.updateUser({ email });
      $('#emailMessage').textContent = result?.error ? 'No fue posible solicitar el cambio.' : 'Revisa ambos correos y confirma el enlace de seguridad.';
    };
    $('#saveHelpNote').onclick = () => {
      localStorage.setItem('yoye-help-note', $('#helpNote').value.trim());
      $('#helpMessage').textContent = 'Nota guardada en este dispositivo.';
    };
    addEventListener('beforeinstallprompt', event => { event.preventDefault(); state.installPrompt = event; });
  }

  async function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    try { await navigator.serviceWorker.register('sw.js', { scope: './' }); }
    catch (error) { console.warn('No se pudo registrar el modo instalable', error); }
  }

  function init() {
    restorePanelCache();
    try {
      const cachedTechnical = JSON.parse(localStorage.getItem(TECHNICAL_CACHE) || '{}');
      if (Array.isArray(cachedTechnical.rows) && cachedTechnical.rows.length) state.technical = cachedTechnical.rows;
    } catch {}
    bindEvents();
    setConnection(navigator.onLine);
    $('#greeting').textContent = greeting();
    const todayLabel = $('#today');
    if (todayLabel) todayLabel.textContent = new Intl.DateTimeFormat('es-CL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
    $('#irrigationDate').value = todayIso();
    registerServiceWorker();
    updateOfflineQueueState();
    async function handleAuthReady(client, session) {
      state.db = client;
      state.session = session;
      if (!state.db || !state.session) return;
      await restoreCoreSnapshot();
      if (navigator.onLine) await refreshCoreData(false);
      await updateOfflineQueueState();
      await syncPendingIrrigations(false);
      const requested = location.hash.slice(1);
      go(requested && $(`.view#${CSS.escape(requested)}`) ? requested : 'inicio');
    }

    if (window.yoyeAuthState) {
      handleAuthReady(window.yoyeAuthState.client, window.yoyeAuthState.session);
    }

    addEventListener('yoye-auth-ready', async event => {
      await handleAuthReady(event.detail.client, event.detail.session);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
