/* ╔══════════════════════════════════════════════════╗
   ║  DespertadorApp — Main Application Logic         ║
   ╚══════════════════════════════════════════════════╝ */

(function () {
  'use strict';

  // ─── Constants ─────────────────────────────────
  const STORAGE_KEY = 'despertador_alarms';
  const DAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const MONTH_NAMES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const DAY_ORDER = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
  const DAY_LABELS = { MON: 'L', TUE: 'M', WED: 'X', THU: 'J', FRI: 'V', SAT: 'S', SUN: 'D' };
  const JS_DAY_MAP = { SUN: 0, MON: 1, TUE: 2, WED: 3, THU: 4, FRI: 5, SAT: 6 };
  const JS_DAY_TO_CODE = { 0: 'SUN', 1: 'MON', 2: 'TUE', 3: 'WED', 4: 'THU', 5: 'FRI', 6: 'SAT' };

  // ─── State ──────────────────────────────────────
  let alarms = [];
  let editingAlarmId = null;
  let currentScreen = 'alarm-list';
  let ringingAlarmId = null;
  let autoStopTimeout = null;
  let scheduledTimers = {};
  let clockInterval = null;
  let snoozeTimeout = null;

  // Audio state — completely separate from alarm state
  let audioContext = null;
  let audioPlaying = false;       // true when sound is actively looping
  let audioTimers = [];           // all setTimeout IDs for audio scheduling
  let activeNodes = [];           // all active oscillator+gain pairs

  // Form state
  let formState = {
    hour: 7,
    minute: 0,
    days: [],
    tone: 'gentle',
    label: '',
    youtubeActive: false,
    youtubeUrl: '',
    snooze: 5,
    isCustomSnooze: false,
    repeatCount: 3,
    indefinite: false
  };

  // ─── DOM References ─────────────────────────────
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const screens = {
    'alarm-list': $('#alarm-list'),
    'alarm-form': $('#alarm-form'),
    'alarm-ringing': $('#alarm-ringing'),
    'white-noise': $('#white-noise')
  };

  let wnState = {
    hours: 0,
    minutes: 30,
    playing: false,
    timeoutId: null,
    sourceNode: null,
    volume: 0.5,
    masterGainNode: null,
    endTime: null,
    countdownInterval: null
  };

  // ═══════════════════════════════════════════════
  // STORAGE
  // ═══════════════════════════════════════════════

  function loadAlarms() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      alarms = data ? JSON.parse(data) : [];
    } catch (e) {
      alarms = [];
    }
  }

  function saveAlarms() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(alarms));
  }

  function generateId() {
    return 'alarm_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }

  // ═══════════════════════════════════════════════
  // NAVIGATION (SPA Router)
  // ═══════════════════════════════════════════════

  function showScreen(name) {
    Object.values(screens).forEach(s => s.classList.remove('active'));
    screens[name].classList.add('active');
    currentScreen = name;

    if (name === 'alarm-list') {
      renderAlarmList();
      document.querySelector('.fab').style.display = '';
    } else {
      document.querySelector('.fab').style.display = 'none';
    }
  }

  // ═══════════════════════════════════════════════
  // ALARM LIST
  // ═══════════════════════════════════════════════

  function sortAlarms() {
    alarms.sort((a, b) => {
      if (a.hour !== b.hour) return a.hour - b.hour;
      return a.minute - b.minute;
    });
  }

  function formatRepeatInfo(alarm) {
    if (alarm.indefinite) return '∞';
    if (alarm.repeat_count && alarm.repeat_count > 1) return `×${alarm.repeat_count}`;
    return '';
  }

  function formatDays(days, alarm) {
    if (alarm && alarm.is_tomorrow) return 'Mañana';
    if (days.length === 7) return 'Todos los días';
    const weekdays = ['MON', 'TUE', 'WED', 'THU', 'FRI'];
    if (days.length === 5 && weekdays.every(d => days.includes(d))) return 'L–V';
    return days.map(d => DAY_LABELS[d]).join(' ');
  }

  function renderAlarmList() {
    const container = $('#alarms-container');
    const emptyState = $('#empty-state');

    sortAlarms();

    if (alarms.length === 0) {
      container.innerHTML = '';
      emptyState.classList.add('visible');
      return;
    }

    emptyState.classList.remove('visible');

    container.innerHTML = alarms.map(alarm => {
      const extras = [];
      const repeatInfo = formatRepeatInfo(alarm);
      if (repeatInfo) extras.push(repeatInfo);
      if (alarm.label) extras.push(escapeHtml(alarm.label));

      return `
      <div class="alarm-item ${alarm.is_active ? '' : 'inactive'}" data-id="${alarm.id}">
        <div class="alarm-info" data-action="edit">
          <div class="alarm-time">${pad(alarm.hour)}:${pad(alarm.minute)}</div>
          <div class="alarm-meta">
            <span class="alarm-days">${formatDays(alarm.days, alarm)}</span>
            ${extras.length ? `<span class="alarm-label-text">${extras.join(' · ')}</span>` : ''}
          </div>
        </div>
        <div class="alarm-actions">
          <button class="list-delete-btn" data-action="delete" title="Eliminar alarma">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="3 6 5 6 21 6"/>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
            </svg>
          </button>
          <label class="toggle-container">
            <input type="checkbox" ${alarm.is_active ? 'checked' : ''} data-action="toggle" />
            <span class="toggle-slider"></span>
          </label>
        </div>
      </div>
    `;
    }).join('');

    // Bind events
    container.querySelectorAll('.alarm-info[data-action="edit"]').forEach(el => {
      el.addEventListener('click', () => {
        const id = el.closest('.alarm-item').dataset.id;
        openEditForm(id);
      });
    });

    container.querySelectorAll('input[data-action="toggle"]').forEach(el => {
      el.addEventListener('change', () => {
        const id = el.closest('.alarm-item').dataset.id;
        toggleAlarm(id);
      });
    });

    // Quick delete from list
    container.querySelectorAll('.list-delete-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation(); // prevent opening edit form just in case
        const id = btn.closest('.alarm-item').dataset.id;
        showConfirmModal('¿Eliminar esta alarma?', () => {
          deleteAlarm(id);
        });
      });
    });

    // Swipe to delete
    setupSwipeDelete();
  }

  function setupSwipeDelete() {
    const items = $$('.alarm-item');
    items.forEach(item => {
      let startX = 0;
      let currentX = 0;
      let isDragging = false;

      item.addEventListener('touchstart', (e) => {
        startX = e.touches[0].clientX;
        isDragging = true;
        item.classList.add('swiping');
      }, { passive: true });

      item.addEventListener('touchmove', (e) => {
        if (!isDragging) return;
        currentX = e.touches[0].clientX;
        const diff = startX - currentX;
        if (diff > 0) {
          const translate = Math.min(diff, 80);
          item.querySelector('.alarm-info').style.transform = `translateX(-${translate}px)`;
          item.querySelector('.alarm-actions').style.transform = `translateX(-${translate}px)`;
        }
      }, { passive: true });

      item.addEventListener('touchend', () => {
        isDragging = false;
        item.classList.remove('swiping');
        const diff = startX - currentX;
        if (diff > 60) {
          const id = item.dataset.id;
          showConfirmModal('¿Eliminar esta alarma?', () => deleteAlarm(id));
        }
        item.querySelector('.alarm-info').style.transform = '';
        item.querySelector('.alarm-actions').style.transform = '';
        currentX = 0;
      });
    });
  }

  function toggleAlarm(id) {
    const alarm = alarms.find(a => a.id === id);
    if (!alarm) return;
    alarm.is_active = !alarm.is_active;
    alarm.updated_at = new Date().toISOString();
    saveAlarms();
    scheduleAllAlarms();
    renderAlarmList();
    showToast(alarm.is_active ? 'Alarma activada' : 'Alarma desactivada');
  }

  function deleteAlarm(id) {
    alarms = alarms.filter(a => a.id !== id);
    saveAlarms();
    cancelScheduledAlarm(id);
    renderAlarmList();
    showToast('Alarma eliminada');
  }

  // ═══════════════════════════════════════════════
  // ALARM FORM
  // ═══════════════════════════════════════════════

  function resetFormState() {
    formState = {
      hour: 7,
      minute: 0,
      days: [],
      tone: 'gentle',
      label: '',
      youtubeActive: false,
      youtubeUrl: '',
      snooze: 5,
      isCustomSnooze: false,
      repeatCount: 3,
      indefinite: false,
      isTomorrow: false
    };
  }

  function openCreateForm() {
    editingAlarmId = null;
    resetFormState();
    $('#alarm-label').placeholder = 'Nueva Alarma';
    $('#btn-delete').style.display = 'none';
    populateForm();
    showScreen('alarm-form');
  }

  function openEditForm(id) {
    const alarm = alarms.find(a => a.id === id);
    if (!alarm) return;
    editingAlarmId = id;
    formState = {
      hour: alarm.hour,
      minute: alarm.minute,
      days: [...alarm.days],
      tone: alarm.tone || 'gentle',
      label: alarm.label || '',
      youtubeActive: alarm.youtube_active || false,
      youtubeUrl: alarm.youtube_url || '',
      snooze: alarm.snooze_min || 5,
      isCustomSnooze: alarm.is_custom_snooze || false,
      repeatCount: alarm.repeat_count || 3,
      indefinite: alarm.indefinite || false,
      isTomorrow: alarm.is_tomorrow || false
    };
    $('#alarm-label').placeholder = 'Editar Alarma';
    $('#btn-delete').style.display = 'block';
    populateForm();
    showScreen('alarm-form');
  }

  function populateForm() {
    // Time
    $('#hour-display').value = pad(formState.hour);
    $('#minute-display').value = pad(formState.minute);

    // Days
    $$('.day-chip').forEach(chip => {
      chip.classList.toggle('selected', formState.days.includes(chip.dataset.day));
    });

    // Tone
    $$('.tone-option').forEach(opt => {
      opt.classList.toggle('selected', opt.dataset.tone === formState.tone);
    });

    // Label
    $('#alarm-label').value = formState.label;

    // YouTube
    $('#youtube-toggle').checked = formState.youtubeActive;
    $('#youtube-url').value = formState.youtubeUrl;
    $('#youtube-url').disabled = !formState.youtubeActive;
    $('#youtube-error').textContent = '';

    // Snooze
    $('#custom-snooze-toggle').checked = formState.isCustomSnooze;
    if (formState.isCustomSnooze) {
      $('#snooze-buttons-container').style.opacity = '0.3';
      $('#snooze-buttons-container').style.pointerEvents = 'none';
      $('#snooze-slider-wrapper').style.opacity = '1';
      $('#snooze-slider-wrapper').style.pointerEvents = 'auto';
    } else {
      $('#snooze-buttons-container').style.opacity = '1';
      $('#snooze-buttons-container').style.pointerEvents = 'auto';
      $('#snooze-slider-wrapper').style.opacity = '0.3';
      $('#snooze-slider-wrapper').style.pointerEvents = 'none';
    }
    $$('.snooze-option').forEach(opt => {
      opt.classList.toggle('selected', parseInt(opt.dataset.snooze) === formState.snooze);
    });
    $('#snooze-slider').value = formState.snooze;
    $('#snooze-display').textContent = `${formState.snooze} min`;

    // Repeat count
    $$('.repeat-option').forEach(opt => {
      opt.classList.toggle('selected', parseInt(opt.dataset.repeats) === formState.repeatCount);
    });
    updateRepeatUI();

    // Indefinite
    $('#indefinite-toggle').checked = formState.indefinite;

    validateForm();
  }

  function updateRepeatUI() {
    const repeatOptions = $('#repeat-options');
    if (formState.indefinite) {
      repeatOptions.classList.add('disabled');
    } else {
      repeatOptions.classList.remove('disabled');
    }
  }

  function updateQuickSelectButtons() {
    $('#btn-tomorrow').classList.remove('highlight');
    $('#btn-weekdays').classList.remove('highlight');
    $('#btn-alldays').classList.remove('highlight');

    const d = formState.days;
    const weekdays = ['MON', 'TUE', 'WED', 'THU', 'FRI'];
    
    if (formState.isTomorrow) {
      $('#btn-tomorrow').classList.add('highlight');
    } else if (d.length === 5 && weekdays.every(day => d.includes(day))) {
      $('#btn-weekdays').classList.add('highlight');
    } else if (d.length === 7) {
      $('#btn-alldays').classList.add('highlight');
    }
  }

  function validateForm() {
    $('#btn-save').disabled = false;
    updateQuickSelectButtons();
  }

  function saveAlarm() {
    // Validate YouTube URL if active
    if (formState.youtubeActive && formState.youtubeUrl) {
      if (!validateYouTubeURL(formState.youtubeUrl)) {
        $('#youtube-error').textContent = 'URL de YouTube no válida';
        return;
      }
    }

    if (formState.days.length === 0) {
      formState.days = [...DAY_ORDER];
    }

    const now = new Date().toISOString();

    if (editingAlarmId) {
      // Update existing
      const alarm = alarms.find(a => a.id === editingAlarmId);
      if (alarm) {
        alarm.hour = formState.hour;
        alarm.minute = formState.minute;
        alarm.days = formState.days;
        alarm.tone = formState.tone;
        alarm.label = formState.label;
        alarm.youtube_active = formState.youtubeActive;
        alarm.youtube_url = formState.youtubeUrl;
        alarm.snooze_min = formState.snooze;
        alarm.is_custom_snooze = formState.isCustomSnooze;
        alarm.repeat_count = formState.repeatCount;
        alarm.indefinite = formState.indefinite;
        alarm.is_tomorrow = formState.isTomorrow;
        alarm.updated_at = now;
      }
    } else {
      // Create new
      alarms.push({
        id: generateId(),
        hour: formState.hour,
        minute: formState.minute,
        days: formState.days,
        tone: formState.tone,
        tone_name: formState.tone,
        label: formState.label,
        youtube_url: formState.youtubeUrl,
        youtube_active: formState.youtubeActive,
        is_active: true,
        snooze_min: formState.snooze,
        is_custom_snooze: formState.isCustomSnooze,
        repeat_count: formState.repeatCount,
        indefinite: formState.indefinite,
        is_tomorrow: formState.isTomorrow,
        created_at: now,
        updated_at: now
      });
    }

    saveAlarms();
    scheduleAllAlarms();
    showScreen('alarm-list');
    showToast(editingAlarmId ? 'Alarma actualizada' : 'Alarma creada');
  }

  // ═══════════════════════════════════════════════
  // VALIDATION
  // ═══════════════════════════════════════════════

  function validateYouTubeURL(url) {
    if (!url) return true;
    const patterns = [
      /^https?:\/\/(www\.)?youtube\.com\/watch\?v=[\w-]+/,
      /^https?:\/\/youtu\.be\/[\w-]+/,
      /^https?:\/\/(www\.)?youtube\.com\/embed\/[\w-]+/
    ];
    return patterns.some(p => p.test(url));
  }

  function extractYouTubeId(url) {
    let match = url.match(/[?&]v=([\w-]+)/);
    if (match) return match[1];
    match = url.match(/youtu\.be\/([\w-]+)/);
    if (match) return match[1];
    match = url.match(/embed\/([\w-]+)/);
    if (match) return match[1];
    return null;
  }

  // ═══════════════════════════════════════════════
  // ALARM SCHEDULING
  // ═══════════════════════════════════════════════

  function scheduleAllAlarms() {
    // Clear all existing timers
    Object.values(scheduledTimers).forEach(t => clearTimeout(t));
    scheduledTimers = {};

    alarms.filter(a => a.is_active).forEach(alarm => {
      scheduleNextOccurrence(alarm);
    });
  }

  function scheduleNextOccurrence(alarm) {
    const now = new Date();
    const msToNext = getMillisecondsUntilNext(alarm, now);

    if (msToNext === null) return;

    // Cap at max setTimeout delay — re-schedule daily
    const maxDelay = 24 * 60 * 60 * 1000; // 24h
    if (msToNext > maxDelay) {
      scheduledTimers[alarm.id] = setTimeout(() => {
        scheduleNextOccurrence(alarm);
      }, maxDelay);
      return;
    }

    scheduledTimers[alarm.id] = setTimeout(() => {
      triggerAlarm(alarm);
    }, msToNext);
  }

  function getMillisecondsUntilNext(alarm, now) {
    const activeDays = alarm.days.map(d => JS_DAY_MAP[d]).sort();

    if (activeDays.length === 0) return null;

    const today = now.getDay();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const alarmMinutes = alarm.hour * 60 + alarm.minute;

    // Check today first
    if (activeDays.includes(today) && alarmMinutes > currentMinutes) {
      const target = new Date(now);
      target.setHours(alarm.hour, alarm.minute, 0, 0);
      return target - now;
    }

    // Find next active day
    for (let i = 1; i <= 7; i++) {
      const checkDay = (today + i) % 7;
      if (activeDays.includes(checkDay)) {
        const target = new Date(now);
        target.setDate(target.getDate() + i);
        target.setHours(alarm.hour, alarm.minute, 0, 0);
        return target - now;
      }
    }

    return null;
  }

  function cancelScheduledAlarm(id) {
    if (scheduledTimers[id]) {
      clearTimeout(scheduledTimers[id]);
      delete scheduledTimers[id];
    }
  }

  // ═══════════════════════════════════════════════
  // ALARM TRIGGER & RINGING
  // ═══════════════════════════════════════════════

  let indefiniteRepeatTimer = null;

  function triggerAlarm(alarm) {
    ringingAlarmId = alarm.id;

    // Show ringing screen
    const now = new Date();
    $('#ringing-time').textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
    $('#ringing-date').textContent = `${DAY_NAMES[now.getDay()]}, ${now.getDate()} ${MONTH_NAMES[now.getMonth()]}`;
    $('#ringing-label').textContent = alarm.label || '';
    $('#snooze-text').textContent = `Posponer ${alarm.snooze_min} min`;

    // YouTube
    const ytContainer = $('#youtube-player-container');
    if (alarm.youtube_active && alarm.youtube_url) {
      const videoId = extractYouTubeId(alarm.youtube_url);
      if (videoId) {
        ytContainer.style.display = 'block';
        ytContainer.innerHTML = `<iframe src="https://www.youtube.com/embed/${videoId}?autoplay=1&mute=0" 
          allow="autoplay; encrypted-media" allowfullscreen></iframe>`;
      } else {
        ytContainer.style.display = 'none';
      }
    } else {
      ytContainer.style.display = 'none';
      ytContainer.innerHTML = '';
    }

    showScreen('alarm-ringing');

    // Play alarm tone
    startTone(alarm.tone || 'gentle');

    // Update clock
    clockInterval = setInterval(() => {
      const n = new Date();
      $('#ringing-time').textContent = `${pad(n.getHours())}:${pad(n.getMinutes())}`;
    }, 1000);

    // Repeat logic: count-based or indefinite
    const intervalMs = (alarm.snooze_min || 5) * 60 * 1000;

    if (alarm.indefinite) {
      // Indefinite: keep re-triggering
      clearTimeout(autoStopTimeout);
      const scheduleRepeat = () => {
        indefiniteRepeatTimer = setTimeout(() => {
          if (ringingAlarmId !== alarm.id) return;
          startTone(alarm.tone || 'gentle');
          scheduleRepeat();
        }, intervalMs);
      };
      scheduleRepeat();
    } else {
      // Finite repeats: repeat N times total, then auto-stop
      const totalRepeats = alarm.repeat_count || 1;
      let currentRepeat = 1;

      if (totalRepeats > 1) {
        const scheduleRepeat = () => {
          indefiniteRepeatTimer = setTimeout(() => {
            if (ringingAlarmId !== alarm.id) return;
            currentRepeat++;
            startTone(alarm.tone || 'gentle');
            if (currentRepeat < totalRepeats) {
              scheduleRepeat();
            } else {
              // Final repeat done — auto-stop after this one plays
              autoStopTimeout = setTimeout(() => stopAlarm(), intervalMs);
            }
          }, intervalMs);
        };
        scheduleRepeat();
      } else {
        // Single occurrence — auto-stop after 10 min
        autoStopTimeout = setTimeout(() => stopAlarm(), 10 * 60 * 1000);
      }
    }

    // Request notification permission and show notification
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification('⏰ DespertadorApp', {
          body: alarm.label || `Alarma ${pad(alarm.hour)}:${pad(alarm.minute)}`,
          tag: 'alarm-' + alarm.id
        });
      } catch (e) { /* notification may fail silently */ }
    }

    // Re-schedule for next occurrence (for recurring alarms)
    // If it was a "tomorrow" alarm, deactivate after triggering
    if (alarm.is_tomorrow) {
      alarm.is_active = false;
      alarm.is_tomorrow = false;
      saveAlarms();
    } else {
      scheduleNextOccurrence(alarm);
    }
  }

  function stopAlarm() {
    stopAllAudio();
    ringingAlarmId = null;
    clearTimeout(autoStopTimeout);
    clearTimeout(indefiniteRepeatTimer);
    clearInterval(clockInterval);

    // Remove YouTube player
    const ytContainer = $('#youtube-player-container');
    ytContainer.innerHTML = '';
    ytContainer.style.display = 'none';

    showScreen('alarm-list');
  }

  function snoozeAlarm() {
    const alarm = alarms.find(a => a.id === ringingAlarmId);
    const snoozeMin = alarm ? alarm.snooze_min : 5;

    stopAllAudio();
    clearTimeout(autoStopTimeout);
    clearTimeout(indefiniteRepeatTimer);
    clearInterval(clockInterval);

    const ytContainer = $('#youtube-player-container');
    ytContainer.innerHTML = '';
    ytContainer.style.display = 'none';

    showScreen('alarm-list');
    showToast(`Pospuesta ${snoozeMin} minutos`);

    // Schedule snooze
    if (alarm) {
      clearTimeout(snoozeTimeout);
      snoozeTimeout = setTimeout(() => {
        triggerAlarm(alarm);
      }, snoozeMin * 60 * 1000);
    }

    ringingAlarmId = null;
  }

  // ═══════════════════════════════════════════════
  // AUDIO — Completely rewritten for reliability
  // ═══════════════════════════════════════════════

  function getAudioContext() {
    if (!audioContext) {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioContext.state === 'suspended') {
      audioContext.resume();
    }
    return audioContext;
  }

  /**
   * Start playing a tone. Sets audioPlaying = true and begins looping.
   */
  function startTone(toneType) {
    stopAllAudio(); // stop any previous sound
    audioPlaying = true;

    const ctx = getAudioContext();

    switch (toneType) {
      case 'gentle': loopGentleTone(ctx); break;
      case 'digital': loopDigitalTone(ctx); break;
      case 'melody': loopMelodyTone(ctx); break;
      default: loopGentleTone(ctx);
    }
  }

  /**
   * Stop ALL sounds immediately
   */
  function stopAllAudio() {
    audioPlaying = false;

    // Clear all scheduled audio timeouts
    audioTimers.forEach(t => clearTimeout(t));
    audioTimers = [];

    // Disconnect and stop all oscillators
    activeNodes.forEach(({ osc, gain }) => {
      try { osc.stop(); } catch (e) { /* already stopped */ }
      try { osc.disconnect(); } catch (e) { }
      try { gain.disconnect(); } catch (e) { }
    });
    activeNodes = [];
  }

  /**
   * Helper: schedule a timeout and track it
   */
  function scheduleAudio(fn, ms) {
    const id = setTimeout(() => {
      if (!audioPlaying) return; // guard: don't play if stopped
      fn();
    }, ms);
    audioTimers.push(id);
    return id;
  }

  /**
   * Helper: create an oscillator+gain, play it, and track it
   */
  function playNote(ctx, type, freq, gainValue, attackMs, decayMs, durationMs) {
    if (!audioPlaying) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);

    const attackSec = attackMs / 1000;
    const decaySec = decayMs / 1000;
    const totalSec = durationMs / 1000;

    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(gainValue, ctx.currentTime + attackSec);
    gain.gain.linearRampToValueAtTime(0, ctx.currentTime + attackSec + decaySec);

    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + totalSec + 0.05);

    const entry = { osc, gain };
    activeNodes.push(entry);

    // Cleanup after done
    osc.onended = () => {
      const idx = activeNodes.indexOf(entry);
      if (idx >= 0) activeNodes.splice(idx, 1);
      try { osc.disconnect(); } catch (e) { }
      try { gain.disconnect(); } catch (e) { }
    };
  }

  // ── Gentle Tone ──
  function loopGentleTone(ctx) {
    if (!audioPlaying) return;

    // Two soft sine tones
    playNote(ctx, 'sine', 523.25, 0.3, 200, 900, 1200);   // C5 — ding
    scheduleAudio(() => {
      playNote(ctx, 'sine', 659.25, 0.25, 200, 700, 1000); // E5 — ding (higher)
    }, 600);

    // Repeat the pattern
    scheduleAudio(() => loopGentleTone(ctx), 2200);
  }

  // ── Digital Tone ──
  function loopDigitalTone(ctx) {
    if (!audioPlaying) return;

    // Three rapid beeps
    playNote(ctx, 'square', 880, 0.1, 10, 120, 150);
    scheduleAudio(() => playNote(ctx, 'square', 880, 0.1, 10, 120, 150), 250);
    scheduleAudio(() => playNote(ctx, 'square', 880, 0.1, 10, 120, 150), 500);

    // Repeat
    scheduleAudio(() => loopDigitalTone(ctx), 1500);
  }

  // ── Melody Tone ──
  function loopMelodyTone(ctx) {
    if (!audioPlaying) return;

    const notes = [523.25, 587.33, 659.25, 783.99, 659.25, 783.99, 880]; // C D E G E G A
    notes.forEach((freq, i) => {
      scheduleAudio(() => {
        playNote(ctx, 'triangle', freq, 0.25, 30, 280, 350);
      }, i * 300);
    });

    // Repeat after full sequence + pause
    scheduleAudio(() => loopMelodyTone(ctx), notes.length * 300 + 800);
  }

  // ── Preview ──
  function togglePreview() {
    if (audioPlaying) {
      stopAllAudio();
      $('#btn-preview').classList.remove('playing');
      $('#btn-preview span').textContent = 'Preview';
    } else {
      startTone(formState.tone);
      $('#btn-preview').classList.add('playing');
      $('#btn-preview span').textContent = 'Parar';

      // Auto-stop preview after 5 seconds
      scheduleAudio(() => {
        stopAllAudio();
        $('#btn-preview').classList.remove('playing');
        $('#btn-preview span').textContent = 'Preview';
      }, 5000);
    }
  }

  // ═══════════════════════════════════════════════
  // VISIBILITY API — Snooze on tab hide / screen lock
  // ═══════════════════════════════════════════════

  function handleVisibilityChange() {
    if (document.hidden && ringingAlarmId) {
      // User locked phone or switched tab while alarm is ringing → snooze
      snoozeAlarm();
    }
  }

  // ═══════════════════════════════════════════════
  // VOLUME KEY DETECTION (workaround via audio volume)
  // ═══════════════════════════════════════════════

  // In a web app, we cannot directly detect hardware volume-down key.
  // However, we listen for the 'keydown' event for the VolumeDown key
  // (works on desktop browsers and some mobile browsers) and snooze.

  function handleKeyDown(e) {
    if (ringingAlarmId) {
      // AudioVolumeDown on standard keyboards
      if (e.key === 'AudioVolumeDown' || e.code === 'VolumeDown' ||
        e.key === 'VolumeDown' || e.keyCode === 174) {
        e.preventDefault();
        snoozeAlarm();
      }
    }
  }

  // ═══════════════════════════════════════════════
  // UI HELPERS
  // ═══════════════════════════════════════════════

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function showToast(message) {
    const toast = $('#toast');
    toast.textContent = message;
    toast.classList.add('visible');
    setTimeout(() => toast.classList.remove('visible'), 2500);
  }

  function showConfirmModal(text, onConfirm) {
    const modal = $('#confirm-modal');
    $('#modal-text').textContent = text;
    modal.style.display = 'flex';

    const handleConfirm = () => {
      modal.style.display = 'none';
      onConfirm();
      cleanup();
    };

    const handleCancel = () => {
      modal.style.display = 'none';
      cleanup();
    };

    const cleanup = () => {
      $('#modal-confirm').removeEventListener('click', handleConfirm);
      $('#modal-cancel').removeEventListener('click', handleCancel);
    };

    $('#modal-confirm').addEventListener('click', handleConfirm);
    $('#modal-cancel').addEventListener('click', handleCancel);
  }

  // ═══════════════════════════════════════════════
  // EVENT BINDING
  // ═══════════════════════════════════════════════

  function bindEvents() {
    // ── Tabs Navigation ──
    $$('.header-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        showScreen(tab.dataset.target);
      });
    });

    // ── FAB ──
    $('#fab-add').addEventListener('click', openCreateForm);

    // ── Form Cancel ──
    $('#btn-cancel').addEventListener('click', () => {
      stopAllAudio();
      $('#btn-preview').classList.remove('playing');
      $('#btn-preview span').textContent = 'Preview';
      showScreen('alarm-list');
    });

    // ── Form Save ──
    $('#btn-save').addEventListener('click', saveAlarm);

    // ── Time Picker Arrows ──
    $$('.time-arrow').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.target;
        const dir = btn.dataset.dir;

        if (target === 'hours') {
          formState.hour = dir === 'up'
            ? (formState.hour + 1) % 24
            : (formState.hour - 1 + 24) % 24;
          $('#hour-display').value = pad(formState.hour);
        } else if (target === 'minutes') {
          formState.minute = dir === 'up'
            ? (formState.minute + 1) % 60
            : (formState.minute - 1 + 60) % 60;
          $('#minute-display').value = pad(formState.minute);
        } else if (target === 'wn-hours') {
          wnState.hours = dir === 'up'
            ? (wnState.hours + 1) % 24
            : (wnState.hours - 1 + 24) % 24;
          $('#wn-hour-display').value = pad(wnState.hours);
          if (wnState.playing) updateWnEndTime();
        } else if (target === 'wn-minutes') {
          wnState.minutes = dir === 'up'
            ? (wnState.minutes + 1) % 60
            : (wnState.minutes - 1 + 60) % 60;
          $('#wn-min-display').value = pad(wnState.minutes);
          if (wnState.playing) updateWnEndTime();
        }
      });

      // Hold to increment fast
      let holdTimer;
      let holdInterval;
      btn.addEventListener('mousedown', () => {
        holdTimer = setTimeout(() => {
          holdInterval = setInterval(() => btn.click(), 80);
        }, 400);
      });
      btn.addEventListener('mouseup', () => {
        clearTimeout(holdTimer);
        clearInterval(holdInterval);
      });
      btn.addEventListener('mouseleave', () => {
        clearTimeout(holdTimer);
        clearInterval(holdInterval);
      });

      // Touch events for mobile
      btn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        btn.click();
        holdTimer = setTimeout(() => {
          holdInterval = setInterval(() => btn.click(), 80);
        }, 400);
      }, { passive: false });
      btn.addEventListener('touchend', () => {
        clearTimeout(holdTimer);
        clearInterval(holdInterval);
      });
    });

    // ── Day Chips ──
    $$('.day-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        formState.isTomorrow = false;
        const day = chip.dataset.day;
        const idx = formState.days.indexOf(day);
        if (idx >= 0) {
          formState.days.splice(idx, 1);
          chip.classList.remove('selected');
        } else {
          formState.days.push(day);
          chip.classList.add('selected');
        }
        validateForm();
      });
    });

    // ── Quick Select: Mañana ──
    $('#btn-tomorrow').addEventListener('click', () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowDay = JS_DAY_TO_CODE[tomorrow.getDay()];
      formState.days = [tomorrowDay];
      formState.isTomorrow = true;
      $$('.day-chip').forEach(c => {
        c.classList.toggle('selected', c.dataset.day === tomorrowDay);
      });
      validateForm();
    });

    // ── Quick Select: Laborables ──
    $('#btn-weekdays').addEventListener('click', () => {
      formState.days = ['MON', 'TUE', 'WED', 'THU', 'FRI'];
      formState.isTomorrow = false;
      $$('.day-chip').forEach(c => {
        c.classList.toggle('selected', formState.days.includes(c.dataset.day));
      });
      validateForm();
    });

    // ── Quick Select: Todos ──
    $('#btn-alldays').addEventListener('click', () => {
      formState.days = [...DAY_ORDER];
      formState.isTomorrow = false;
      $$('.day-chip').forEach(c => c.classList.add('selected'));
      validateForm();
    });

    // ── Tone Options ──
    $$('.tone-option').forEach(opt => {
      opt.addEventListener('click', () => {
        formState.tone = opt.dataset.tone;
        $$('.tone-option').forEach(o => o.classList.remove('selected'));
        opt.classList.add('selected');
        // Stop preview if playing
        if (audioPlaying) {
          stopAllAudio();
          $('#btn-preview').classList.remove('playing');
          $('#btn-preview span').textContent = 'Preview';
        }
      });
    });

    // ── Preview ──
    $('#btn-preview').addEventListener('click', togglePreview);

    // ── Label ──
    $('#alarm-label').addEventListener('input', (e) => {
      formState.label = e.target.value;
    });

    // ── YouTube Toggle ──
    $('#youtube-toggle').addEventListener('change', (e) => {
      formState.youtubeActive = e.target.checked;
      $('#youtube-url').disabled = !formState.youtubeActive;
      if (!formState.youtubeActive) {
        $('#youtube-error').textContent = '';
      }
    });

    // ── YouTube URL ──
    $('#youtube-url').addEventListener('input', (e) => {
      formState.youtubeUrl = e.target.value;
      if (formState.youtubeUrl && !validateYouTubeURL(formState.youtubeUrl)) {
        $('#youtube-error').textContent = 'URL de YouTube no válida';
      } else {
        $('#youtube-error').textContent = '';
      }
    });

    // ── Snooze Options ──
    $$('.snooze-option').forEach(opt => {
      opt.addEventListener('click', () => {
        formState.snooze = parseInt(opt.dataset.snooze);
        $$('.snooze-option').forEach(o => o.classList.remove('selected'));
        opt.classList.add('selected');
        $('#snooze-display').textContent = `${formState.snooze} min`;
        $('#snooze-slider').value = formState.snooze;
      });
    });

    // ── Custom Snooze Toggle ──
    $('#custom-snooze-toggle').addEventListener('change', (e) => {
      formState.isCustomSnooze = e.target.checked;
      if (formState.isCustomSnooze) {
        $('#snooze-buttons-container').style.opacity = '0.3';
        $('#snooze-buttons-container').style.pointerEvents = 'none';
        $('#snooze-slider-wrapper').style.opacity = '1';
        $('#snooze-slider-wrapper').style.pointerEvents = 'auto';
      } else {
        $('#snooze-buttons-container').style.opacity = '1';
        $('#snooze-buttons-container').style.pointerEvents = 'auto';
        $('#snooze-slider-wrapper').style.opacity = '0.3';
        $('#snooze-slider-wrapper').style.pointerEvents = 'none';
        
        const validPresets = [1, 3, 5, 10, 15];
        if (!validPresets.includes(formState.snooze)) {
           formState.snooze = 5;
           $('#snooze-slider').value = 5;
           $('#snooze-display').textContent = '5 min';
        }
        $$('.snooze-option').forEach(o => {
          o.classList.toggle('selected', parseInt(o.dataset.snooze) === formState.snooze);
        });
      }
    });

    // ── Snooze Slider ──
    $('#snooze-slider').addEventListener('input', (e) => {
      if (!formState.isCustomSnooze) return;
      formState.snooze = parseInt(e.target.value);
      $('#snooze-display').textContent = `${formState.snooze} min`;
    });

    // ── Indefinite Toggle ──
    $('#indefinite-toggle').addEventListener('change', (e) => {
      formState.indefinite = e.target.checked;
      updateRepeatUI();
    });

    // ── Repeat Options ──
    $$('.repeat-option').forEach(opt => {
      opt.addEventListener('click', () => {
        formState.repeatCount = parseInt(opt.dataset.repeats);
        $$('.repeat-option').forEach(o => o.classList.remove('selected'));
        opt.classList.add('selected');
      });
    });

    // ── Delete ──
    $('#btn-delete').addEventListener('click', () => {
      showConfirmModal('¿Eliminar esta alarma?', () => {
        deleteAlarm(editingAlarmId);
        showScreen('alarm-list');
      });
    });

    // ── Ringing Actions ──
    $('#btn-stop').addEventListener('click', stopAlarm);
    $('#btn-snooze').addEventListener('click', snoozeAlarm);

    // ── White Noise Toggle ──
    $('#btn-wn-toggle').addEventListener('click', toggleWhiteNoise);

    // ── Volume Slider ──
    $('#wn-volume-slider').addEventListener('input', (e) => {
      const vol = parseInt(e.target.value);
      wnState.volume = vol / 100;
      $('#wn-volume-display').textContent = `${vol}%`;
      if (wnState.playing && wnState.masterGainNode) {
        const ctx = getAudioContext();
        wnState.masterGainNode.gain.setValueAtTime(wnState.volume, ctx.currentTime);
      }
    });

    // ── Manual Time Inputs ──
    const handleTimeInput = (id, max, stateKey, stateSubKey) => {
      const el = $(id);
      el.addEventListener('change', () => {
        let val = parseInt(el.value);
        if (isNaN(val)) val = 0;
        val = Math.max(0, Math.min(val, max));
        if (stateKey === 'formState') {
          formState[stateSubKey] = val;
        } else {
          wnState[stateSubKey] = val;
          if (wnState.playing) updateWnEndTime();
        }
        el.value = pad(val);
      });
    };
    handleTimeInput('#hour-display', 23, 'formState', 'hour');
    handleTimeInput('#minute-display', 59, 'formState', 'minute');
    handleTimeInput('#wn-hour-display', 23, 'wnState', 'hours');
    handleTimeInput('#wn-min-display', 59, 'wnState', 'minutes');

    // ── Modal close on overlay click ──
    $('#confirm-modal').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) {
        e.currentTarget.style.display = 'none';
      }
    });

    // ── Visibility API — snooze when screen locked ──
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // ── Volume key — snooze on volume down ──
    document.addEventListener('keydown', handleKeyDown);
  }

  // ═══════════════════════════════════════════════
  // WHITE NOISE GENERATOR
  // ═══════════════════════════════════════════════

  function playWhiteNoise() {
    wnState.playing = true;
    updateWnButton();

    const ctx = getAudioContext();
    const bufferSize = 2 * ctx.sampleRate;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
        let white = Math.random() * 2 - 1;
        output[i] = (lastOut + (0.02 * white)) / 1.02;
        lastOut = output[i];
        output[i] *= 3.5;
    }

    const whiteNoise = ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    whiteNoise.loop = true;
    
    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(0, ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(wnState.volume, ctx.currentTime + 1);

    whiteNoise.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    whiteNoise.start(0);
    wnState.sourceNode = { src: whiteNoise, gain: gainNode };
    wnState.masterGainNode = gainNode;

    updateWnEndTime();
  }

  function updateWnEndTime() {
    const totalMs = (wnState.hours * 60 * 60 + wnState.minutes * 60) * 1000;
    
    clearTimeout(wnState.timeoutId);
    clearInterval(wnState.countdownInterval);
    
    if (totalMs > 0) {
      wnState.endTime = Date.now() + totalMs;
      $('#global-wn-timer').style.display = 'flex';
      
      tickWnCountdown();
      wnState.countdownInterval = setInterval(tickWnCountdown, 1000);
      
      wnState.timeoutId = setTimeout(() => {
        stopWhiteNoise();
      }, totalMs);
    } else {
      wnState.endTime = null;
      $('#global-wn-timer').style.display = 'flex';
      $('#wn-countdown-text').textContent = '∞';
    }
  }

  function tickWnCountdown() {
    if (!wnState.playing) return;
    
    if (!wnState.endTime) {
      $('#wn-countdown-text').textContent = '∞';
      return; 
    }
    
    const remainMs = wnState.endTime - Date.now();
    if (remainMs <= 0) {
      $('#wn-countdown-text').textContent = '00:00';
      return; 
    }
    
    const totalSecs = Math.ceil(remainMs / 1000);
    const h = Math.floor(totalSecs / 3600);
    const m = Math.floor((totalSecs % 3600) / 60);
    const s = totalSecs % 60;
    
    if (h > 0) {
      $('#wn-countdown-text').textContent = `${pad(h)}:${pad(m)}:${pad(s)}`;
    } else {
      $('#wn-countdown-text').textContent = `${pad(m)}:${pad(s)}`;
    }
  }

  function stopWhiteNoise() {
    wnState.playing = false;
    updateWnButton();
    clearTimeout(wnState.timeoutId);
    clearInterval(wnState.countdownInterval);
    $('#global-wn-timer').style.display = 'none';
    
    if (wnState.sourceNode) {
      const { src, gain } = wnState.sourceNode;
      const ctx = getAudioContext();
      gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 1);
      setTimeout(() => {
        try { src.stop(); } catch(e){}
        try { src.disconnect(); } catch(e){}
      }, 1100);
      wnState.sourceNode = null;
    }
  }

  function toggleWhiteNoise() {
    if (wnState.playing) {
      stopWhiteNoise();
    } else {
      playWhiteNoise();
    }
  }

  function updateWnButton() {
    if (wnState.playing) {
      $('#btn-wn-toggle').classList.add('playing');
      $('#wn-play-text').textContent = 'Parar';
      $('#wn-icon-play').style.display = 'none';
      $('#wn-icon-stop').style.display = 'block';
    } else {
      $('#btn-wn-toggle').classList.remove('playing');
      $('#wn-play-text').textContent = 'Reproducir';
      $('#wn-icon-play').style.display = 'block';
      $('#wn-icon-stop').style.display = 'none';
    }
  }

  // ═══════════════════════════════════════════════
  // NOTIFICATIONS
  // ═══════════════════════════════════════════════

  function requestNotificationPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }

  // ═══════════════════════════════════════════════
  // INIT
  // ═══════════════════════════════════════════════

  function init() {
    loadAlarms();
    bindEvents();
    showScreen('alarm-list');
    scheduleAllAlarms();
    requestNotificationPermission();
  }

  // Start app when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
