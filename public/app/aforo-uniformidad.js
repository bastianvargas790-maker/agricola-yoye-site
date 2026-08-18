import { AFORO_LINES, AFORO_POSITIONS, calculateAforo, calculateFlow } from './aforo-calculations.mjs';

(() => {
  'use strict';

  const root = document.querySelector('#aforoModuleRoot');
  if (!root) return;
  const $ = (selector, scope = root) => scope.querySelector(selector);
  const $$ = (selector, scope = root) => [...scope.querySelectorAll(selector)];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  const normal = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const numberOrNull = value => value === '' || value == null || !Number.isFinite(Number(value)) ? null : Number(value);
  const finite = value => value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value));
  const today = () => new Date().toISOString().slice(0, 10);
  const fmt = (value, digits = 1) => finite(value) ? Number(value).toLocaleString('es-CL', { minimumFractionDigits: digits, maximumFractionDigits: digits }) : '—';
  const dateLabel = value => value ? new Intl.DateTimeFormat('es-CL', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(`${value}T12:00:00`)) : 'Sin fecha';
  const roleCanEdit = role => role === 'administrador' || role === 'editor';
  const roleCanDelete = role => role === 'administrador';
  const quickObservations = ['Línea normal o gruesa','Goteros reventados','Fugas visibles','Mangueras desconectadas','Llaves con goteo','Baja presión','Alta presión','Filtro sucio','Problemas de regulación','Emisores obstruidos','Necesita reparación'];
  const state = { db: null, session: null, profile: null, quarters: [], records: [], legacy: [], active: 'dashboard', editingId: null, photoData: null, chart: null, loaded: false };
  const QUEUE_KEY = 'yoye-aforo-uniformidad-pendientes-v1';

  function readQueue() { try { const value = JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]'); return Array.isArray(value) ? value : []; } catch { return []; } }
  function writeQueue(value) { localStorage.setItem(QUEUE_KEY, JSON.stringify(value)); }
  function showView() {
    document.querySelectorAll('.view').forEach(view => view.classList.toggle('active', view.id === 'aforoUniformidad'));
    document.querySelectorAll('.bottom-nav [data-go]').forEach(button => button.classList.toggle('active', button.dataset.go === 'paneles'));
    const title = document.querySelector('#viewTitle'); if (title) title.textContent = 'Aforo Rinconada';
    history.replaceState(null, '', '#aforoUniformidad');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    render();
  }
  function showPanels() {
    document.querySelectorAll('.view').forEach(view => view.classList.toggle('active', view.id === 'paneles'));
    document.querySelectorAll('.bottom-nav [data-go]').forEach(button => button.classList.toggle('active', button.dataset.go === 'paneles'));
    const title = document.querySelector('#viewTitle'); if (title) title.textContent = 'Paneles operacionales';
    history.replaceState(null, '', '#paneles');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function flash(message, tone = 'info') {
    const element = $('#aforoModuleMessage');
    if (element) { element.textContent = message; element.className = `aforo-module-message ${tone}`; }
    const global = document.querySelector('#appStatus');
    if (global) { global.textContent = message; global.className = `app-status ${tone}`; global.hidden = false; window.clearTimeout(flash.timer); flash.timer = window.setTimeout(() => { global.hidden = true; }, 4500); }
  }
  function statusTag(record) {
    const sync = record.estado_sincronizacion || 'pendiente';
    return `<span class="aforo-sync ${esc(sync)}">${sync === 'sincronizado' ? 'Sincronizado' : sync === 'error' ? 'Error de sincronización' : 'Pendiente de Google'}</span>`;
  }
  function classificationClass(value) { return normal(value).replace('excelente','excellent').replace('bueno','good').replace('medio','medium').replace('bajo','low'); }
  function selectedMeasurements() {
    return $$('[data-emitter]').map((card, index) => ({
      index: index + 1,
      position: card.dataset.position,
      line: card.dataset.line,
      volumeCc: card.querySelector('[data-volume]')?.value ?? '',
      timeSeconds: card.querySelector('[data-time]')?.value ?? '',
    }));
  }
  function currentCalculation() { return calculateAforo(selectedMeasurements()); }
  function pressureValues() {
    const entries = $$('[data-pressure-entry]').map(input => numberOrNull(input.value)).filter(finite);
    const exits = $$('[data-pressure-exit]').map(input => numberOrNull(input.value)).filter(finite);
    const entry = entries.length ? entries.reduce((a, b) => a + b, 0) / entries.length : null;
    const exit = exits.length ? exits.reduce((a, b) => a + b, 0) / exits.length : null;
    const loss = entry !== null && exit !== null ? entry - exit : null;
    const lossPct = entry ? loss / entry * 100 : null;
    const status = exit === null ? 'Sin dato de salida' : lossPct <= 10 ? 'Óptima' : lossPct <= 20 ? 'Aceptable' : 'Revisar';
    return { entries, exits, entry, exit, loss, lossPct, status };
  }
  function renderEmitterGrid(values = null) {
    const map = new Map((values || []).map(item => [`${item.position}|${item.line}`, item]));
    return `<div class="aforo-emitter-table"><div class="aforo-emitter-head"><span>Posición</span><span>Emisor</span><span>Volumen (cc)</span><span>Tiempo (s)</span><span>Caudal (L/h)</span></div>${AFORO_POSITIONS.map(([position, label]) => AFORO_LINES.map(([line, lineLabel], lineIndex) => { const item = map.get(`${position}|${line}`) || {}; const flow = calculateFlow(item.volumeCc, item.timeSeconds); return `<div class="aforo-emitter-row" data-emitter data-position="${esc(position)}" data-line="${esc(line)}"><strong>${lineIndex === 0 ? esc(label) : ''}</strong><span>${esc(lineLabel)}</span><input data-volume type="number" min="0" step="0.1" inputmode="decimal" value="${esc(item.volumeCc ?? '')}" aria-label="Volumen ${esc(label)} ${esc(lineLabel)}"><input data-time type="number" min="0" step="1" inputmode="numeric" value="${esc(item.timeSeconds ?? 36)}" aria-label="Tiempo ${esc(label)} ${esc(lineLabel)}"><output data-flow>${finite(flow) ? fmt(flow, 2) : '—'}</output></div>`; }).join('')).join('')}</div>`;
  }
  function renderPressureInputs(record = null) {
    const entries = record?.presiones_entrada || [];
    const exits = record?.presiones_salida || [];
    return `<div class="aforo-pressure-grid"><div class="aforo-pressure-head"><span>Válvula</span><span>Entrada (bar)</span><span>Salida (bar)</span></div>${[1,2,3,4,5].map(index => `<div class="aforo-pressure-row"><b>Válvula ${index}</b><input data-pressure-entry type="number" min="0" step="0.01" inputmode="decimal" value="${esc(entries[index - 1] ?? '')}" aria-label="Presión de entrada válvula ${index}"><input data-pressure-exit type="number" min="0" step="0.01" inputmode="decimal" value="${esc(exits[index - 1] ?? '')}" aria-label="Presión de salida válvula ${index}"></div>`).join('')}</div><div class="aforo-pressure-summary" id="aforoPressureSummary">Registra presión de entrada y salida para calcular la pérdida de carga.</div>`;
  }
  function renderForm(record = null) {
    const values = record?.mediciones_aforo || [];
    const selectedQuarter = record?.cuartel_id || '';
    const selected = state.quarters.find(q => String(q.id) === String(selectedQuarter));
    const quick = record?.observaciones_rapidas || [];
    const role = state.profile?.rol || 'solo_lectura';
    root.innerHTML = `<div class="aforo-mobile-shell"><header class="aforo-module-header"><div><button class="aforo-back" data-aforo-action="dashboard">‹ Volver al resumen</button><span class="eyebrow">Uniformidad · Registro móvil</span><h1>${record ? 'Editar aforo' : 'Nuevo aforo'}</h1><p>Registra el sector completo desde el celular. El CU se calcula en tiempo real.</p></div><span class="aforo-role">${esc(role.replace('_',' '))}</span></header><div id="aforoModuleMessage" class="aforo-module-message" role="status"></div><form id="aforoForm" class="aforo-form" novalidate>
      <section class="aforo-section"><div class="aforo-section-title"><span>1</span><div><small>Identificación</small><h2>Datos generales</h2></div></div><div class="aforo-form-grid"><label>Cuartel<select id="aforoQuarter" required><option value="">Selecciona un cuartel</option>${state.quarters.map(q => `<option value="${esc(q.id)}" ${String(q.id)===String(selectedQuarter)?'selected':''}>${esc(q.codigo || q.cuartel)} · ${esc(q.cultivo || 'Sin cultivo')}</option>`).join('')}</select></label><label>Sector<input id="aforoSector" maxlength="80" value="${esc(record?.sector || selected?.codigo || '')}" placeholder="Ej. sector norte"></label><label>Equipo de riego<input id="aforoEquipment" maxlength="100" value="${esc(record?.equipo_riego || selected?.equipo || '')}"></label><label>Caseta<input id="aforoHouse" maxlength="100" value="${esc(record?.caseta || selected?.caseta || '')}"></label><label>Temporada<input id="aforoSeason" type="number" min="2000" max="2200" value="${esc(record?.temporada || 2025)}"></label><label>Fecha de evaluación<input id="aforoDate" type="date" required value="${esc(record?.fecha_evaluacion || today())}"></label><label>Evaluador<input id="aforoEvaluator" value="${esc(record?.evaluador_nombre || state.profile?.nombre_completo || state.session?.user?.email || '')}" readonly></label><label>Válvulas medidas<select id="aforoValveCount">${[0,1,2,3,4,5].map(value => `<option value="${value}" ${Number(record?.cantidad_valvulas || 0)===value?'selected':''}>${value}</option>`).join('')}</select></label><label>Tipo de línea<select id="aforoLineType"><option value="Normal" ${record?.tipo_linea==='Normal'?'selected':''}>Normal</option><option value="Gruesa" ${record?.tipo_linea==='Gruesa'?'selected':''}>Gruesa</option><option value="Mixta" ${record?.tipo_linea==='Mixta'?'selected':''}>Mixta</option></select></label></div><div class="aforo-location-row"><button class="secondary-button" type="button" data-aforo-action="gps">⌖ Usar ubicación GPS</button><span id="aforoGpsText">${record?.latitud ? `GPS guardado: ${fmt(record.latitud,5)}, ${fmt(record.longitud,5)}` : 'Ubicación opcional'}</span><input type="hidden" id="aforoLat" value="${esc(record?.latitud ?? '')}"><input type="hidden" id="aforoLng" value="${esc(record?.longitud ?? '')}"></div></section>
      <section class="aforo-section"><div class="aforo-section-title"><span>2</span><div><small>Presión</small><h2>Registro de presiones</h2></div></div><p class="aforo-help">Puedes medir hasta cinco válvulas. El promedio y la pérdida de carga se actualizan al instante.</p>${renderPressureInputs(record)}</section>
      <section class="aforo-section"><div class="aforo-section-title"><span>3</span><div><small>Caudal</small><h2>Aforo de emisores</h2></div></div><p class="aforo-help">Cada fila representa un emisor. Fórmula: volumen (cc) ÷ tiempo (s) × 3,6.</p>${renderEmitterGrid(values)}<div class="aforo-live-result" id="aforoLiveResult"></div></section>
      <section class="aforo-section"><div class="aforo-section-title"><span>4</span><div><small>Terreno</small><h2>Observaciones y respaldo</h2></div></div><div class="aforo-quick-observations">${quickObservations.map(label=>`<label><input type="checkbox" data-quick-observation value="${esc(label)}" ${quick.includes(label)?'checked':''}><span>${esc(label)}</span></label>`).join('')}</div><label>Observaciones generales<textarea id="aforoNotes" rows="4" maxlength="1800" placeholder="Describe fugas, regulación, filtros, reparaciones u otras condiciones visibles.">${esc(record?.observaciones || '')}</textarea></label><label>Fotografía opcional<input id="aforoPhoto" type="file" accept="image/*" capture="environment"><small class="aforo-help">La imagen se comprime antes de guardarse.</small></label><div id="aforoPhotoPreview">${record?.fotografia_url ? `<img src="${esc(record.fotografia_url)}" alt="Fotografía del aforo">` : ''}</div></section>
      <div class="aforo-form-actions"><button class="secondary-button" type="button" data-aforo-action="dashboard">Cancelar</button><button class="primary-button" type="submit" ${roleCanEdit(role)?'':'disabled'}>${record ? 'Guardar cambios' : 'Guardar aforo'}</button></div><p class="aforo-form-footnote">Se guardará automáticamente quién registró y cuándo se modificó.</p></form></div>`;
    bindForm(record);
    calculateForm();
  }
  function bindForm(record) {
    $('#aforoForm').addEventListener('submit', event => saveForm(event, record));
    $$('[data-volume], [data-time]').forEach(input => input.addEventListener('input', calculateForm));
    $$('[data-pressure-entry], [data-pressure-exit]').forEach(input => input.addEventListener('input', calculateForm));
    $('#aforoQuarter').addEventListener('change', event => { const quarter = state.quarters.find(q => String(q.id) === String(event.target.value)); if (quarter) { $('#aforoSector').value ||= quarter.codigo || ''; $('#aforoEquipment').value ||= quarter.equipo || ''; $('#aforoHouse').value ||= quarter.caseta || ''; } document.querySelector('#aforoForm')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    $('#aforoPhoto').addEventListener('change', compressPhoto);
  }
  function calculateForm() {
    $$('[data-emitter]').forEach(card => { const flow = calculateFlow(card.querySelector('[data-volume]')?.value, card.querySelector('[data-time]')?.value); card.querySelector('[data-flow]').textContent = finite(flow) ? fmt(flow, 2) : '—'; });
    const result = currentCalculation();
    const pressure = pressureValues();
    const pressureHost = $('#aforoPressureSummary'); if (pressureHost) pressureHost.innerHTML = `<b>Entrada promedio:</b> ${pressure.entry === null ? '—' : `${fmt(pressure.entry,2)} bar`} · <b>Salida promedio:</b> ${pressure.exit === null ? '—' : `${fmt(pressure.exit,2)} bar`} · <b>Pérdida:</b> ${pressure.loss === null ? '—' : `${fmt(pressure.loss,2)} bar (${fmt(pressure.lossPct,1)}%)`} · <strong>${esc(pressure.status)}</strong>`;
    const host = $('#aforoLiveResult'); if (!host) return;
    const alerts = []; if (result.missing.length) alerts.push(`Faltan ${result.missing.length} mediciones`); if (result.invalid.length) alerts.push('Hay tiempos o volúmenes inválidos'); if (result.cu !== null && result.cu < 80) alerts.push('CU inferior a 80%'); if (pressure.lossPct !== null && pressure.lossPct > 20) alerts.push('Pérdida de presión alta'); if (result.difference !== null && result.average && result.difference / result.average > .25) alerts.push('Diferencia alta entre emisores');
    host.innerHTML = `<div><span>Caudal medio</span><strong>${result.average === null ? '—' : `${fmt(result.average,2)} L/h`}</strong></div><div><span>Caudal 25% bajo</span><strong>${result.q25 === null ? '—' : `${fmt(result.q25,2)} L/h`}</strong></div><div class="cu-preview ${classificationClass(result.classification)}"><span>CU</span><strong>${result.cu === null ? '—' : `${fmt(result.cu,1)}%`}</strong><small>${result.classification || 'Completa los 16 emisores'}</small></div>${alerts.length ? `<p class="aforo-alert">⚠ ${alerts.join(' · ')}</p>` : '<p class="aforo-ok">✓ Sin alertas de cálculo</p>'}`;
  }
  async function compressPhoto(event) {
    const file = event.target.files?.[0]; if (!file) return;
    try {
      const data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const image = new Image();
          image.onload = () => {
            const scale = Math.min(1, 1280 / image.width);
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(image.width * scale);
            canvas.height = Math.round(image.height * scale);
            canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/jpeg', .62));
          };
          image.onerror = reject;
          image.src = reader.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      state.photoData = data;
      $('#aforoPhotoPreview').innerHTML = `<img src="${esc(data)}" alt="Vista previa de la fotografía">`;
    } catch { flash('No se pudo preparar la fotografía.', 'error'); }
  }
  function collectDraft(record = null) {
    const quarter = state.quarters.find(item => String(item.id) === String($('#aforoQuarter').value));
    const result = currentCalculation(); const pressure = pressureValues();
    return { ...(record?.id ? { id: record.id } : {}), organizacion_id: state.profile?.organizacion_id || quarter?.organizacion_id, cuartel_id: quarter?.id, sector: $('#aforoSector').value.trim() || null, equipo_riego: $('#aforoEquipment').value.trim() || quarter?.equipo || null, caseta: $('#aforoHouse').value.trim() || quarter?.caseta || null, temporada: Number($('#aforoSeason').value), fecha_evaluacion: $('#aforoDate').value, evaluador_id: state.session.user.id, evaluador_nombre: $('#aforoEvaluator').value.trim(), cantidad_valvulas: Number($('#aforoValveCount').value), tipo_linea: $('#aforoLineType').value, presion_entrada_prom: pressure.entry, presion_salida_prom: pressure.exit, perdida_carga: pressure.loss, estado_presion: pressure.status, presiones_entrada: pressure.entries, presiones_salida: pressure.exits, caudal_promedio: result.average, caudal_25: result.q25, coeficiente_uniformidad: result.cu, clasificacion: result.classification, observaciones_rapidas: $$('[data-quick-observation]:checked').map(input => input.value), observaciones: $('#aforoNotes').value.trim() || null, latitud: numberOrNull($('#aforoLat').value), longitud: numberOrNull($('#aforoLng').value), fotografia_url: state.photoData || record?.fotografia_url || null, estado_sincronizacion: 'pendiente', sync_error: null, created_by: state.session.user.id, updated_by: state.session.user.id, updated_at: new Date().toISOString(), mediciones: result.measurements.map(item => ({ organizacion_id: state.profile?.organizacion_id || quarter?.organizacion_id, posicion: item.position, linea: item.line, indice: item.index, volumen_cc: Number(item.volumeCc), tiempo_segundos: Number(item.timeSeconds), caudal_l_h: item.flow })) };
  }
  function validateDraft(draft) {
    if (!draft.cuartel_id) return 'Selecciona un cuartel.';
    if (!draft.fecha_evaluacion) return 'Ingresa la fecha de evaluación.';
    if (!draft.organizacion_id) return 'No se pudo identificar la organización del usuario.';
    const result = calculateAforo(draft.mediciones.map(item => ({ volumeCc: item.volumen_cc, timeSeconds: item.tiempo_segundos })));
    if (result.missing.length || result.invalid.length || draft.mediciones.length !== 16) return 'Completa las 16 mediciones con volumen válido y tiempo mayor que cero.';
    if (result.cu === null) return 'No se puede calcular el CU con los datos ingresados.';
    return null;
  }
  async function saveForm(event, record) {
    event.preventDefault(); const draft = collectDraft(record); const error = validateDraft(draft); if (error) return flash(error, 'error');
    const measurements = draft.mediciones; delete draft.mediciones; const button = $('#aforoForm button[type="submit"]'); button.disabled = true; button.textContent = 'Guardando…';
    if (!navigator.onLine || !state.db) { queueDraft({ draft, measurements }); button.disabled = false; flash('Sin conexión: aforo guardado en el dispositivo y pendiente de sincronización.', 'success'); setTimeout(() => showView(), 700); return; }
    try {
      let saved;
      if (record?.id) saved = await state.db.from('aforos').update(draft).eq('id', record.id).select('id').single();
      else saved = await state.db.from('aforos').insert(draft).select('id').single();
      if (saved.error) throw saved.error;
      const aforoId = saved.data.id;
      if (record?.id) { const removed = await state.db.from('mediciones_aforo').delete().eq('aforo_id', aforoId); if (removed.error) throw removed.error; }
      const child = await state.db.from('mediciones_aforo').insert(measurements.map(item => ({ ...item, aforo_id: aforoId })));
      if (child.error) throw child.error;
      state.photoData = null; flash('Aforo guardado correctamente. Quedó pendiente de Google Sheets.', 'success'); await loadData(); setTimeout(() => showView(), 750);
    } catch (caught) { console.error(caught); queueDraft({ draft, measurements }); flash('No se pudo sincronizar ahora. El aforo quedó guardado en este dispositivo.', 'error'); }
    button.disabled = !roleCanEdit(state.profile?.rol); button.textContent = record ? 'Guardar cambios' : 'Guardar aforo';
  }
  function queueDraft(item) { const queue = readQueue(); queue.push({ local_id: `local-${Date.now()}`, created_at: new Date().toISOString(), ...item }); writeQueue(queue); }
  async function syncQueue() {
    const queue = readQueue(); if (!queue.length || !navigator.onLine || !state.db) return;
    const remaining = [];
    for (const item of queue) { try { const inserted = await state.db.from('aforos').insert(item.draft).select('id').single(); if (inserted.error) throw inserted.error; const child = await state.db.from('mediciones_aforo').insert(item.measurements.map(measurement => ({ ...measurement, aforo_id: inserted.data.id }))); if (child.error) throw child.error; } catch { remaining.push(item); } }
    writeQueue(remaining); if (queue.length !== remaining.length) { flash(`${queue.length - remaining.length} aforo(s) sincronizado(s) con la base central.`, 'success'); await loadData(); }
  }
  function renderDashboard() {
    const all = [...state.records]; const sorted = [...all].sort((a,b) => String(b.fecha_evaluacion).localeCompare(String(a.fecha_evaluacion))); const cuValues = all.map(item => Number(item.coeficiente_uniformidad)).filter(Number.isFinite); const average = cuValues.length ? cuValues.reduce((a,b)=>a+b,0)/cuValues.length : null; const counts = ['Excelente','Bueno','Medio','Bajo'].map(label => [label, all.filter(item => item.clasificacion === label).length]); const critical = sorted.filter(item => Number(item.coeficiente_uniformidad) < 80).slice(0, 8); const pending = readQueue(); const latest = sorted[0]; const canEdit = roleCanEdit(state.profile?.rol);
    root.innerHTML = `<div class="aforo-mobile-shell"><header class="aforo-module-header"><div><button class="aforo-back" data-aforo-action="panels">‹ Paneles operacionales</button><span class="eyebrow">UNIFORMIDAD · RIEGO</span><h1>Aforo Rinconada</h1><p>CU, presión y sectores críticos desde terreno.</p></div><span class="aforo-water-icon" aria-hidden="true">💧</span></header><div id="aforoModuleMessage" class="aforo-module-message" role="status"></div><div class="aforo-actions"><button class="primary-button" data-aforo-action="new" ${canEdit?'':'disabled'}>＋ Nuevo aforo</button><button class="secondary-button" data-aforo-action="sync">↻ Sincronizar ahora</button></div><section class="aforo-status-strip"><span>Base central: ${state.loaded ? 'actualizada' : 'cargando'}</span><span>${pending.length ? `${pending.length} pendiente(s) offline` : 'Sin cola offline'}</span><span>Google: lectura histórica · escritura ${state.records.some(item => item.estado_sincronizacion==='sincronizado') ? 'activa' : 'pendiente'}</span></section><div class="aforo-kpis"><article><span>Aforos realizados</span><strong>${all.length}</strong><small>En la base central</small></article><article><span>Última medición</span><strong>${latest ? dateLabel(latest.fecha_evaluacion) : '—'}</strong><small>${latest?.cuarteles?.codigo || 'Sin registros'}</small></article><article><span>CU promedio</span><strong>${average === null ? '—' : `${fmt(average,1)}%`}</strong><small>Registros con CU</small></article><article class="${classificationClass(average >= 90 ? 'Excelente' : average >= 80 ? 'Bueno' : average >= 70 ? 'Medio' : 'Bajo')}"><span>Críticos</span><strong>${critical.length}</strong><small>CU inferior a 80%</small></article></div><div class="aforo-classifications">${counts.map(([label,count])=>`<div class="aforo-class ${classificationClass(label)}"><b>${count}</b><span>${label}</span></div>`).join('')}</div><div class="aforo-dashboard-grid"><section class="aforo-card"><div class="aforo-card-head"><div><span class="eyebrow">Evolución</span><h2>CU por fecha</h2></div></div><div class="aforo-chart-wrap"><canvas id="aforoTrendChart"></canvas></div></section><section class="aforo-card"><div class="aforo-card-head"><div><span class="eyebrow">Prioridad</span><h2>Sectores críticos</h2></div></div><div class="aforo-critical-list">${critical.length ? critical.map(record => `<button data-aforo-detail="${esc(record.id)}"><span><b>${esc(record.cuarteles?.codigo || 'Cuartel')}</b><small>${dateLabel(record.fecha_evaluacion)} · ${esc(record.cuarteles?.equipo || record.equipo_riego || 'Equipo sin dato')}</small></span><strong class="${classificationClass(record.clasificacion)}">${fmt(record.coeficiente_uniformidad,1)}%</strong></button>`).join('') : '<div class="aforo-empty">No hay sectores críticos registrados.</div>'}</div></section></div><section class="aforo-card"><div class="aforo-card-head"><div><span class="eyebrow">Historial</span><h2>Registros de aforo</h2></div></div><div class="aforo-filters"><select id="aforoFilterQuarter"><option value="">Todos los cuarteles</option>${[...new Set(all.map(item => item.cuarteles?.codigo || item.sector).filter(Boolean))].sort().map(value=>`<option>${esc(value)}</option>`).join('')}</select><select id="aforoFilterClass"><option value="">Todas las clasificaciones</option>${['Excelente','Bueno','Medio','Bajo'].map(value=>`<option>${value}</option>`).join('')}</select><select id="aforoFilterSeason"><option value="">Todas las temporadas</option>${[...new Set(all.map(item=>item.temporada).filter(Boolean))].sort((a,b)=>b-a).map(value=>`<option>${value}</option>`).join('')}</select></div><div id="aforoHistory" class="aforo-history"></div></section><p class="aforo-source-note">Históricos consultados desde Google Sheets: ${state.legacy.length || 'pendientes de lectura'}. Los nuevos registros usan Supabase como fuente central y conservan estado de sincronización.</p></div>`;
    renderHistory(); renderTrend(all);
  }
  function renderHistory() {
    const quarterFilter = $('#aforoFilterQuarter')?.value || ''; const classFilter = $('#aforoFilterClass')?.value || ''; const seasonFilter = $('#aforoFilterSeason')?.value || ''; const queue = readQueue(); const filtered = state.records.filter(record => (!quarterFilter || (record.cuarteles?.codigo || record.sector) === quarterFilter) && (!classFilter || record.clasificacion === classFilter) && (!seasonFilter || String(record.temporada) === seasonFilter)); const host = $('#aforoHistory'); if (!host) return; host.innerHTML = filtered.length ? filtered.sort((a,b)=>String(b.fecha_evaluacion).localeCompare(String(a.fecha_evaluacion))).map(record => `<article class="aforo-history-row"><button data-aforo-detail="${esc(record.id)}"><span><b>${esc(record.cuarteles?.codigo || record.sector || 'Cuartel')}</b><small>${dateLabel(record.fecha_evaluacion)} · ${esc(record.equipo_riego || 'Equipo sin dato')} · ${esc(record.evaluador_nombre || 'Sin evaluador')}</small></span><strong class="${classificationClass(record.clasificacion)}">${fmt(record.coeficiente_uniformidad,1)}%</strong></button>${statusTag(record)}</article>`).join('') + (queue.length ? queue.map(item => `<article class="aforo-history-row pending"><span><b>Registro offline</b><small>${dateLabel(item.draft.fecha_evaluacion)} · pendiente de conexión</small></span><span class="aforo-sync pendiente">Pendiente</span></article>`).join('') : '') : '<div class="aforo-empty">Aún no hay aforos guardados en la base central.</div>';
    ['#aforoFilterQuarter','#aforoFilterClass','#aforoFilterSeason'].forEach(selector => $(selector)?.addEventListener('change', renderHistory));
  }
  function renderTrend(records) {
    const canvas = $('#aforoTrendChart'); if (!canvas || !window.Chart) return; state.chart?.destroy(); const data = [...records].sort((a,b)=>String(a.fecha_evaluacion).localeCompare(String(b.fecha_evaluacion))); state.chart = new window.Chart(canvas, { type: 'line', data: { labels: data.map(item => dateLabel(item.fecha_evaluacion)), datasets: [{ label: 'CU (%)', data: data.map(item => item.coeficiente_uniformidad), borderColor: '#367aa0', backgroundColor: '#367aa022', fill: true, tension: .28, pointRadius: 3 }] }, options: { responsive: true, maintainAspectRatio: false, scales: { y: { min: 0, max: 100 } }, plugins: { legend: { display: false } } } }); }
  function render() {
    if (state.active === 'form') return renderForm(state.editingId ? state.records.find(item => item.id === state.editingId) : null);
    if (state.active === 'detail') return renderDetail(state.records.find(item => item.id === state.editingId));
    return renderDashboard();
  }
  function renderDetail(record) { if (!record) { state.active = 'dashboard'; return renderDashboard(); } const measurements = [...(record.mediciones_aforo || [])].sort((a,b)=>a.indice-b.indice); const lowest = measurements.reduce((a,b)=>Number(b.caudal_l_h)<Number(a.caudal_l_h)?b:a, measurements[0]); const highest = measurements.reduce((a,b)=>Number(b.caudal_l_h)>Number(a.caudal_l_h)?b:a, measurements[0]); root.innerHTML = `<div class="aforo-mobile-shell"><header class="aforo-module-header"><div><button class="aforo-back" data-aforo-action="dashboard">‹ Historial</button><span class="eyebrow">Detalle completo</span><h1>${esc(record.cuarteles?.codigo || record.sector || 'Aforo')}</h1><p>${dateLabel(record.fecha_evaluacion)} · ${esc(record.evaluador_nombre || 'Sin evaluador')}</p></div><strong class="aforo-detail-cu ${classificationClass(record.clasificacion)}">${fmt(record.coeficiente_uniformidad,1)}%</strong></header><div class="aforo-detail-actions"><button class="secondary-button" data-aforo-action="duplicate">Duplicar aforo</button>${roleCanEdit(state.profile?.rol)?`<button class="secondary-button" data-aforo-action="edit">Editar</button>`:''}${roleCanDelete(state.profile?.rol)?`<button class="danger-button" data-aforo-action="delete">Eliminar</button>`:''}</div><section class="aforo-kpis aforo-detail-kpis"><article><span>Caudal medio</span><strong>${fmt(record.caudal_promedio,2)}</strong><small>L/h</small></article><article><span>25% más bajo</span><strong>${fmt(record.caudal_25,2)}</strong><small>L/h</small></article><article><span>Presión entrada</span><strong>${fmt(record.presion_entrada_prom,2)}</strong><small>bar</small></article><article><span>Salida promedio</span><strong>${fmt(record.presion_salida_prom,2)}</strong><small>bar</small></article><article><span>Pérdida de carga</span><strong>${fmt(record.perdida_carga,2)}</strong><small>bar · ${esc(record.estado_presion || 'Sin dato')}</small></article><article><span>Rango emisores</span><strong>${lowest && highest ? `${fmt(lowest.caudal_l_h,2)}–${fmt(highest.caudal_l_h,2)}` : '—'}</strong><small>L/h</small></article></section><section class="aforo-card"><div class="aforo-card-head"><div><span class="eyebrow">16 mediciones</span><h2>Aforo de emisores</h2></div></div><div class="aforo-detail-table">${measurements.map(item=>`<div><span>${esc(item.posicion)} · ${esc(item.linea)}</span><b>${fmt(item.volumen_cc,1)} cc</b><b>${fmt(item.tiempo_segundos,0)} s</b><strong>${fmt(item.caudal_l_h,2)} L/h</strong></div>`).join('')}</div></section><section class="aforo-card"><div class="aforo-card-head"><div><span class="eyebrow">Trazabilidad</span><h2>Observaciones</h2></div></div><p>${esc([...(record.observaciones_rapidas || []), record.observaciones].filter(Boolean).join(' · ') || 'Sin observaciones')}</p><p class="aforo-source-note">Registrado por ${esc(record.evaluador_nombre)} · ${record.created_at ? new Date(record.created_at).toLocaleString('es-CL') : 'sin fecha'} · ${statusTag(record)}</p></section></div>`; }
  async function loadData() { if (!state.db || !state.session) return; state.loaded = false; const [profileResult, quartersResult, recordsResult] = await Promise.all([state.db.from('perfiles').select('*').eq('id', state.session.user.id).maybeSingle(), state.db.from('cuarteles').select('*').eq('activo', true).order('codigo'), state.db.from('aforos').select('*,cuarteles(codigo,cultivo,caseta,equipo),mediciones_aforo(*)').eq('activo', true).order('fecha_evaluacion', { ascending: false }).limit(500)]); if (profileResult.data) state.profile = profileResult.data; if (quartersResult.error || recordsResult.error) { console.error(quartersResult.error || recordsResult.error); flash('No fue posible cargar los aforos. Revisa la conexión o permisos.', 'error'); return; } state.quarters = quartersResult.data || []; state.records = recordsResult.data || []; state.loaded = true; try { const response = await fetch('/api/panels?panel=aforo', { cache: 'no-store' }); const payload = await response.json(); state.legacy = payload.rows || []; } catch { state.legacy = []; } if (state.active === 'dashboard') renderDashboard(); }
  async function syncNow() { await syncQueue(); await loadData(); if (state.records.length) flash('Base central actualizada. Los históricos de Google fueron consultados nuevamente.', 'success'); else flash('Sincronización pendiente: la base central está lista, pero Google Sheets requiere configurar su endpoint seguro de escritura.', 'info'); }
  function duplicateRecord() { const record = state.records.find(item => item.id === state.editingId); if (!record) return; state.editingId = null; state.active = 'form'; renderForm({ ...record, id: null, fecha_evaluacion: today(), mediciones_aforo: record.mediciones_aforo }); }
  async function deleteRecord() { const record = state.records.find(item => item.id === state.editingId); if (!record || !roleCanDelete(state.profile?.rol) || !confirm('¿Eliminar este aforo? Se conservará la trazabilidad y dejará de mostrarse en el historial.')) return; const result = await state.db.from('aforos').update({ activo: false, updated_by: state.session.user.id, updated_at: new Date().toISOString() }).eq('id', record.id); if (result.error) return flash('No se pudo eliminar el registro.', 'error'); flash('Aforo eliminado correctamente.', 'success'); state.active = 'dashboard'; await loadData(); }
  function bindRootEvents() { root.addEventListener('click', event => { const action = event.target.closest('[data-aforo-action]')?.dataset.aforoAction; if (action === 'dashboard') { state.active = 'dashboard'; state.editingId = null; render(); } if (action === 'panels') showPanels(); if (action === 'new') { state.active = 'form'; state.editingId = null; render(); } if (action === 'sync') syncNow(); if (action === 'gps') navigator.geolocation?.getCurrentPosition(position => { $('#aforoLat').value = position.coords.latitude; $('#aforoLng').value = position.coords.longitude; $('#aforoGpsText').textContent = `GPS guardado: ${position.coords.latitude.toFixed(5)}, ${position.coords.longitude.toFixed(5)}`; }, () => flash('No se pudo obtener la ubicación.', 'error'), { enableHighAccuracy: true, timeout: 10000 }); if (action === 'duplicate') duplicateRecord(); if (action === 'edit') { state.active = 'form'; render(); } if (action === 'delete') deleteRecord(); const detail = event.target.closest('[data-aforo-detail]')?.dataset.aforoDetail; if (detail) { state.editingId = detail; state.active = 'detail'; render(); } }); }
  document.addEventListener('click', event => { if (event.target.closest('.operation-card.aforo, .aforo-shortcut')) window.setTimeout(showView, 0); });
  window.addEventListener('online', syncQueue);
  window.addEventListener('yoye-auth-ready', async event => { state.db = event.detail.client; state.session = event.detail.session; if (state.db && state.session) await loadData(); });
  bindRootEvents();
  if (window.yoyeSupabase) { state.db = window.yoyeSupabase; window.yoyeSupabase.auth.getSession().then(({ data }) => { if (data.session) { state.session = data.session; loadData(); } }); }
})();
