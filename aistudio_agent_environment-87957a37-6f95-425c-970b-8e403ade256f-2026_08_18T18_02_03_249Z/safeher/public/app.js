// public/app.js - Complete Single Page Application for SafeHer Guard

// --- GLOBAL STATE ---
const state = {
  token: localStorage.getItem('safeher_token') || null,
  user: null,
  activeTab: 'home',
  location: {
    lat: 37.7749,
    lng: -122.4194,
    accuracy: 12,
    speed: 0,
    heading: 0,
    permission: 'prompt', // 'granted', 'denied', 'prompt'
    isTracking: false,
    watchId: null
  },
  contacts: [],
  activeSos: null,
  activeJourney: null,
  journeyTimerInterval: null,
  journeySecondsLeft: 0,
  incidents: [],
  myReports: [],
  safePlaces: [],
  notifications: [],
  unreadNotifs: 0,
  voiceActive: false,
  sirenActive: false,
  strobeActive: false,
  testMode: localStorage.getItem('safeher_test_mode') === 'true',
  sosCountdown: 5,
  sosCountdownInterval: null,
  sosPending: false,
  selectedMapFilter: 'all',
  selectedSeverityFilter: 'all',
  mapViewMode: 'map', // 'map' or 'list'
  nearbyCategory: 'all'
};

// --- SVG ICONS DEFINITION (Clean Embedded Lucide/Heroicons) ---
const ICONS = {
  shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
  sos: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
  mapPin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`,
  navigation: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>`,
  phone: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`,
  bell: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`,
  user: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
  users: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  alertTriangle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
  volume2: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>`,
  mic: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  x: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
  home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`,
  map: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  fileText: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,
  star: `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
  lock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
  trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
  share: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>`,
  refresh: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>`,
  zap: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
  hospital: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6v12M6 12h12"/><rect x="3" y="3" width="18" height="18" rx="2"/></svg>`,
  police: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l8 4v6c0 5-3.5 9-8 10-4.5-1-8-5-8-10V6l8-4z"/><circle cx="12" cy="11" r="3"/></svg>`,
  fire: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>`
};

// --- AUDIO SIREN SYNTHESIZER (Web Audio API) ---
let audioCtx = null;
let sirenOsc = null;
let sirenLfo = null;
let sirenGain = null;

function initAudio() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
}

function startSiren() {
  initAudio();
  if (!audioCtx) return;
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }

  stopSiren(); // ensure clean slate

  try {
    // Primary Tone Oscillator
    sirenOsc = audioCtx.createOscillator();
    sirenOsc.type = 'sawtooth';
    sirenOsc.frequency.setValueAtTime(650, audioCtx.currentTime);

    // LFO to modulate siren pitch up and down (wail effect)
    sirenLfo = audioCtx.createOscillator();
    sirenLfo.frequency.setValueAtTime(2.2, audioCtx.currentTime); // 2.2 Hz cycle

    const lfoGain = audioCtx.createGain();
    lfoGain.gain.setValueAtTime(320, audioCtx.currentTime); // sweep ±320Hz

    sirenLfo.connect(lfoGain);
    lfoGain.connect(sirenOsc.frequency);

    sirenGain = audioCtx.createGain();
    sirenGain.gain.setValueAtTime(0.75, audioCtx.currentTime);

    sirenOsc.connect(sirenGain);
    sirenGain.connect(audioCtx.destination);

    sirenLfo.start();
    sirenOsc.start();
    state.sirenActive = true;
    showToast('🚨 Emergency Siren Activated', 'toast-danger');
  } catch (err) {
    console.error('Siren audio error:', err);
  }
}

function stopSiren() {
  if (sirenOsc) {
    try {
      sirenOsc.stop();
      sirenOsc.disconnect();
      sirenLfo.stop();
      sirenLfo.disconnect();
    } catch (e) {}
    sirenOsc = null;
    sirenLfo = null;
  }
  state.sirenActive = false;
}

function playBeep(freq = 880, duration = 120) {
  initAudio();
  if (!audioCtx) return;
  if (audioCtx.state === 'suspended') audioCtx.resume();
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + (duration / 1000));
  } catch (e) {}
}

// --- SPEECH RECOGNITION (VOICE EMERGENCY ACTIVATION) ---
let speechRecognizer = null;
let isListeningVoice = false;

function initVoiceRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    showToast('Voice activation is not supported in this browser.', 'toast-warning');
    return false;
  }

  speechRecognizer = new SpeechRecognition();
  speechRecognizer.continuous = true;
  speechRecognizer.interimResults = true;
  speechRecognizer.lang = 'en-US';

  speechRecognizer.onresult = (event) => {
    let transcript = '';
    for (let i = event.resultIndex; i < event.results.length; ++i) {
      transcript += event.results[i][0].transcript;
    }
    transcript = transcript.toLowerCase().trim();
    console.log('Voice recognized transcript:', transcript);

    const voiceIndicator = document.getElementById('voice-live-text');
    if (voiceIndicator) {
      voiceIndicator.textContent = `"${transcript}"`;
    }

    // Safety Trigger Keywords
    const triggers = ['help help', 'help', 'emergency', 'save me', 'danger', 'sos sos', 'sos', 'police help'];
    const matched = triggers.some(t => transcript.includes(t));

    if (matched && !state.sosPending && !state.activeSos) {
      showToast('🗣️ Emergency Voice Trigger Detected!', 'toast-danger');
      if (navigator.vibrate) navigator.vibrate([300, 100, 300]);
      triggerSosWithCountdown('Voice Command Trigger');
    }
  };

  speechRecognizer.onerror = (event) => {
    console.warn('Speech recognition status/error:', event.error);
    if (event.error === 'not-allowed') {
      showToast('Microphone access was denied.', 'toast-danger');
      state.voiceActive = false;
      renderApp();
    }
  };

  speechRecognizer.onend = () => {
    if (state.voiceActive && isListeningVoice) {
      try {
        speechRecognizer.start(); // keep listening continuously if active
      } catch (e) {}
    }
  };

  return true;
}

function toggleVoiceActivation() {
  if (!speechRecognizer) {
    const ok = initVoiceRecognition();
    if (!ok) return;
  }

  if (state.voiceActive) {
    state.voiceActive = false;
    isListeningVoice = false;
    try { speechRecognizer.stop(); } catch (e) {}
    showToast('Voice Guard Deactivated', 'toast-warning');
  } else {
    try {
      speechRecognizer.start();
      state.voiceActive = true;
      isListeningVoice = true;
      showToast('🎙️ Voice Guard Active - Listening for "Help" or "Emergency"', 'toast-success');
    } catch (e) {
      console.error(e);
      showToast('Could not start voice listener.', 'toast-danger');
    }
  }
  renderApp();
}

// --- GPS & GEOLOCATION SERVICE ---
function initGeolocation() {
  if (!('geolocation' in navigator)) {
    state.location.permission = 'denied';
    showToast('Geolocation is not supported on this device.', 'toast-warning');
    return;
  }

  // Request actual position
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      state.location.lat = pos.coords.latitude;
      state.location.lng = pos.coords.longitude;
      state.location.accuracy = pos.coords.accuracy || 10;
      state.location.speed = pos.coords.speed || 0;
      state.location.heading = pos.coords.heading || 0;
      state.location.permission = 'granted';
      renderApp();
    },
    (err) => {
      console.warn('GPS location error:', err.message);
      state.location.permission = 'denied';
      // Default to realistic demo coordinates (San Francisco)
      renderApp();
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
  );
}

function toggleLiveTracking() {
  if (state.location.isTracking) {
    if (state.location.watchId !== null) {
      navigator.geolocation.clearWatch(state.location.watchId);
      state.location.watchId = null;
    }
    state.location.isTracking = false;
    showToast('Live Location Tracking Stopped', 'toast-warning');
  } else {
    if ('geolocation' in navigator) {
      state.location.watchId = navigator.geolocation.watchPosition(
        (pos) => {
          state.location.lat = pos.coords.latitude;
          state.location.lng = pos.coords.longitude;
          state.location.accuracy = pos.coords.accuracy;
          state.location.speed = pos.coords.speed;
          state.location.permission = 'granted';

          // If active journey, sync location to backend
          if (state.activeJourney) {
            apiCall('/api/journey/update-location', 'POST', {
              journeyId: state.activeJourney.id,
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
              accuracy: pos.coords.accuracy,
              speed: pos.coords.speed
            });
          }
          renderApp();
        },
        (err) => {
          console.warn('GPS watch error:', err);
        },
        { enableHighAccuracy: true, maximumAge: 2000, timeout: 10000 }
      );
      state.location.isTracking = true;
      showToast('📍 High-Precision Live Tracking Active', 'toast-success');
    }
  }
  renderApp();
}

// --- API CLIENT HELPER ---
async function apiCall(endpoint, method = 'GET', data = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (state.token) {
    headers['Authorization'] = `Bearer ${state.token}`;
  }

  const options = { method, headers };
  if (data && (method === 'POST' || method === 'PUT')) {
    options.body = JSON.stringify(data);
  }

  try {
    const res = await fetch(endpoint, options);
    const result = await res.json();
    if (!res.ok) {
      throw new Error(result.error || 'Server error');
    }
    return result;
  } catch (err) {
    console.error(`API Error on ${endpoint}:`, err);
    throw err;
  }
}

// --- TOAST NOTIFICATION HELPER ---
function showToast(message, type = 'toast-info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'slideUp 0.3s ease reverse forwards';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// --- BROWSER SYSTEM NOTIFICATION HELPER ---
function sendBrowserNotification(title, body) {
  if ('Notification' in window) {
    if (Notification.permission === 'granted') {
      new Notification(title, {
        body,
        icon: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=64'
      });
    } else if (Notification.permission !== 'denied') {
      Notification.requestPermission().then(permission => {
        if (permission === 'granted') {
          new Notification(title, { body });
        }
      });
    }
  }
}

// --- SOS EMERGENCY WORKFLOW ---
function startSosCountdown() {
  state.sosPending = true;
  state.sosCountdown = 5;
  renderApp();

  if (navigator.vibrate) navigator.vibrate([200, 100, 200, 100, 400]);
  playBeep(880, 200);

  if (state.sosCountdownInterval) clearInterval(state.sosCountdownInterval);

  state.sosCountdownInterval = setInterval(() => {
    state.sosCountdown -= 1;
    playBeep(880, 100);
    renderApp();

    if (state.sosCountdown <= 0) {
      clearInterval(state.sosCountdownInterval);
      state.sosCountdownInterval = null;
      state.sosPending = false;
      executeSosTrigger();
    }
  }, 1000);
}

function cancelSosCountdown() {
  if (state.sosCountdownInterval) {
    clearInterval(state.sosCountdownInterval);
    state.sosCountdownInterval = null;
  }
  state.sosPending = false;
  showToast('SOS Trigger Cancelled', 'toast-warning');
  renderApp();
}

async function executeSosTrigger() {
  try {
    const loc = state.location;
    const res = await apiCall('/api/sos/trigger', 'POST', {
      latitude: loc.lat,
      longitude: loc.lng,
      address: `GPS: ${loc.lat.toFixed(5)}, ${loc.lng.toFixed(5)}`,
      isTestMode: state.testMode
    });

    state.activeSos = res.event;
    sendBrowserNotification(
      '🚨 EMERGENCY SOS BROADCAST ACTIVE',
      `Emergency coordinates logged (${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}). Emergency contacts notified!`
    );
    showToast('🚨 SOS DISPATCH SENT TO ALL CONTACTS!', 'toast-danger');

    // Auto-start loud siren
    startSiren();

    await loadInitialData();
    renderApp();
  } catch (err) {
    showToast('Failed to trigger SOS: ' + err.message, 'toast-danger');
  }
}

async function cancelActiveSos() {
  if (!confirm('Are you safe? Confirming will deactivate SOS mode and notify your emergency contacts.')) {
    return;
  }
  try {
    await apiCall('/api/sos/cancel', 'POST', { eventId: state.activeSos ? state.activeSos.id : null });
    state.activeSos = null;
    stopSiren();
    state.strobeActive = false;
    showToast('✅ SOS Deactivated. Safe status recorded.', 'toast-success');
    await loadInitialData();
    renderApp();
  } catch (err) {
    showToast('Error cancelling SOS: ' + err.message, 'toast-danger');
  }
}

// --- SAFE JOURNEY WORKFLOW ---
async function startJourney(dest, durationMins, contactId) {
  try {
    const res = await apiCall('/api/journey/start', 'POST', {
      destination: dest,
      startLat: state.location.lat,
      startLng: state.location.lng,
      expectedDuration: durationMins,
      trustedContactId: contactId
    });

    state.activeJourney = res.journey;
    state.journeySecondsLeft = durationMins * 60;
    startJourneyTimer();
    showToast(`Safe Journey Started: ${dest} (${durationMins}m)`, 'toast-success');
    sendBrowserNotification('Safe Journey Active', `Sharing trip progress to ${dest} with trusted contact.`);
    
    // Auto-enable live tracking
    if (!state.location.isTracking) {
      toggleLiveTracking();
    }
    
    state.activeTab = 'journey';
    renderApp();
  } catch (err) {
    showToast('Failed to start journey: ' + err.message, 'toast-danger');
  }
}

function startJourneyTimer() {
  if (state.journeyTimerInterval) clearInterval(state.journeyTimerInterval);

  state.journeyTimerInterval = setInterval(() => {
    if (state.journeySecondsLeft > 0) {
      state.journeySecondsLeft -= 1;
      const timerEl = document.getElementById('journey-timer-display');
      if (timerEl) {
        const mins = Math.floor(state.journeySecondsLeft / 60);
        const secs = state.journeySecondsLeft % 60;
        timerEl.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      }
    } else {
      // Overdue Journey Protection
      clearInterval(state.journeyTimerInterval);
      state.journeyTimerInterval = null;
      handleJourneyTimeout();
    }
  }, 1000);
}

async function handleJourneyTimeout() {
  playBeep(440, 500);
  showToast('⚠️ Expected Journey Time Reached! Safety Check Active.', 'toast-warning');
  sendBrowserNotification('⚠️ Journey Overdue', 'Please confirm you have arrived safely.');

  if (state.testMode) {
    apiCall('/api/test/simulate-timeout', 'POST');
  }
  renderApp();
}

async function endJourneySafely() {
  try {
    await apiCall('/api/journey/end', 'POST', { journeyId: state.activeJourney ? state.activeJourney.id : null });
    if (state.journeyTimerInterval) {
      clearInterval(state.journeyTimerInterval);
      state.journeyTimerInterval = null;
    }
    state.activeJourney = null;
    showToast('🎉 Arrived safely! Journey completed.', 'toast-success');
    await loadInitialData();
    renderApp();
  } catch (err) {
    showToast('Error ending journey: ' + err.message, 'toast-danger');
  }
}

async function extendJourney(mins) {
  if (!state.activeJourney) return;
  try {
    await apiCall('/api/journey/extend', 'POST', { journeyId: state.activeJourney.id, additionalMinutes: mins });
    state.journeySecondsLeft += mins * 60;
    showToast(`Journey extended by +${mins} minutes`, 'toast-success');
    if (!state.journeyTimerInterval) startJourneyTimer();
    renderApp();
  } catch (err) {
    showToast(err.message, 'toast-danger');
  }
}

// --- DATA INITIALIZATION ---
async function loadInitialData() {
  if (!state.token) return;
  try {
    const [meRes, contactsRes, activeSosRes, activeJourneyRes, safePlacesRes, incidentsRes, myReportsRes, notifsRes] = await Promise.all([
      apiCall('/api/auth/me'),
      apiCall('/api/contacts'),
      apiCall('/api/sos/active'),
      apiCall('/api/journey/active'),
      apiCall(`/api/safe-places?lat=${state.location.lat}&lng=${state.location.lng}`),
      apiCall('/api/incidents'),
      apiCall('/api/incidents/my-reports'),
      apiCall('/api/notifications')
    ]);

    state.user = meRes.user;
    state.contacts = contactsRes.contacts || [];
    state.activeSos = activeSosRes.activeEvent || null;
    state.activeJourney = activeJourneyRes.activeJourney || null;
    state.safePlaces = safePlacesRes.safePlaces || [];
    state.incidents = incidentsRes.incidents || [];
    state.myReports = myReportsRes.myReports || [];
    state.notifications = notifsRes.notifications || [];
    state.unreadNotifs = notifsRes.unreadCount || 0;

    if (state.activeJourney && !state.journeyTimerInterval) {
      // Calculate remaining seconds
      const startTime = new Date(state.activeJourney.start_time).getTime();
      const elapsedMins = (Date.now() - startTime) / (1000 * 60);
      const remainingMins = Math.max(0, state.activeJourney.expected_duration - elapsedMins);
      state.journeySecondsLeft = Math.floor(remainingMins * 60);
      startJourneyTimer();
    }
  } catch (err) {
    console.warn('Error loading initial state:', err);
    if (err.message.includes('Unauthorized')) {
      logout();
    }
  }
}

function logout() {
  localStorage.removeItem('safeher_token');
  state.token = null;
  state.user = null;
  state.activeSos = null;
  state.activeJourney = null;
  stopSiren();
  renderApp();
}

// --- INTERACTIVE MAP CANVAS RENDERER ---
function renderMapCanvas(canvasId, options = {}) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const width = canvas.width = canvas.parentElement.clientWidth || 360;
  const height = canvas.height = canvas.parentElement.clientHeight || 260;

  const centerLat = options.centerLat || state.location.lat;
  const centerLng = options.centerLng || state.location.lng;
  const zoom = options.zoom || 14;

  // Clear background
  ctx.fillStyle = '#0f172a'; // Deep Map Navy
  ctx.fillRect(0, 0, width, height);

  // Draw Grid Lines representing streets / blocks
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.5;
  const gridSize = 35;
  for (let x = 0; x < width; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Draw Main Thoroughfare roads
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, height * 0.45);
  ctx.lineTo(width, height * 0.48);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(width * 0.55, 0);
  ctx.lineTo(width * 0.52, height);
  ctx.stroke();

  // Helper coordinate converter
  function toCanvas(lat, lng) {
    const scale = 3800 * (zoom / 14);
    const x = width / 2 + (lng - centerLng) * scale;
    const y = height / 2 - (lat - centerLat) * scale;
    return { x, y };
  }

  // Draw Safe Journey route if available
  if (options.showRoute && state.activeJourney) {
    const p1 = toCanvas(state.activeJourney.start_lat, state.activeJourney.start_lng);
    const p2 = toCanvas(centerLat, centerLng);

    ctx.strokeStyle = '#10b981'; // Emerald route
    ctx.lineWidth = 4;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Draw Incidents Markers
  if (options.showIncidents) {
    state.incidents.forEach(inc => {
      const pt = toCanvas(inc.latitude, inc.longitude);
      if (pt.x >= -20 && pt.x <= width + 20 && pt.y >= -20 && pt.y <= height + 20) {
        // Incident glow
        const color = inc.severity === 'Critical' ? '#dc2626' : (inc.severity === 'High' ? '#ea580c' : '#eab308');
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Label
        ctx.fillStyle = '#f8fafc';
        ctx.font = '10px system-ui';
        ctx.fillText(inc.type, pt.x + 10, pt.y + 3);
      }
    });
  }

  // Draw Safe Places Markers (Police, Hospital, Fire, Safe Zone)
  if (options.showSafePlaces) {
    state.safePlaces.forEach(sp => {
      const pt = toCanvas(sp.latitude, sp.longitude);
      if (pt.x >= -20 && pt.x <= width + 20 && pt.y >= -20 && pt.y <= height + 20) {
        let pinColor = '#4f46e5';
        if (sp.category === 'police') pinColor = '#2563eb';
        if (sp.category === 'hospital') pinColor = '#059669';
        if (sp.category === 'fire_station') pinColor = '#d97706';

        ctx.fillStyle = pinColor;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '9px system-ui';
        ctx.fillText(sp.name.slice(0, 18) + '..', pt.x + 9, pt.y + 3);
      }
    });
  }

  // Draw User Current Location Beacon
  const userPt = toCanvas(state.location.lat, state.location.lng);

  // Pulse Ring
  ctx.fillStyle = 'rgba(225, 29, 72, 0.25)';
  ctx.beginPath();
  ctx.arc(userPt.x, userPt.y, 18, 0, Math.PI * 2);
  ctx.fill();

  // Core Dot
  ctx.fillStyle = '#e11d48';
  ctx.beginPath();
  ctx.arc(userPt.x, userPt.y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Badge text
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10px system-ui';
  ctx.fillText('You', userPt.x - 10, userPt.y - 12);
}

// --- RENDER APPLICATION VIEWS ---
function renderApp() {
  const container = document.getElementById('app-container');
  if (!container) return;

  // If not authenticated, render Login / Register view
  if (!state.token || !state.user) {
    renderAuthView(container);
    return;
  }

  // Active SOS Emergency Full-Screen Overlay
  let sosOverlay = '';
  if (state.sosPending) {
    sosOverlay = `
      <div class="emergency-modal">
        <div class="countdown-ring">
          <div class="countdown-number">${state.sosCountdown}</div>
          <span style="font-size:0.8rem; font-weight:700; text-transform:uppercase; letter-spacing:0.1em;">Broadcasting SOS</span>
        </div>
        <h2 style="font-size:1.4rem; font-weight:800; margin-bottom:8px; text-align:center;">Initiating Emergency Alert</h2>
        <p style="color:#cbd5e1; font-size:0.85rem; text-align:center; max-width:280px; margin-bottom:24px;">
          GPS coordinates and distress alert will be sent immediately to all saved emergency contacts.
        </p>
        <div style="display:flex; flex-direction:column; gap:12px; width:100%; max-width:280px;">
          <button class="btn btn-danger" onclick="cancelSosCountdown()">
            ${ICONS.x} Cancel SOS
          </button>
          <button class="btn btn-primary" onclick="executeSosTrigger()">
            ${ICONS.zap} Dispatch Now
          </button>
        </div>
      </div>
    `;
  } else if (state.activeSos) {
    const locUrl = `https://maps.google.com/?q=${state.location.lat},${state.location.lng}`;
    const smsBody = encodeURIComponent(`EMERGENCY! I need help immediately. My location: ${locUrl} Time: ${new Date().toLocaleTimeString()}`);
    const firstContactPhone = state.contacts.length > 0 ? state.contacts[0].phone.replace(/[^0-9+]/g, '') : '911';

    sosOverlay = `
      <div class="emergency-modal ${state.strobeActive ? 'strobe-active' : ''}">
        <div style="background:rgba(225,29,72,0.9); padding:6px 14px; border-radius:999px; font-weight:800; font-size:0.8rem; margin-bottom:12px; animation:pulse 1s infinite;">
          🚨 SOS EMERGENCY ACTIVE
        </div>
        <h2 style="font-size:1.5rem; font-weight:900; text-align:center; margin-bottom:4px;">HELP BEACON TRANSMITTING</h2>
        <p style="font-size:0.8rem; color:#cbd5e1; text-align:center; margin-bottom:16px;">
          Coordinates: ${state.location.lat.toFixed(5)}, ${state.location.lng.toFixed(5)}
        </p>

        <!-- Quick 1-Tap Broadcast Actions -->
        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; width:100%; max-width:320px; margin-bottom:16px;">
          <a href="tel:${firstContactPhone}" class="btn btn-primary btn-sm" style="text-decoration:none;">
            ${ICONS.phone} Call Contact
          </a>
          <a href="tel:911" class="btn btn-danger btn-sm" style="text-decoration:none;">
            ${ICONS.police} Call Police (911)
          </a>
          <a href="sms:${firstContactPhone}?body=${smsBody}" class="btn btn-secondary btn-sm" style="text-decoration:none; background:#1e293b; color:white; border-color:#475569;">
            ${ICONS.share} Send SMS Alert
          </a>
          <a href="https://wa.me/?text=${smsBody}" target="_blank" class="btn btn-success btn-sm" style="text-decoration:none;">
            ${ICONS.zap} WhatsApp SOS
          </a>
        </div>

        <!-- Siren & Strobe Controls -->
        <div style="display:flex; gap:10px; margin-bottom:20px;">
          <button class="btn btn-secondary btn-sm" style="background:#1e293b; color:white; border-color:#475569;" onclick="${state.sirenActive ? 'stopSiren()' : 'startSiren()'}; renderApp();">
            ${ICONS.volume2} ${state.sirenActive ? 'Stop Siren' : 'Loud Siren'}
          </button>
          <button class="btn btn-secondary btn-sm" style="background:#1e293b; color:white; border-color:#475569;" onclick="state.strobeActive = !state.strobeActive; renderApp();">
            ${ICONS.zap} ${state.strobeActive ? 'Stop Strobe' : 'Flash Screen'}
          </button>
        </div>

        <button class="btn btn-secondary" style="max-width:320px; background:white; color:#0f172a;" onclick="cancelActiveSos()">
          ${ICONS.check} I Am Safe (Cancel SOS)
        </button>
      </div>
    `;
  }

  // App Layout Shell
  container.innerHTML = `
    <!-- Top Header -->
    <header class="app-header">
      <a href="#" class="brand-logo" onclick="state.activeTab='home'; renderApp(); return false;">
        <span style="color:var(--primary);">${ICONS.shield}</span>
        <span>SafeHer</span>
        <span class="brand-badge">Guard</span>
      </a>

      <div class="header-actions">
        <!-- Live GPS Status Badge -->
        <div class="status-pill ${state.location.isTracking ? 'gps-active' : 'gps-inactive'}" onclick="toggleLiveTracking()" title="Click to toggle GPS Tracking">
          <span class="status-dot"></span>
          <span>${state.location.isTracking ? 'GPS Live' : 'GPS Ready'}</span>
        </div>

        <!-- Notification Bell -->
        <button class="header-icon-btn" onclick="openNotificationDrawer()" aria-label="Notifications">
          ${ICONS.bell}
          ${state.unreadNotifs > 0 ? `<span class="notif-badge">${state.unreadNotifs}</span>` : ''}
        </button>
      </div>
    </header>

    ${state.testMode ? `
      <div class="test-mode-banner">
        <span>⚡ TEST MODE ACTIVE (Hackathon Demo Enabled)</span>
        <button class="btn btn-sm" style="padding:2px 6px; font-size:0.65rem; background:rgba(255,255,255,0.2); color:white;" onclick="openTestModeModal()">
          Controls
        </button>
      </div>
    ` : ''}

    <!-- Main View Dynamic Area -->
    <main id="main-view">
      ${renderCurrentTabContent()}
    </main>

    <!-- Bottom Navigation Bar -->
    <nav class="bottom-nav">
      <button class="nav-item ${state.activeTab === 'home' ? 'active' : ''}" onclick="state.activeTab='home'; renderApp();">
        ${ICONS.home}
        <span>Home</span>
      </button>
      <button class="nav-item ${state.activeTab === 'map' ? 'active' : ''}" onclick="state.activeTab='map'; renderApp();">
        ${ICONS.map}
        <span>Safety Map</span>
      </button>
      <button class="nav-item ${state.activeTab === 'journey' ? 'active' : ''}" onclick="state.activeTab='journey'; renderApp();">
        ${ICONS.navigation}
        <span>Journey</span>
      </button>
      <button class="nav-item ${state.activeTab === 'reports' ? 'active' : ''}" onclick="state.activeTab='reports'; renderApp();">
        ${ICONS.fileText}
        <span>Reports</span>
      </button>
      <button class="nav-item ${state.activeTab === 'profile' ? 'active' : ''}" onclick="state.activeTab='profile'; renderApp();">
        ${ICONS.user}
        <span>Profile</span>
      </button>
    </nav>

    ${sosOverlay}
  `;

  // Post-render lifecycle hooks (e.g. init map canvas)
  setTimeout(() => {
    if (document.getElementById('home-map-canvas')) {
      renderMapCanvas('home-map-canvas', { zoom: 14, showIncidents: true, showSafePlaces: true });
    }
    if (document.getElementById('safety-map-canvas')) {
      renderMapCanvas('safety-map-canvas', { zoom: 13, showIncidents: true, showSafePlaces: true });
    }
    if (document.getElementById('journey-map-canvas')) {
      renderMapCanvas('journey-map-canvas', { zoom: 15, showRoute: true });
    }
  }, 50);
}

// --- RENDER VIEWS ---

function renderCurrentTabContent() {
  switch (state.activeTab) {
    case 'home':
      return renderHomeDashboard();
    case 'map':
      return renderSafetyMapView();
    case 'journey':
      return renderSafeJourneyView();
    case 'reports':
      return renderIncidentReportView();
    case 'contacts':
      return renderContactsView();
    case 'nearby':
      return renderNearbyHelpView();
    case 'my-reports':
      return renderMyReportsView();
    case 'profile':
      return renderProfileView();
    case 'voice':
      return renderVoiceGuardView();
    default:
      return renderHomeDashboard();
  }
}

// 1. HOME DASHBOARD
function renderHomeDashboard() {
  const primaryContact = state.contacts.find(c => c.is_primary) || (state.contacts[0] || null);

  return `
    <!-- User Greeting Banner -->
    <div style="margin-bottom: 16px;">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <div>
          <h1 style="font-size:1.35rem; font-weight:800; color:var(--text-main);">
            Hello, ${state.user ? state.user.name.split(' ')[0] : 'User'} 👋
          </h1>
          <p style="font-size:0.78rem; color:var(--text-muted);">
            Protection Shield is <strong style="color:var(--success);">Active & Armed</strong>
          </p>
        </div>
        <img 
          src="${state.user && state.user.profilePhoto ? state.user.profilePhoto : 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100'}" 
          alt="Profile" 
          style="width:42px; height:42px; border-radius:50%; object-fit:cover; border:2px solid var(--primary);"
          onclick="state.activeTab='profile'; renderApp();"
        />
      </div>
    </div>

    <!-- GIANT EMERGENCY SOS BUTTON -->
    <div class="sos-container">
      <button class="sos-button" onclick="startSosCountdown()" aria-label="Emergency SOS Button">
        <span class="sos-text">SOS</span>
        <span class="sos-subtext">Tap for Help</span>
      </button>
      <p style="font-size:0.72rem; color:var(--text-muted); margin-top:10px; font-weight:600;">
        5-sec countdown before distress alert broadcast
      </p>
    </div>

    <!-- ACTIVE SAFE JOURNEY MINI WIDGET (if active) -->
    ${state.activeJourney ? `
      <div class="card" style="border-left:4px solid var(--success); background:#f0fdf4;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
          <div style="display:flex; align-items:center; gap:6px;">
            <span style="color:var(--success);">${ICONS.navigation}</span>
            <strong style="font-size:0.85rem; color:#166534;">Safe Journey in Progress</strong>
          </div>
          <span id="journey-timer-display" style="font-size:0.9rem; font-weight:800; color:#166534; font-family:monospace;">
            ${Math.floor(state.journeySecondsLeft / 60)}:${String(state.journeySecondsLeft % 60).padStart(2, '0')}
          </span>
        </div>
        <p style="font-size:0.75rem; color:#15803d; margin-bottom:10px;">
          To: <strong>${state.activeJourney.destination}</strong>
        </p>
        <div style="display:flex; gap:8px;">
          <button class="btn btn-success btn-sm" onclick="endJourneySafely()">
            ${ICONS.check} Arrived Safely
          </button>
          <button class="btn btn-secondary btn-sm" onclick="state.activeTab='journey'; renderApp();">
            View Map
          </button>
        </div>
      </div>
    ` : ''}

    <!-- QUICK ACTIONS GRID -->
    <div class="action-grid">
      <div class="action-card live-loc" onclick="state.activeTab='journey'; renderApp();">
        <div class="action-icon">${ICONS.navigation}</div>
        <div class="action-title">Safe Journey</div>
        <div class="action-desc">Live trip sharing with auto-overdue alert</div>
      </div>

      <div class="action-card safety-map" onclick="state.activeTab='map'; renderApp();">
        <div class="action-icon">${ICONS.map}</div>
        <div class="action-title">Safety Map</div>
        <div class="action-desc">Crowdsourced zone risk & safety heatmap</div>
      </div>

      <div class="action-card report-inc" onclick="state.activeTab='reports'; renderApp();">
        <div class="action-icon">${ICONS.alertTriangle}</div>
        <div class="action-title">Report Hazard</div>
        <div class="action-desc">Log harassment, poor lighting or threats</div>
      </div>

      <div class="action-card nearby-help" onclick="state.activeTab='nearby'; renderApp();">
        <div class="action-icon">${ICONS.police}</div>
        <div class="action-title">Nearby Help</div>
        <div class="action-desc">Verified Police, ER hospitals & Havens</div>
      </div>

      <div class="action-card voice-guard" onclick="toggleVoiceActivation()">
        <div class="action-icon" style="${state.voiceActive ? 'background:#fed7aa; color:#c2410c;' : ''}">${ICONS.mic}</div>
        <div class="action-title">Voice Guard</div>
        <div class="action-desc">${state.voiceActive ? '🟢 Listening for "Help"' : 'Hands-free "Help" SOS trigger'}</div>
      </div>

      <div class="action-card" style="border-color:#fecdd3;" onclick="state.activeTab='contacts'; renderApp();">
        <div class="action-icon" style="background:#ffe4e6; color:#e11d48;">${ICONS.users}</div>
        <div class="action-title">Guardians</div>
        <div class="action-desc">${state.contacts.length} Trusted Emergency Contacts</div>
      </div>
    </div>

    <!-- QUICK EMERGENCY TOOLKIT CARD -->
    <div class="card">
      <div class="card-header">
        <div class="card-title">${ICONS.zap} Emergency Toolkit</div>
      </div>
      <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px;">
        <button class="btn btn-secondary btn-sm" style="${state.sirenActive ? 'background:#fee2e2; color:#b91c1c; border-color:#f87171;' : ''}" onclick="${state.sirenActive ? 'stopSiren()' : 'startSiren()'}; renderApp();">
          ${ICONS.volume2} ${state.sirenActive ? 'Stop Siren' : 'Loud Siren Alarm'}
        </button>
        <button class="btn btn-secondary btn-sm" onclick="state.activeTab='nearby'; renderApp();">
          ${ICONS.hospital} 24/7 ER & Police
        </button>
      </div>
    </div>

    <!-- LIVE LOCATION SNAPSHOT -->
    <div class="card">
      <div class="card-header">
        <div class="card-title">${ICONS.mapPin} Current Location</div>
        <button class="btn btn-secondary btn-sm" onclick="initGeolocation()">
          ${ICONS.refresh} Refresh
        </button>
      </div>
      <div class="map-viewport">
        <canvas id="home-map-canvas"></canvas>
      </div>
      <div style="margin-top:10px; display:flex; justify-content:space-between; align-items:center; font-size:0.75rem; color:var(--text-muted);">
        <span>Lat: <strong>${state.location.lat.toFixed(4)}</strong>, Lng: <strong>${state.location.lng.toFixed(4)}</strong></span>
        <span>Accuracy: ~${Math.round(state.location.accuracy)}m</span>
      </div>
    </div>
  `;
}

// 2. SAFETY MAP VIEW
function renderSafetyMapView() {
  const filteredIncidents = state.incidents.filter(inc => {
    if (state.selectedSeverityFilter !== 'all' && inc.severity.toLowerCase() !== state.selectedSeverityFilter.toLowerCase()) return false;
    return true;
  });

  return `
    <div style="margin-bottom:14px;">
      <h2 style="font-size:1.25rem; font-weight:800;">Safety Incident Map</h2>
      <p style="font-size:0.75rem; color:var(--text-muted);">
        Real-time anonymized safety reports & verified safe locations.
      </p>
    </div>

    <!-- Severity Filter Tabs -->
    <div style="display:flex; gap:6px; overflow-x:auto; padding-bottom:8px; margin-bottom:12px;">
      <button class="btn btn-sm ${state.selectedSeverityFilter === 'all' ? 'btn-primary' : 'btn-secondary'}" onclick="state.selectedSeverityFilter='all'; renderApp();">
        All Reports (${state.incidents.length})
      </button>
      <button class="btn btn-sm ${state.selectedSeverityFilter === 'critical' ? 'btn-danger' : 'btn-secondary'}" onclick="state.selectedSeverityFilter='critical'; renderApp();">
        Critical
      </button>
      <button class="btn btn-sm ${state.selectedSeverityFilter === 'high' ? 'btn-danger' : 'btn-secondary'}" onclick="state.selectedSeverityFilter='high'; renderApp();">
        High
      </button>
      <button class="btn btn-sm ${state.selectedSeverityFilter === 'medium' ? 'btn-secondary' : 'btn-secondary'}" style="${state.selectedSeverityFilter === 'medium' ? 'background:#fef3c7; color:#b45309; border-color:#f59e0b;' : ''}" onclick="state.selectedSeverityFilter='medium'; renderApp();">
        Medium
      </button>
    </div>

    <!-- View Switcher (Map vs List) -->
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
      <div style="font-size:0.8rem; font-weight:700; color:var(--text-main);">
        ${state.mapViewMode === 'map' ? 'Interactive Map' : 'Incident Feed'}
      </div>
      <div style="display:flex; gap:6px;">
        <button class="btn btn-sm ${state.mapViewMode === 'map' ? 'btn-primary' : 'btn-secondary'}" onclick="state.mapViewMode='map'; renderApp();">
          Map
        </button>
        <button class="btn btn-sm ${state.mapViewMode === 'list' ? 'btn-primary' : 'btn-secondary'}" onclick="state.mapViewMode='list'; renderApp();">
          List View
        </button>
      </div>
    </div>

    ${state.mapViewMode === 'map' ? `
      <div class="map-viewport" style="height:340px; margin-bottom:16px;">
        <canvas id="safety-map-canvas"></canvas>
      </div>

      <!-- Map Legend -->
      <div class="card" style="padding:12px;">
        <div style="font-size:0.75rem; font-weight:700; margin-bottom:6px;">Map Legend</div>
        <div style="display:flex; flex-wrap:wrap; gap:12px; font-size:0.72rem;">
          <span style="display:flex; align-items:center; gap:4px;"><span style="width:10px; height:10px; border-radius:50%; background:#dc2626;"></span> Critical Hazard</span>
          <span style="display:flex; align-items:center; gap:4px;"><span style="width:10px; height:10px; border-radius:50%; background:#ea580c;"></span> High Severity</span>
          <span style="display:flex; align-items:center; gap:4px;"><span style="width:10px; height:10px; border-radius:50%; background:#eab308;"></span> Moderate / Lighting</span>
          <span style="display:flex; align-items:center; gap:4px;"><span style="width:10px; height:10px; border-radius:50%; background:#2563eb;"></span> Police Station</span>
          <span style="display:flex; align-items:center; gap:4px;"><span style="width:10px; height:10px; border-radius:50%; background:#059669;"></span> 24h Hospital</span>
        </div>
      </div>
    ` : `
      <!-- Incident List -->
      <div style="display:flex; flex-direction:column; gap:10px;">
        ${filteredIncidents.length === 0 ? '<div class="card"><p style="font-size:0.85rem; color:var(--text-muted); text-align:center;">No reports match the selected filter.</p></div>' : ''}
        ${filteredIncidents.map(inc => `
          <div class="card" style="margin-bottom:0; border-left:4px solid ${inc.severity === 'Critical' ? '#dc2626' : (inc.severity === 'High' ? '#ea580c' : '#eab308')};">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:6px;">
              <strong style="font-size:0.9rem; color:var(--text-main);">${inc.type}</strong>
              <span class="status-pill ${inc.severity === 'Critical' || inc.severity === 'High' ? 'sos-alert' : 'gps-inactive'}" style="font-size:0.65rem; padding:2px 8px;">
                ${inc.severity}
              </span>
            </div>
            <p style="font-size:0.78rem; color:var(--text-muted); margin-bottom:8px;">
              ${inc.description}
            </p>
            <div style="display:flex; justify-content:space-between; font-size:0.7rem; color:var(--text-light);">
              <span>📍 ${inc.address || 'Near GPS marker'}</span>
              <span>${new Date(inc.created_at).toLocaleDateString()}</span>
            </div>
          </div>
        `).join('')}
      </div>
    `}
  `;
}

// 3. SAFE JOURNEY VIEW
function renderSafeJourneyView() {
  if (state.activeJourney) {
    const minsLeft = Math.floor(state.journeySecondsLeft / 60);
    const secsLeft = state.journeySecondsLeft % 60;
    const progressPercent = Math.max(0, Math.min(100, (state.journeySecondsLeft / (state.activeJourney.expected_duration * 60)) * 100));

    return `
      <div style="margin-bottom:14px;">
        <h2 style="font-size:1.25rem; font-weight:800; color:#15803d;">Safe Journey Active</h2>
        <p style="font-size:0.75rem; color:var(--text-muted);">
          Your live GPS coordinates are actively guarded.
        </p>
      </div>

      <!-- Live Countdown Card -->
      <div class="card" style="text-align:center; padding:24px 16px;">
        <div style="font-size:0.8rem; font-weight:700; color:var(--text-muted); text-transform:uppercase; margin-bottom:6px;">
          Destination
        </div>
        <div style="font-size:1.3rem; font-weight:900; color:var(--text-main); margin-bottom:16px;">
          ${state.activeJourney.destination}
        </div>

        <div style="font-size:3rem; font-weight:900; color:var(--text-main); font-family:monospace; margin-bottom:4px;" id="journey-timer-display">
          ${String(minsLeft).padStart(2, '0')}:${String(secsLeft).padStart(2, '0')}
        </div>
        <div style="font-size:0.75rem; color:var(--text-muted); margin-bottom:18px;">
          Time remaining before auto-escalation check
        </div>

        <!-- Progress Bar -->
        <div style="width:100%; height:8px; background:#e2e8f0; border-radius:999px; overflow:hidden; margin-bottom:20px;">
          <div style="width:${progressPercent}%; height:100%; background:var(--primary); transition:width 1s linear;"></div>
        </div>

        <!-- Journey Controls -->
        <div style="display:flex; flex-direction:column; gap:10px;">
          <button class="btn btn-success" onclick="endJourneySafely()">
            ${ICONS.check} I Have Arrived Safely
          </button>
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:8px;">
            <button class="btn btn-secondary btn-sm" onclick="extendJourney(5)">
              +5 Mins Delay
            </button>
            <button class="btn btn-secondary btn-sm" onclick="extendJourney(15)">
              +15 Mins Delay
            </button>
          </div>
        </div>
      </div>

      <!-- Live Journey Map -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">${ICONS.map} Route Live Tracker</div>
        </div>
        <div class="map-viewport">
          <canvas id="journey-map-canvas"></canvas>
        </div>
      </div>
    `;
  }

  // Setup New Journey View
  return `
    <div style="margin-bottom:16px;">
      <h2 style="font-size:1.25rem; font-weight:800;">Start a Safe Journey</h2>
      <p style="font-size:0.75rem; color:var(--text-muted);">
        Share your trip with trusted contacts and arm auto-timeout safety checks.
      </p>
    </div>

    <!-- Quick Presets -->
    <div style="margin-bottom:14px;">
      <label class="form-label">Quick Presets</label>
      <div style="display:flex; gap:6px; flex-wrap:wrap;">
        <button class="btn btn-sm btn-secondary" onclick="document.getElementById('journey-dest-input').value='Home';">
          🏠 Home
        </button>
        <button class="btn btn-sm btn-secondary" onclick="document.getElementById('journey-dest-input').value='College / University';">
          🎓 College
        </button>
        <button class="btn btn-sm btn-secondary" onclick="document.getElementById('journey-dest-input').value='Office / Workplace';">
          💼 Office
        </button>
        <button class="btn btn-sm btn-secondary" onclick="document.getElementById('journey-dest-input').value='Metro / Train Station';">
          🚆 Metro
        </button>
      </div>
    </div>

    <form id="start-journey-form" onsubmit="event.preventDefault(); handleStartJourneySubmit();">
      <div class="form-group">
        <label class="form-label" for="journey-dest-input">Destination Address or Place *</label>
        <input type="text" id="journey-dest-input" class="form-input" placeholder="e.g. 742 Evergreen Terrace, Downtown" required />
      </div>

      <div class="form-group">
        <label class="form-label">Expected Journey Duration *</label>
        <div style="display:grid; grid-template-columns: repeat(4, 1fr); gap:6px; margin-bottom:8px;">
          <button type="button" class="btn btn-sm btn-secondary duration-pill active-pill" onclick="selectDurationPill(this, 15)">15m</button>
          <button type="button" class="btn btn-sm btn-secondary duration-pill" onclick="selectDurationPill(this, 30)">30m</button>
          <button type="button" class="btn btn-sm btn-secondary duration-pill" onclick="selectDurationPill(this, 45)">45m</button>
          <button type="button" class="btn btn-sm btn-secondary duration-pill" onclick="selectDurationPill(this, 60)">60m</button>
        </div>
        <input type="hidden" id="journey-duration-input" value="15" />
      </div>

      <div class="form-group">
        <label class="form-label" for="journey-contact-select">Select Trusted Emergency Contact</label>
        <select id="journey-contact-select" class="form-select">
          ${state.contacts.map(c => `<option value="${c.id}">${c.name} (${c.relationship}) - ${c.phone}</option>`).join('')}
          ${state.contacts.length === 0 ? '<option value="">No contacts added yet</option>' : ''}
        </select>
      </div>

      <button type="submit" class="btn btn-primary" style="margin-top:10px;">
        ${ICONS.navigation} Start Safe Journey
      </button>
    </form>
  `;
}

function selectDurationPill(btn, mins) {
  document.querySelectorAll('.duration-pill').forEach(b => {
    b.classList.remove('btn-primary');
    b.classList.add('btn-secondary');
  });
  btn.classList.remove('btn-secondary');
  btn.classList.add('btn-primary');
  document.getElementById('journey-duration-input').value = mins;
}

function handleStartJourneySubmit() {
  const dest = document.getElementById('journey-dest-input').value;
  const duration = parseInt(document.getElementById('journey-duration-input').value) || 15;
  const contactId = document.getElementById('journey-contact-select').value;
  startJourney(dest, duration, contactId);
}

// 4. INCIDENT REPORTING VIEW
function renderIncidentReportView() {
  return `
    <div style="margin-bottom:16px;">
      <h2 style="font-size:1.25rem; font-weight:800;">Report Safety Hazard / Incident</h2>
      <p style="font-size:0.75rem; color:var(--text-muted);">
        Help keep the community informed. All public details are strictly anonymized.
      </p>
    </div>

    <form id="incident-form" onsubmit="event.preventDefault(); handleIncidentSubmit();">
      <div class="form-group">
        <label class="form-label">Incident Type *</label>
        <select id="inc-type" class="form-select" required>
          <option value="Harassment / Catcalling">Harassment / Catcalling</option>
          <option value="Stalking / Suspicious Following">Stalking / Suspicious Following</option>
          <option value="Poor Lighting / Dark Alley">Poor Lighting / Dark Alley</option>
          <option value="Unsafe Area / Threat">Unsafe Area / Threat</option>
          <option value="Assault / Physical Threat">Assault / Physical Threat</option>
          <option value="Theft / Pickpocketing">Theft / Pickpocketing</option>
          <option value="Other Suspicious Activity">Other Suspicious Activity</option>
        </select>
      </div>

      <div class="form-group">
        <label class="form-label">Severity Level *</label>
        <div style="display:grid; grid-template-columns: repeat(4, 1fr); gap:6px;">
          <label style="display:flex; flex-direction:column; align-items:center; font-size:0.72rem; padding:8px; border:1px solid #cbd5e1; border-radius:8px; cursor:pointer;">
            <input type="radio" name="severity" value="Low" />
            <span style="font-weight:700; color:#475569; margin-top:2px;">Low</span>
          </label>
          <label style="display:flex; flex-direction:column; align-items:center; font-size:0.72rem; padding:8px; border:1px solid #cbd5e1; border-radius:8px; cursor:pointer; background:#fffbeb;">
            <input type="radio" name="severity" value="Medium" checked />
            <span style="font-weight:700; color:#b45309; margin-top:2px;">Medium</span>
          </label>
          <label style="display:flex; flex-direction:column; align-items:center; font-size:0.72rem; padding:8px; border:1px solid #cbd5e1; border-radius:8px; cursor:pointer; background:#fff1f2;">
            <input type="radio" name="severity" value="High" />
            <span style="font-weight:700; color:#e11d48; margin-top:2px;">High</span>
          </label>
          <label style="display:flex; flex-direction:column; align-items:center; font-size:0.72rem; padding:8px; border:1px solid #cbd5e1; border-radius:8px; cursor:pointer; background:#fee2e2;">
            <input type="radio" name="severity" value="Critical" />
            <span style="font-weight:700; color:#dc2626; margin-top:2px;">Critical</span>
          </label>
        </div>
      </div>

      <div class="form-group">
        <label class="form-label">Location *</label>
        <div style="display:flex; gap:6px;">
          <input type="text" id="inc-address" class="form-input" placeholder="Address or landmark" value="Near ${state.location.lat.toFixed(4)}, ${state.location.lng.toFixed(4)}" required />
          <button type="button" class="btn btn-secondary btn-sm" onclick="initGeolocation(); document.getElementById('inc-address').value='Current GPS: '+state.location.lat.toFixed(4)+','+state.location.lng.toFixed(4);">
            ${ICONS.mapPin} GPS
          </button>
        </div>
      </div>

      <div class="form-group">
        <label class="form-label">Detailed Description *</label>
        <textarea id="inc-desc" class="form-textarea" rows="3" placeholder="Provide details such as description of surroundings or suspect..." required></textarea>
      </div>

      <div class="form-group">
        <label style="display:flex; align-items:center; gap:8px; font-size:0.8rem; cursor:pointer;">
          <input type="checkbox" id="inc-anon" checked />
          <span><strong>Anonymous Report</strong> (Hide my name and blur exact location on public map)</span>
        </label>
      </div>

      <button type="submit" class="btn btn-danger" style="margin-top:6px;">
        ${ICONS.alertTriangle} Submit Safety Incident
      </button>
    </form>

    <div style="margin-top:20px;">
      <button class="btn btn-secondary btn-sm" onclick="state.activeTab='my-reports'; renderApp();">
        ${ICONS.fileText} View My Submitted Reports (${state.myReports.length})
      </button>
    </div>
  `;
}

async function handleIncidentSubmit() {
  const type = document.getElementById('inc-type').value;
  const severity = document.querySelector('input[name="severity"]:checked').value;
  const address = document.getElementById('inc-address').value;
  const desc = document.getElementById('inc-desc').value;
  const isAnon = document.getElementById('inc-anon').checked;

  try {
    const res = await apiCall('/api/incidents', 'POST', {
      type,
      severity,
      address,
      description: desc,
      latitude: state.location.lat,
      longitude: state.location.lng,
      isAnonymous: isAnon
    });

    showToast(`✅ Incident #${res.incidentId} Submitted & Logged!`, 'toast-success');
    await loadInitialData();
    state.activeTab = 'map';
    renderApp();
  } catch (err) {
    showToast('Failed to submit report: ' + err.message, 'toast-danger');
  }
}

// 5. EMERGENCY CONTACTS VIEW
function renderContactsView() {
  return `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
      <div>
        <h2 style="font-size:1.25rem; font-weight:800;">Emergency Guardians</h2>
        <p style="font-size:0.75rem; color:var(--text-muted);">
          Contacts automatically alerted during SOS.
        </p>
      </div>
      <button class="btn btn-primary btn-sm" onclick="openAddContactModal()">
        ${ICONS.plus} Add Guardian
      </button>
    </div>

    <div style="display:flex; flex-direction:column; gap:12px;">
      ${state.contacts.length === 0 ? `
        <div class="card" style="text-align:center; padding:30px 16px;">
          <div style="color:var(--primary); margin-bottom:8px;">${ICONS.users}</div>
          <h3 style="font-size:1rem; font-weight:700;">No Emergency Contacts Added</h3>
          <p style="font-size:0.8rem; color:var(--text-muted); margin-bottom:16px;">
            Add at least one trusted contact (Mother, Father, Friend, Partner) who will receive your SOS distress broadcasts.
          </p>
          <button class="btn btn-primary btn-sm" onclick="openAddContactModal()">
            ${ICONS.plus} Add First Contact
          </button>
        </div>
      ` : ''}

      ${state.contacts.map(c => `
        <div class="card" style="margin-bottom:0; ${c.is_primary ? 'border:1.5px solid var(--primary);' : ''}">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:8px;">
            <div>
              <div style="display:flex; align-items:center; gap:6px;">
                <strong style="font-size:0.95rem; color:var(--text-main);">${c.name}</strong>
                ${c.is_primary ? `<span style="color:var(--primary); font-size:0.75rem; display:flex; align-items:center; gap:2px;">${ICONS.star} Primary</span>` : ''}
              </div>
              <div style="font-size:0.75rem; color:var(--text-muted);">${c.relationship} • Priority #${c.priority}</div>
            </div>
            <div style="display:flex; gap:6px;">
              <a href="tel:${c.phone}" class="btn btn-secondary btn-sm" style="padding:6px; text-decoration:none;" title="Direct Phone Call">
                ${ICONS.phone}
              </a>
              <button class="btn btn-secondary btn-sm" style="padding:6px; color:#ef4444;" onclick="deleteContact('${c.id}')" title="Remove Contact">
                ${ICONS.trash}
              </button>
            </div>
          </div>
          <div style="font-size:0.82rem; color:var(--text-main); font-weight:600;">
            📞 ${c.phone}
          </div>
          ${c.email ? `<div style="font-size:0.75rem; color:var(--text-light); margin-top:2px;">✉️ ${c.email}</div>` : ''}
        </div>
      `).join('')}
    </div>
  `;
}

function openAddContactModal() {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.id = 'add-contact-modal';
  backdrop.innerHTML = `
    <div class="modal-content">
      <div class="modal-header">
        <h3 class="modal-title">Add Emergency Contact</h3>
        <button class="modal-close-btn" onclick="document.getElementById('add-contact-modal').remove()">${ICONS.x}</button>
      </div>
      <form onsubmit="event.preventDefault(); handleAddContactSubmit();">
        <div class="form-group">
          <label class="form-label">Full Name *</label>
          <input type="text" id="contact-name" class="form-input" placeholder="e.g. Elena Jenkins" required />
        </div>
        <div class="form-group">
          <label class="form-label">Relationship *</label>
          <select id="contact-rel" class="form-select" required>
            <option value="Mother">Mother</option>
            <option value="Father">Father</option>
            <option value="Sister">Sister</option>
            <option value="Brother">Brother</option>
            <option value="Partner / Spouse">Partner / Spouse</option>
            <option value="Best Friend">Best Friend</option>
            <option value="Guardian">Guardian</option>
            <option value="Colleague / Neighbor">Colleague / Neighbor</option>
            <option value="Other">Other</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Phone Number *</label>
          <input type="tel" id="contact-phone" class="form-input" placeholder="e.g. +1 (555) 000-0000" required />
        </div>
        <div class="form-group">
          <label class="form-label">Email Address (Optional)</label>
          <input type="email" id="contact-email" class="form-input" placeholder="e.g. contact@example.com" />
        </div>
        <div class="form-group">
          <label style="display:flex; align-items:center; gap:8px; font-size:0.8rem; cursor:pointer;">
            <input type="checkbox" id="contact-primary" ${state.contacts.length === 0 ? 'checked' : ''} />
            <span>Set as Primary Emergency Guardian</span>
          </label>
        </div>
        <button type="submit" class="btn btn-primary" style="margin-top:10px;">
          ${ICONS.plus} Save Emergency Contact
        </button>
      </form>
    </div>
  `;
  document.body.appendChild(backdrop);
}

async function handleAddContactSubmit() {
  const name = document.getElementById('contact-name').value;
  const relationship = document.getElementById('contact-rel').value;
  const phone = document.getElementById('contact-phone').value;
  const email = document.getElementById('contact-email').value;
  const isPrimary = document.getElementById('contact-primary').checked;

  try {
    await apiCall('/api/contacts', 'POST', { name, relationship, phone, email, isPrimary });
    showToast('Guardian added successfully!', 'toast-success');
    document.getElementById('add-contact-modal').remove();
    await loadInitialData();
    renderApp();
  } catch (err) {
    showToast('Failed to add contact: ' + err.message, 'toast-danger');
  }
}

async function deleteContact(id) {
  if (!confirm('Are you sure you want to remove this emergency contact?')) return;
  try {
    await apiCall(`/api/contacts/${id}`, 'DELETE');
    showToast('Contact removed', 'toast-success');
    await loadInitialData();
    renderApp();
  } catch (err) {
    showToast('Error removing contact: ' + err.message, 'toast-danger');
  }
}

// 6. NEARBY HELP & SAFE PLACES VIEW
function renderNearbyHelpView() {
  const filteredPlaces = state.safePlaces.filter(p => {
    if (state.nearbyCategory !== 'all' && p.category !== state.nearbyCategory) return false;
    return true;
  });

  return `
    <div style="margin-bottom:16px;">
      <h2 style="font-size:1.25rem; font-weight:800;">Nearby Safe Places & Help</h2>
      <p style="font-size:0.75rem; color:var(--text-muted);">
        Verified 24/7 Police stations, Emergency Hospitals & Crisis Havens.
      </p>
    </div>

    <!-- Category Filter Tabs -->
    <div style="display:flex; gap:6px; overflow-x:auto; padding-bottom:8px; margin-bottom:12px;">
      <button class="btn btn-sm ${state.nearbyCategory === 'all' ? 'btn-primary' : 'btn-secondary'}" onclick="state.nearbyCategory='all'; renderApp();">
        All
      </button>
      <button class="btn btn-sm ${state.nearbyCategory === 'police' ? 'btn-primary' : 'btn-secondary'}" onclick="state.nearbyCategory='police'; renderApp();">
        🚓 Police
      </button>
      <button class="btn btn-sm ${state.nearbyCategory === 'hospital' ? 'btn-primary' : 'btn-secondary'}" onclick="state.nearbyCategory='hospital'; renderApp();">
        🏥 Hospital
      </button>
      <button class="btn btn-sm ${state.nearbyCategory === 'safe_place' ? 'btn-primary' : 'btn-secondary'}" onclick="state.nearbyCategory='safe_place'; renderApp();">
        🛡️ Haven
      </button>
      <button class="btn btn-sm ${state.nearbyCategory === 'fire_station' ? 'btn-primary' : 'btn-secondary'}" onclick="state.nearbyCategory='fire_station'; renderApp();">
        🚒 Fire
      </button>
    </div>

    <div style="display:flex; flex-direction:column; gap:10px;">
      ${filteredPlaces.map(p => `
        <div class="card" style="margin-bottom:0;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:6px;">
            <strong style="font-size:0.95rem; color:var(--text-main);">${p.name}</strong>
            <span class="status-pill gps-active" style="font-size:0.68rem;">
              ${p.distanceMiles ? `${p.distanceMiles} mi away` : 'Nearby'}
            </span>
          </div>
          <p style="font-size:0.78rem; color:var(--text-muted); margin-bottom:8px;">
            📍 ${p.address}
          </p>
          <div style="display:flex; gap:8px; margin-top:8px;">
            <a href="tel:${p.phone.split('/')[0].trim()}" class="btn btn-primary btn-sm" style="text-decoration:none;">
              ${ICONS.phone} Call Station
            </a>
            <a href="https://maps.google.com/?q=${p.latitude},${p.longitude}" target="_blank" class="btn btn-secondary btn-sm" style="text-decoration:none;">
              ${ICONS.navigation} Directions
            </a>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

// 7. USER PROFILE & SETTINGS
function renderProfileView() {
  const u = state.user;
  return `
    <div style="margin-bottom:16px;">
      <h2 style="font-size:1.25rem; font-weight:800;">Profile & Privacy Controls</h2>
      <p style="font-size:0.75rem; color:var(--text-muted);">
        Manage account security and location privacy preferences.
      </p>
    </div>

    <div class="card">
      <div style="display:flex; align-items:center; gap:14px; margin-bottom:16px;">
        <img 
          src="${u && u.profilePhoto ? u.profilePhoto : 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120'}" 
          alt="Avatar" 
          style="width:60px; height:60px; border-radius:50%; object-fit:cover; border:3px solid var(--primary);"
        />
        <div>
          <h3 style="font-size:1.1rem; font-weight:800;">${u ? u.name : 'Sarah Jenkins'}</h3>
          <p style="font-size:0.75rem; color:var(--text-muted);">${u ? u.email : 'sarah@example.com'}</p>
          <p style="font-size:0.75rem; color:var(--text-muted);">${u ? u.phone : '+1 (555) 234-5678'}</p>
        </div>
      </div>

      <div style="border-top:1px solid #e2e8f0; padding-top:12px; display:flex; flex-direction:column; gap:12px;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div>
            <div style="font-size:0.85rem; font-weight:700;">Location Sharing Master Switch</div>
            <div style="font-size:0.72rem; color:var(--text-muted);">Allow real-time GPS coordinates during Safe Journey & SOS</div>
          </div>
          <input type="checkbox" checked style="width:20px; height:20px; accent-color:var(--primary);" />
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div>
            <div style="font-size:0.85rem; font-weight:700;">Public Incident Anonymity</div>
            <div style="font-size:0.72rem; color:var(--text-muted);">Redact personal identifiers and blur map markers</div>
          </div>
          <input type="checkbox" checked style="width:20px; height:20px; accent-color:var(--primary);" />
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div>
            <div style="font-size:0.85rem; font-weight:700;">Test & Hackathon Demo Mode</div>
            <div style="font-size:0.72rem; color:var(--text-muted);">Enable sandbox simulated triggers for demonstration</div>
          </div>
          <input type="checkbox" ${state.testMode ? 'checked' : ''} onchange="toggleTestMode(this.checked)" style="width:20px; height:20px; accent-color:var(--secondary);" />
        </div>
      </div>
    </div>

    <!-- Data & History Shortcuts -->
    <div class="card">
      <div class="card-title" style="margin-bottom:10px;">Safety History & Data</div>
      <div style="display:flex; flex-direction:column; gap:8px;">
        <button class="btn btn-secondary btn-sm" onclick="state.activeTab='my-reports'; renderApp();">
          ${ICONS.fileText} My Submitted Incident Reports
        </button>
        <button class="btn btn-secondary btn-sm" onclick="exportUserData()">
          ${ICONS.share} Download My Safety Data (JSON)
        </button>
      </div>
    </div>

    <!-- Account Actions -->
    <div style="display:flex; flex-direction:column; gap:8px; margin-top:16px;">
      <button class="btn btn-secondary" onclick="logout()">
        ${ICONS.lock} Sign Out
      </button>
      <button class="btn btn-danger btn-sm" onclick="deleteAccountPermanent()">
        ${ICONS.trash} Delete Account & Wipe Records
      </button>
    </div>
  `;
}

function toggleTestMode(checked) {
  state.testMode = checked;
  localStorage.setItem('safeher_test_mode', checked ? 'true' : 'false');
  showToast(checked ? '⚡ Test Mode Enabled' : 'Test Mode Disabled', 'toast-info');
  renderApp();
}

function exportUserData() {
  const exportBlob = new Blob([JSON.stringify({
    user: state.user,
    contacts: state.contacts,
    incidents: state.myReports,
    exportedAt: new Date().toISOString()
  }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(exportBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `safeher-user-data-${Date.now()}.json`;
  a.click();
  showToast('Data exported successfully!', 'toast-success');
}

async function deleteAccountPermanent() {
  if (!confirm('⚠️ WARNING: This will permanently delete your account, saved guardians, and all safety history. Continue?')) {
    return;
  }
  try {
    await apiCall('/api/auth/account', 'DELETE');
    showToast('Account deleted permanently.', 'toast-warning');
    logout();
  } catch (err) {
    showToast('Error deleting account: ' + err.message, 'toast-danger');
  }
}

// 8. MY SUBMITTED INCIDENTS VIEW
function renderMyReportsView() {
  return `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
      <div>
        <h2 style="font-size:1.25rem; font-weight:800;">My Reported Incidents</h2>
        <p style="font-size:0.75rem; color:var(--text-muted);">
          Track verification and resolution status.
        </p>
      </div>
      <button class="btn btn-primary btn-sm" onclick="state.activeTab='reports'; renderApp();">
        ${ICONS.plus} New Report
      </button>
    </div>

    <div style="display:flex; flex-direction:column; gap:10px;">
      ${state.myReports.length === 0 ? `
        <div class="card" style="text-align:center; padding:24px;">
          <p style="font-size:0.85rem; color:var(--text-muted);">You have not submitted any incident reports yet.</p>
        </div>
      ` : ''}

      ${state.myReports.map(inc => `
        <div class="card" style="margin-bottom:0;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:6px;">
            <div>
              <strong style="font-size:0.95rem; color:var(--text-main);">${inc.type}</strong>
              <div style="font-size:0.72rem; color:var(--text-light);">Ticket: #${inc.id}</div>
            </div>
            <span class="status-pill gps-active" style="font-size:0.7rem;">
              ${inc.status}
            </span>
          </div>
          <p style="font-size:0.8rem; color:var(--text-muted); margin-bottom:8px;">
            ${inc.description}
          </p>
          <div style="display:flex; justify-content:space-between; font-size:0.72rem; color:var(--text-light);">
            <span>📍 ${inc.address}</span>
            <span>${new Date(inc.created_at).toLocaleString()}</span>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

// --- NOTIFICATION CENTER DRAWER ---
function openNotificationDrawer() {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.id = 'notif-drawer';
  backdrop.innerHTML = `
    <div class="modal-content">
      <div class="modal-header">
        <h3 class="modal-title">Notifications (${state.notifications.length})</h3>
        <button class="modal-close-btn" onclick="document.getElementById('notif-drawer').remove()">${ICONS.x}</button>
      </div>

      <div style="display:flex; justify-content:flex-end; margin-bottom:10px;">
        <button class="btn btn-secondary btn-sm" onclick="markAllNotifsRead()">
          ${ICONS.check} Mark All Read
        </button>
      </div>

      <div style="display:flex; flex-direction:column; gap:8px;">
        ${state.notifications.length === 0 ? '<p style="font-size:0.85rem; color:var(--text-muted); text-align:center;">No notifications yet.</p>' : ''}
        ${state.notifications.map(n => `
          <div style="padding:10px; border-radius:12px; background:${n.is_read ? '#f8fafc' : '#fee2e2'}; border:1px solid ${n.is_read ? '#e2e8f0' : '#fca5a5'};">
            <div style="display:flex; justify-content:space-between; align-items:flex-start;">
              <strong style="font-size:0.85rem; color:var(--text-main);">${n.title}</strong>
              <span style="font-size:0.65rem; color:var(--text-muted);">${new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
            <p style="font-size:0.75rem; color:var(--text-muted); margin-top:3px;">
              ${n.message}
            </p>
          </div>
        `).join('')}
      </div>
    </div>
  `;
  document.body.appendChild(backdrop);
}

async function markAllNotifsRead() {
  try {
    await apiCall('/api/notifications/mark-all-read', 'POST');
    state.unreadNotifs = 0;
    state.notifications.forEach(n => n.is_read = 1);
    document.getElementById('notif-drawer').remove();
    renderApp();
  } catch (e) {}
}

// --- TEST MODE MODAL ---
function openTestModeModal() {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.id = 'test-modal';
  backdrop.innerHTML = `
    <div class="modal-content">
      <div class="modal-header">
        <h3 class="modal-title">⚡ Hackathon Demo Controller</h3>
        <button class="modal-close-btn" onclick="document.getElementById('test-modal').remove()">${ICONS.x}</button>
      </div>
      <p style="font-size:0.78rem; color:var(--text-muted); margin-bottom:14px;">
        Trigger test simulations without triggering real external telecommunications.
      </p>

      <div style="display:flex; flex-direction:column; gap:10px;">
        <button class="btn btn-danger btn-sm" onclick="document.getElementById('test-modal').remove(); executeSosTrigger();">
          🚨 Simulate Full SOS Broadcast
        </button>
        <button class="btn btn-secondary btn-sm" onclick="apiCall('/api/test/simulate-timeout','POST').then(()=>showToast('[TEST] Journey timeout injected!','toast-warning')); document.getElementById('test-modal').remove();">
          ⚠️ Simulate Journey Timeout Warning
        </button>
        <button class="btn btn-secondary btn-sm" onclick="apiCall('/api/test/simulate-alert','POST').then(()=>showToast('[TEST] Local advisory sent!','toast-info')); document.getElementById('test-modal').remove();">
          🛡️ Inject Local Proximity Alert
        </button>
        <button class="btn btn-secondary btn-sm" onclick="toggleVoiceActivation(); document.getElementById('test-modal').remove();">
          🎙️ Test Voice Recognition
        </button>
      </div>
    </div>
  `;
  document.body.appendChild(backdrop);
}

// --- AUTHENTICATION VIEWS (Login / Register) ---
let isRegisterMode = false;

function renderAuthView(container) {
  container.innerHTML = `
    <div style="padding:28px 20px; display:flex; flex-direction:column; justify-content:center; min-height:100vh;">
      <div style="text-align:center; margin-bottom:28px;">
        <div style="width:64px; height:64px; border-radius:50%; background:var(--primary-light); color:var(--primary); display:inline-flex; align-items:center; justify-content:center; margin-bottom:12px;">
          ${ICONS.shield}
        </div>
        <h1 style="font-size:1.6rem; font-weight:900; color:var(--text-main); letter-spacing:-0.02em;">SafeHer Guard</h1>
        <p style="font-size:0.82rem; color:var(--text-muted); margin-top:4px;">
          Real-Time Personal Safety & Emergency Response Network
        </p>
      </div>

      <div class="card" style="padding:22px;">
        <div style="display:flex; border-bottom:1px solid #e2e8f0; margin-bottom:18px;">
          <button class="btn btn-sm" style="flex:1; border-radius:0; border-bottom:2px solid ${!isRegisterMode ? 'var(--primary)' : 'transparent'}; background:none; color:${!isRegisterMode ? 'var(--primary)' : 'var(--text-muted)'}; font-weight:700;" onclick="isRegisterMode=false; renderApp();">
            Sign In
          </button>
          <button class="btn btn-sm" style="flex:1; border-radius:0; border-bottom:2px solid ${isRegisterMode ? 'var(--primary)' : 'transparent'}; background:none; color:${isRegisterMode ? 'var(--primary)' : 'var(--text-muted)'}; font-weight:700;" onclick="isRegisterMode=true; renderApp();">
            Create Account
          </button>
        </div>

        ${!isRegisterMode ? `
          <!-- LOGIN FORM -->
          <form onsubmit="event.preventDefault(); handleLogin();">
            <div class="form-group">
              <label class="form-label">Email Address</label>
              <input type="email" id="login-email" class="form-input" placeholder="sarah@example.com" value="sarah@example.com" required />
            </div>
            <div class="form-group">
              <label class="form-label">Password</label>
              <input type="password" id="login-password" class="form-input" placeholder="••••••••" value="SafePass123!" required />
            </div>
            <button type="submit" class="btn btn-primary" style="margin-top:6px;">
              Sign In to SafeHer
            </button>
          </form>

          <div style="margin-top:14px; text-align:center;">
            <button class="btn btn-secondary btn-sm" style="width:100%;" onclick="quickDemoLogin()">
              🚀 1-Click Demo Login (Sarah)
            </button>
          </div>
        ` : `
          <!-- REGISTRATION FORM -->
          <form onsubmit="event.preventDefault(); handleRegister();">
            <div class="form-group">
              <label class="form-label">Full Name *</label>
              <input type="text" id="reg-name" class="form-input" placeholder="e.g. Sarah Jenkins" required />
            </div>
            <div class="form-group">
              <label class="form-label">Phone Number *</label>
              <input type="tel" id="reg-phone" class="form-input" placeholder="+1 (555) 234-5678" required />
            </div>
            <div class="form-group">
              <label class="form-label">Email Address *</label>
              <input type="email" id="reg-email" class="form-input" placeholder="sarah@example.com" required />
            </div>
            <div class="form-group">
              <label class="form-label">Password * (Min 6 chars)</label>
              <input type="password" id="reg-password" class="form-input" placeholder="••••••••" required />
            </div>
            <div class="form-group">
              <label class="form-label">Confirm Password *</label>
              <input type="password" id="reg-confirm" class="form-input" placeholder="••••••••" required />
            </div>
            <button type="submit" class="btn btn-primary" style="margin-top:6px;">
              Complete Registration
            </button>
          </form>
        `}
      </div>

      <div style="text-align:center; font-size:0.72rem; color:var(--text-light); margin-top:16px;">
        🔒 256-bit Encrypted Safety Data & Privacy Controlled
      </div>
    </div>
  `;
}

async function handleLogin() {
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;

  try {
    const res = await apiCall('/api/auth/login', 'POST', { email, password });
    state.token = res.token;
    state.user = res.user;
    localStorage.setItem('safeher_token', res.token);
    showToast(`Welcome back, ${res.user.name}!`, 'toast-success');
    await loadInitialData();
    renderApp();
  } catch (err) {
    showToast(err.message, 'toast-danger');
  }
}

async function quickDemoLogin() {
  document.getElementById('login-email').value = 'sarah@example.com';
  document.getElementById('login-password').value = 'SafePass123!';
  handleLogin();
}

async function handleRegister() {
  const name = document.getElementById('reg-name').value;
  const phone = document.getElementById('reg-phone').value;
  const email = document.getElementById('reg-email').value;
  const password = document.getElementById('reg-password').value;
  const confirmPassword = document.getElementById('reg-confirm').value;

  if (password !== confirmPassword) {
    return showToast('Passwords do not match.', 'toast-danger');
  }

  try {
    const res = await apiCall('/api/auth/register', 'POST', { name, phone, email, password, confirmPassword });
    state.token = res.token;
    state.user = res.user;
    localStorage.setItem('safeher_token', res.token);
    showToast('Registration successful! Setup complete.', 'toast-success');
    await loadInitialData();
    renderApp();
  } catch (err) {
    showToast(err.message, 'toast-danger');
  }
}

// --- BOOTSTRAP APPLICATION ---
window.addEventListener('DOMContentLoaded', async () => {
  initGeolocation();
  if (state.token) {
    await loadInitialData();
  }
  renderApp();
});
