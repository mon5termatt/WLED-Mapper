import { CameraManager } from './camera.js';
import { detectLedInFrame } from './detector.js';
import { buildWledLedMap, computeBounds, suggestGridDimensions } from './mapper.js';
import {
  clientToNormalizedSnapshot,
  getSurroundingMappedLeds,
  hitTestMatrixCell,
  hitTestSnapshotLed,
  indexToHsl,
  renderCameraOverlay,
  renderMatrixPreview,
  renderReviewSnapshot,
} from './preview.js';

// ======================== DOM References ========================
const $ = (id) => document.getElementById(id);

const els = {
  stepBtns: Array.from(document.querySelectorAll('.step-btn')),
  views: {
    devices: $('view-devices'),
    scan: $('view-scan'),
    review: $('view-review'),
  },
  navUnfoundBadge: $('navUnfoundBadge'),
  activeDevicePill: $('activeDevicePill'),
  btnOpenBackups: $('btnOpenBackups'),
  btnPhoneConnect: $('btnPhoneConnect'),
  toastStack: $('toastStack'),
  gitDebugBadge: $('gitDebugBadge'),

  // Devices view
  manualAddForm: $('manualAddForm'),
  manualHostInput: $('manualHostInput'),
  btnRefreshWorking: $('btnRefreshWorking'),
  workingDevicesList: $('workingDevicesList'),
  btnDiscoverMdns: $('btnDiscoverMdns'),
  btnDiscoverSubnet: $('btnDiscoverSubnet'),
  discoveryStatus: $('discoveryStatus'),
  discoveredDevicesList: $('discoveredDevicesList'),
  savedScansList: $('savedScansList'),
  btnMergeSelectedScans: $('btnMergeSelectedScans'),
  mergeLayoutSelect: $('mergeLayoutSelect'),
  mergeHint: $('mergeHint'),

  // Scan view
  remoteCameraBar: $('remoteCameraBar'),
  remoteBarText: $('remoteBarText'),
  btnUseRemoteCamera: $('btnUseRemoteCamera'),
  btnDisconnectRemote: $('btnDisconnectRemote'),
  btnToggleCamera: $('btnToggleCamera'),
  btnShareRemoteCamera: $('btnShareRemoteCamera'),
  cameraSelect: $('cameraSelect'),
  btnLockCamera: $('btnLockCamera'),
  btnToggleRoi: $('btnToggleRoi'),
  btnClearRoi: $('btnClearRoi'),
  cameraContainer: $('cameraContainer'),
  cameraVideo: $('cameraVideo'),
  remoteCameraFeed: $('remoteCameraFeed'),
  cameraOverlay: $('cameraOverlay'),
  cameraPlaceholder: $('cameraPlaceholder'),
  placeholderRemoteAction: $('placeholderRemoteAction'),
  btnPlaceholderConnectRemote: $('btnPlaceholderConnectRemote'),
  scanStateBadge: $('scanStateBadge'),
  liveMetricPill: $('liveMetricPill'),
  progressLabel: $('progressLabel'),
  progressPercent: $('progressPercent'),
  progressBarTrack: $('progressBarTrack'),
  progressBarFill: $('progressBarFill'),
  statCurrentLed: $('statCurrentLed'),
  statFoundCount: $('statFoundCount'),
  statUnfoundCount: $('statUnfoundCount'),
  statEta: $('statEta'),
  rescanBanner: $('rescanBanner'),
  rescanCountLabel: $('rescanCountLabel'),
  btnCancelRescanMode: $('btnCancelRescanMode'),
  btnStartScan: $('btnStartScan'),
  btnPauseScan: $('btnPauseScan'),
  btnStopScan: $('btnStopScan'),
  btnGoToReview: $('btnGoToReview'),

  scanDeviceSubtitle: $('scanDeviceSubtitle'),
  btnReloadWledStatus: $('btnReloadWledStatus'),
  scanNoDeviceWarning: $('scanNoDeviceWarning'),
  scanSegmentSection: $('scanSegmentSection'),
  wledTotalLedsLabel: $('wledTotalLedsLabel'),
  segmentSelect: $('segmentSelect'),
  scanSideSelect: $('scanSideSelect'),
  scanSideCustomWrap: $('scanSideCustomWrap'),
  scanSideCustomInput: $('scanSideCustomInput'),
  scopeLedCountLabel: $('scopeLedCountLabel'),
  stuckLedmapWarning: $('stuckLedmapWarning'),
  stuckLedmapText: $('stuckLedmapText'),
  btnScanReset1d: $('btnScanReset1d'),
  btnScanOpenBackups: $('btnScanOpenBackups'),
  existingLedmapNotice: $('existingLedmapNotice'),

  btnAimAllOn: $('btnAimAllOn'),
  btnAimAllOff: $('btnAimAllOff'),
  btnAimRestore: $('btnAimRestore'),
  testLedIndex: $('testLedIndex'),
  btnTestDetect: $('btnTestDetect'),
  testDetectResult: $('testDetectResult'),

  thresholdSlider: $('thresholdSlider'),
  thresholdVal: $('thresholdVal'),
  settleSlider: $('settleSlider'),
  settleVal: $('settleVal'),
  brightnessSlider: $('brightnessSlider'),
  brightnessVal: $('brightnessVal'),
  protocolSelect: $('protocolSelect'),
  ledColorSelect: $('ledColorSelect'),
  periodicDarkCheckbox: $('periodicDarkCheckbox'),

  // Review view
  reviewEmptyState: $('reviewEmptyState'),
  btnJumpToScan: $('btnJumpToScan'),
  reviewWorkspace: $('reviewWorkspace'),
  reviewLayout: document.querySelector('#view-review .review-layout'),
  revTotalScanned: $('revTotalScanned'),
  revFoundCount: $('revFoundCount'),
  revUnfoundCount: $('revUnfoundCount'),
  revCoveragePct: $('revCoveragePct'),
  btnSaveScan: $('btnSaveScan'),
  btnDownloadSnapshot: $('btnDownloadSnapshot'),
  btnReviewBackups: $('btnReviewBackups'),
  btnReviewRestore: $('btnReviewRestore'),
  reviewSideSelect: $('reviewSideSelect'),
  reviewSideCustomWrap: $('reviewSideCustomWrap'),
  reviewSideCustomInput: $('reviewSideCustomInput'),
  scanFlipXCheckbox: $('scanFlipXCheckbox'),
  scanFlipYCheckbox: $('scanFlipYCheckbox'),
  reviewScopeLabel: $('reviewScopeLabel'),
  snapshotStatusLabel: $('snapshotStatusLabel'),
  mergePanelAdjust: $('mergePanelAdjust'),
  mergePanelAdjustList: $('mergePanelAdjustList'),
  btnTheaterMode: $('btnTheaterMode'),
  btnPopoutMatrix: $('btnPopoutMatrix'),

  unfoundHeaderCount: $('unfoundHeaderCount'),
  btnManualPlace: $('btnManualPlace'),
  btnEstimateAllUnfound: $('btnEstimateAllUnfound'),
  btnLightAllUnfound: $('btnLightAllUnfound'),
  btnLightCompare: $('btnLightCompare'),
  btnLightOff: $('btnLightOff'),
  btnRescanUnfound: $('btnRescanUnfound'),
  manualPlaceBanner: $('manualPlaceBanner'),
  manualPlaceHint: $('manualPlaceHint'),
  showSurroundingCheckbox: $('showSurroundingCheckbox'),
  btnCancelManualPlace: $('btnCancelManualPlace'),
  confirmMoveBanner: $('confirmMoveBanner'),
  confirmMoveTitle: $('confirmMoveTitle'),
  confirmMoveHint: $('confirmMoveHint'),
  btnConfirmMove: $('btnConfirmMove'),
  btnCancelConfirmMove: $('btnCancelConfirmMove'),
  unfoundStepperBar: $('unfoundStepperBar'),
  btnPrevUnfound: $('btnPrevUnfound'),
  btnNextUnfound: $('btnNextUnfound'),
  activeUnfoundLabel: $('activeUnfoundLabel'),
  blinkSelectedCheckbox: $('blinkSelectedCheckbox'),
  unfoundLedGrid: $('unfoundLedGrid'),
  previewStage: document.querySelector('#view-review .preview-stage'),

  foundHeaderCount: $('foundHeaderCount'),
  foundSortSelect: $('foundSortSelect'),
  foundLedList: $('foundLedList'),

  matrixHoverInfo: $('matrixHoverInfo'),
  interactModeHint: $('interactModeHint'),
  btnShowMatrix: $('btnShowMatrix'),
  btnShowSnapshot: $('btnShowSnapshot'),
  btnInteractIlluminate: $('btnInteractIlluminate'),
  btnInteractMove: $('btnInteractMove'),
  matrixCanvas: $('matrixCanvas'),
  snapshotCanvas: $('snapshotCanvas'),
  matrixStatsText: $('matrixStatsText'),
  matrixCollisionBadge: $('matrixCollisionBadge'),

  mapNameInput: $('mapNameInput'),
  gridWidthInput: $('gridWidthInput'),
  gridHeightInput: $('gridHeightInput'),
  btnAutoFitGrid: $('btnAutoFitGrid'),
  preserveAspectCheckbox: $('preserveAspectCheckbox'),
  flipXCheckbox: $('flipXCheckbox'),
  flipYCheckbox: $('flipYCheckbox'),
  gridOverflowWarning: $('gridOverflowWarning'),
  btnTest2dWave: $('btnTest2dWave'),

  uploadFilenameSelect: $('uploadFilenameSelect'),
  deployTargetSelect: $('deployTargetSelect'),
  deployTargetCustomWrap: $('deployTargetCustomWrap'),
  deployTargetCustomInput: $('deployTargetCustomInput'),
  deployTargetHint: $('deployTargetHint'),
  configure2dCheckbox: $('configure2dCheckbox'),
  rebootAfterUploadCheckbox: $('rebootAfterUploadCheckbox'),
  activateAfterUploadCheckbox: $('activateAfterUploadCheckbox'),
  autoBackupBeforeUploadCheckbox: $('autoBackupBeforeUploadCheckbox'),
  deployStatusBox: $('deployStatusBox'),
  btnUploadWled: $('btnUploadWled'),
  btnDownloadJson: $('btnDownloadJson'),
  btnInspectJson: $('btnInspectJson'),
  hintDimensions: $('hintDimensions'),

  // Dialogs
  phoneDialog: $('phoneDialog'),
  phoneUrlList: $('phoneUrlList'),
  jsonDialog: $('jsonDialog'),
  jsonStatsSummary: $('jsonStatsSummary'),
  rawJsonOutput: $('rawJsonOutput'),
  btnCopyJson: $('btnCopyJson'),
  backupDialog: $('backupDialog'),
  backupNoDeviceAlert: $('backupNoDeviceAlert'),
  backupManagerContent: $('backupManagerContent'),
  backupDeviceName: $('backupDeviceName'),
  backupDeviceDetail: $('backupDeviceDetail'),
  btnBackupRefreshDevice: $('btnBackupRefreshDevice'),
  btnResetTo1d: $('btnResetTo1d'),
  createBackupForm: $('createBackupForm'),
  backupLabelInput: $('backupLabelInput'),
  btnCreateBackup: $('btnCreateBackup'),
  restorePresetsCheckbox: $('restorePresetsCheckbox'),
  backupActionStatus: $('backupActionStatus'),
  backupList: $('backupList'),
};

// ======================== App State ========================
const TAB_CLIENT_ID =
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `tab_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

const camera = new CameraManager(els.cameraVideo);

const state = {
  activeTab: 'devices',
  workingDevices: [],
  discoveredDevices: [],
  savedScans: [],

  selectedDevice: null, // entry from workingDevices
  wledStatus: null,     // live /api/wled/status payload
  savedWledState: null, // snapshot before scan/aiming so we can restore WLED

  // Camera & ROI
  cameraLocked: false,
  roiDrawingMode: false,
  roi: null,            // { x, y, w, h } normalized [0..1]
  heatmap: null,
  activeMarker: null,

  // Remote Phone Camera <-> Desktop Control
  remote: {
    sharingAsCamera: false,
    cameraSse: null,
    controllerSse: null,
    watchers: 0,
    frameTimer: null,
    frameInFlight: false,
    availableCameras: [],
    controlledCameraId: null,
    controlledCamera: null,
    imgLoading: false,
    pendingFrameSeq: null,
    settingsSyncTimer: null,
  },

  // Scanning state
  isScanning: false,
  isPaused: false,
  abortScan: false,
  rescanQueue: null,    // null = full scan, Array<{physicalIndex, relIdx}> = rescan only unfound

  // Scan results
  scanMeta: null,       // { deviceName, host, scopeLabel, segmentId, scanAll, segStart, segLen, totalLeds, frameAspect, scannedAt }
  scanResults: [],      // Array<{ physicalIndex, relIdx, found, x, y, peakDelta, snr, noiseFloor, blobPixels }>
  snapshotDataUrl: null,
  snapshotUrl: null, // /api/scans/<id>/snapshot when loaded from disk
  snapshotImage: null,
  currentScanId: null,

  // Review & 2D Map state
  reviewPreviewMode: 'matrix', // 'matrix' | 'snapshot'
  previewInteractMode: 'illuminate', // 'illuminate' | 'move'
  litPhysicalIndex: null,
  unfoundCursor: -1,
  blinkTimer: null,
  blinkOn: false,
  uiPulsePhase: 1,
  uiPulseRaf: null,
  uiPulseStartedAt: 0,
  waveRunning: false,
  waveLiveColors: null,
  builtMap: null,

  // Manual place on Camera View for occluded / repositioned LEDs
  manualPlaceMode: false,
  placePhysicalIndex: null, // LED currently armed for click-to-place
  placeCursorNorm: null,
  showSurroundingWhilePlacing: true,
  // First tap selects a mapped LED; Confirm is required before the next tap moves it
  pendingMovePhysicalIndex: null,

  // Full-bleed wide matrix preview (readable cells on large maps)
  theaterMode: false,
  matrixPopout: null,
};

// ======================== Helpers ========================
async function api(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function toast(message, type = 'info', durationMs = 3800) {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  els.toastStack.appendChild(el);
  setTimeout(() => el.remove(), durationMs);
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '—';
  const s = Math.round(seconds);
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return mins > 0 ? `${mins}m ${String(rem).padStart(2, '0')}s` : `${rem}s`;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function getSelectedScanScope() {
  if (!state.wledStatus) return null;
  const val = els.segmentSelect.value;
  const totalLeds = state.wledStatus.ledCount || 0;
  if (val === 'all') {
    return {
      scanAll: true,
      segmentId: 0,
      segStart: 0,
      segLen: totalLeds,
      totalLeds,
      label: `Full Output (0–${Math.max(0, totalLeds - 1)} · ${totalLeds} LEDs)`,
    };
  }
  const segId = Number(val);
  const seg = (state.wledStatus.segments || []).find((s) => s.id === segId) || state.wledStatus.segments?.[0];
  if (!seg) {
    return {
      scanAll: true,
      segmentId: 0,
      segStart: 0,
      segLen: totalLeds,
      totalLeds,
      label: `Full Output (${totalLeds} LEDs)`,
    };
  }
  return {
    scanAll: false,
    segmentId: seg.id,
    segStart: seg.start,
    segLen: seg.len,
    totalLeds,
    label: `${seg.name} (#${seg.id}: ${seg.start}–${seg.start + seg.len - 1} · ${seg.len} LEDs)`,
  };
}

function getScanColorRgb() {
  return els.ledColorSelect.value.split(',').map((n) => Number(n));
}

function getFoundLeds() {
  return state.scanResults.filter((r) => r.found && r.x != null && r.y != null);
}

function getUnfoundLeds() {
  return state.scanResults.filter((r) => !r.found);
}

// ======================== Navigation ========================
function switchTab(tabName) {
  if (state.isScanning && tabName !== 'scan') {
    toast('Pause or stop the active scan before switching tabs.', 'warn');
    return;
  }
  stopBlink();
  stopWaveTest();

  state.activeTab = tabName;
  for (const btn of els.stepBtns) {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  }
  for (const [key, view] of Object.entries(els.views)) {
    view.classList.toggle('active', key === tabName);
  }

  if (tabName === 'scan') {
    redrawCameraOverlay();
  } else if (tabName === 'review') {
    renderReviewTab();
  }
}

els.stepBtns.forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});
els.btnJumpToScan.addEventListener('click', () => switchTab('scan'));
els.btnGoToReview.addEventListener('click', () => switchTab('review'));

// ======================== Devices & Discovery ========================
async function loadWorkingDevices() {
  try {
    const { devices } = await api('/api/devices');
    state.workingDevices = devices || [];
    renderWorkingDevices();
    renderDiscoveredDevices();
  } catch (err) {
    toast(err.message, 'err');
  }
}

async function loadCachedDiscovery() {
  try {
    const { devices } = await api('/api/discover');
    state.discoveredDevices = devices || [];
    renderDiscoveredDevices();
  } catch {
    // ignore
  }
}

async function runDiscovery(subnetScan = false) {
  els.btnDiscoverMdns.disabled = true;
  els.btnDiscoverSubnet.disabled = true;
  els.discoveryStatus.hidden = false;
  els.discoveryStatus.textContent = subnetScan
    ? 'Scanning mDNS + probing /24 LAN subnet for WLED controllers (takes ~4 seconds)…'
    : 'Listening for WLED mDNS broadcasts (_wled._tcp)…';

  try {
    const { devices } = await api('/api/discover', {
      method: 'POST',
      body: JSON.stringify({ subnetScan }),
    });
    state.discoveredDevices = devices || [];
    renderDiscoveredDevices();
    els.discoveryStatus.textContent =
      state.discoveredDevices.length > 0
        ? `Found ${state.discoveredDevices.length} WLED device(s) on your network.`
        : 'No WLED devices responded. Try "Deep LAN Sweep" or enter the WLED IP address manually.';
  } catch (err) {
    els.discoveryStatus.textContent = `Discovery error: ${err.message}`;
    toast(err.message, 'err');
  } finally {
    els.btnDiscoverMdns.disabled = false;
    els.btnDiscoverSubnet.disabled = false;
  }
}

async function addDeviceToWorkingList(host) {
  const clean = String(host || '').trim();
  if (!clean) return;
  try {
    const { device, status } = await api('/api/devices', {
      method: 'POST',
      body: JSON.stringify({ host: clean }),
    });
    toast(`Added "${device.name}" (${status.ledCount} LEDs)`, 'ok');
    await loadWorkingDevices();
    await selectWorkingDevice(device, status);
  } catch (err) {
    toast(`Could not add ${clean}: ${err.message}`, 'err');
  }
}

async function removeWorkingDevice(id) {
  try {
    const { devices } = await api(`/api/devices/${encodeURIComponent(id)}`, { method: 'DELETE' });
    state.workingDevices = devices || [];
    if (state.selectedDevice && (state.selectedDevice.id === id || state.selectedDevice.host === id)) {
      state.selectedDevice = null;
      state.wledStatus = null;
      updateActiveDeviceUI();
    }
    renderWorkingDevices();
    renderDiscoveredDevices();
    toast('Removed device from working list.', 'info');
  } catch (err) {
    toast(err.message, 'err');
  }
}

async function selectWorkingDevice(device, preloadedStatus = null) {
  state.selectedDevice = device;
  renderWorkingDevices();

  if (preloadedStatus) {
    state.wledStatus = preloadedStatus;
    updateActiveDeviceUI();
    // Fetch existing ledmap list in background
    refreshSelectedWledStatus(true);
    return;
  }
  await refreshSelectedWledStatus(false);
}

async function refreshSelectedWledStatus(silent = false) {
  if (!state.selectedDevice) return;
  try {
    const status = await api(`/api/wled/status?host=${encodeURIComponent(state.selectedDevice.host)}`);
    state.wledStatus = status;
    updateActiveDeviceUI();
    if (!silent) {
      toast(`Connected to ${status.name} (${status.ledCount} LEDs)`, 'ok');
    }
  } catch (err) {
    if (!silent) {
      toast(`Could not reach ${state.selectedDevice.name}: ${err.message}`, 'err');
    }
  }
}

function updateActiveDeviceUI() {
  const dev = state.selectedDevice;
  const st = state.wledStatus;

  if (!dev || !st) {
    els.activeDevicePill.textContent = 'No device selected';
    els.activeDevicePill.classList.add('empty');
    els.scanDeviceSubtitle.textContent = 'No device selected';
    els.scanNoDeviceWarning.hidden = false;
    els.scanSegmentSection.hidden = true;
    return;
  }

  const modeLabel = st.is2d && st.matrix ? `2D Matrix (${st.matrix.w}×${st.matrix.h})` : '1D Strip';
  els.activeDevicePill.textContent = `${st.name} · ${st.ip} · ${st.ledCount} LEDs · ${st.is2d ? '2D' : '1D'}`;
  els.activeDevicePill.classList.remove('empty');
  els.scanDeviceSubtitle.textContent = `${st.name} (${st.ip}) · WLED ${st.ver} (${st.arch})`;
  els.scanNoDeviceWarning.hidden = true;
  els.scanSegmentSection.hidden = false;
  els.wledTotalLedsLabel.textContent = `${st.ledCount} LEDs · ${modeLabel}`;

  // Populate segment selector from live WLED state
  const prevVal = els.segmentSelect.value;
  els.segmentSelect.innerHTML = '';

  const segs = st.segments || [];
  for (const seg of segs) {
    const opt = document.createElement('option');
    opt.value = String(seg.id);
    const activeTag = seg.id === st.activeSegmentId ? ' [Current]' : '';
    const rangeStr = `${seg.start}–${seg.start + seg.len - 1}`;
    opt.textContent = `${seg.name}${activeTag} · ${seg.len} LEDs (${rangeStr})`;
    els.segmentSelect.appendChild(opt);
  }

  const allOpt = document.createElement('option');
  allOpt.value = 'all';
  allOpt.textContent = `All LEDs on controller · ${st.ledCount} LEDs (0–${Math.max(0, st.ledCount - 1)})`;
  els.segmentSelect.appendChild(allOpt);

  if (prevVal && Array.from(els.segmentSelect.options).some((o) => o.value === prevVal)) {
    els.segmentSelect.value = prevVal;
  } else if (segs.length > 0) {
    els.segmentSelect.value = String(st.activeSegmentId ?? segs[0].id);
  } else {
    els.segmentSelect.value = 'all';
  }

  updateScopeSummary();

  // Notify if ledmaps or 2D mode are currently active (which prevents unmapped LEDs from lighting during a scan!)
  const existing = st.existingLedMaps || [];
  const hasLedmap = existing.length > 0;
  if (hasLedmap || st.is2d) {
    els.stuckLedmapWarning.hidden = false;
    const reasons = [];
    if (hasLedmap) reasons.push(`active map file (${existing.map(escapeHtml).join(', ')})`);
    if (st.is2d && st.matrix) reasons.push(`2D Matrix mode (${st.matrix.w}×${st.matrix.h})`);
    els.stuckLedmapText.innerHTML =
      `<strong>Note before scanning:</strong> This WLED controller has ${reasons.join(' and ')}. ` +
      `While a ledmap is loaded, omitted LEDs will NOT light up during a re-scan. Reset to 1D first to scan all ${st.ledCount} LEDs.`;
  } else {
    els.stuckLedmapWarning.hidden = true;
  }

  if (existing.length > 0) {
    els.existingLedmapNotice.hidden = false;
    els.existingLedmapNotice.innerHTML =
      `Files on WLED: <code>${existing.map(escapeHtml).join(', ')}</code>` +
      (st.ledmap ? ` (Active slot: #${st.ledmap})` : '');
  } else {
    els.existingLedmapNotice.hidden = true;
  }

  // Update upload filename labels with "(exists)" tag
  for (const opt of els.uploadFilenameSelect.options) {
    const base = opt.value;
    const exists = existing.includes(base);
    const slotLabel = base === 'ledmap.json' ? 'Default / Slot 0' : `Slot ${base.replace(/\D/g, '')}`;
    opt.textContent = `${base} (${slotLabel})${exists ? ' — overwrite' : ''}`;
  }
}

function updateScopeSummary() {
  const scope = getSelectedScanScope();
  if (!scope) return;
  els.scopeLedCountLabel.textContent = `${scope.segLen} LEDs (Physical ${scope.segStart}–${scope.segStart + Math.max(0, scope.segLen - 1)})`;
  els.testLedIndex.max = Math.max(0, scope.segLen - 1);
  if (Number(els.testLedIndex.value) >= scope.segLen) {
    els.testLedIndex.value = '0';
  }
}

function renderWorkingDevices() {
  if (state.workingDevices.length === 0) {
    els.workingDevicesList.innerHTML =
      '<div class="empty-state">No WLED devices in your working list yet. Discover devices on your network or add an IP above.</div>';
    refreshDeployTargetSelect();
    return;
  }

  els.workingDevicesList.innerHTML = '';
  for (const dev of state.workingDevices) {
    const isSelected = state.selectedDevice && (state.selectedDevice.id === dev.id || state.selectedDevice.host === dev.host);
    const row = document.createElement('div');
    row.className = `device-item${isSelected ? ' selected' : ''}`;
    row.innerHTML = `
      <div class="device-meta">
        <div class="device-name">
          <span>${escapeHtml(dev.name)}</span>
          ${isSelected ? '<span class="badge badge-ok">Active</span>' : ''}
        </div>
        <div class="device-sub">${escapeHtml(dev.ip || dev.host)} · ${dev.ledCount != null ? `${dev.ledCount} LEDs` : 'Unknown LEDs'}${dev.ver ? ` · v${escapeHtml(dev.ver)}` : ''}</div>
      </div>
      <div class="btn-group">
        <button type="button" class="btn btn-primary btn-sm" data-action="scan">${isSelected ? 'Open Scanner' : 'Select & Scan'}</button>
        <button type="button" class="btn btn-ghost btn-xs" data-action="remove" title="Remove from working list">Remove</button>
      </div>
    `;
    row.querySelector('[data-action="scan"]').addEventListener('click', async () => {
      await selectWorkingDevice(dev);
      if (state.wledStatus) {
        switchTab('scan');
      }
    });
    row.querySelector('[data-action="remove"]').addEventListener('click', () => removeWorkingDevice(dev.id));
    els.workingDevicesList.appendChild(row);
  }
  refreshDeployTargetSelect();
}

function renderDiscoveredDevices() {
  if (state.discoveredDevices.length === 0) {
    els.discoveredDevicesList.innerHTML =
      '<div class="empty-state">Click <strong>Scan Network</strong> to discover WLED controllers on your Wi-Fi.</div>';
    return;
  }

  const workingKeys = new Set(
    state.workingDevices.flatMap((d) => [d.mac, d.ip, d.host].filter(Boolean))
  );

  els.discoveredDevicesList.innerHTML = '';
  for (const dev of state.discoveredDevices) {
    const alreadyAdded = workingKeys.has(dev.mac) || workingKeys.has(dev.ip);
    const row = document.createElement('div');
    row.className = 'device-item';
    row.innerHTML = `
      <div class="device-meta">
        <div class="device-name">
          <span>${escapeHtml(dev.name)}</span>
          <span class="badge badge-ok">${escapeHtml(dev.source || 'lan')}</span>
        </div>
        <div class="device-sub">${escapeHtml(dev.ip)} · ${dev.ledCount} LEDs · v${escapeHtml(dev.ver)}</div>
      </div>
      <div class="btn-group">
        <button type="button" class="btn ${alreadyAdded ? 'btn-secondary' : 'btn-primary'} btn-sm" data-action="add">
          ${alreadyAdded ? 'Added ✓' : 'Add to Working List'}
        </button>
      </div>
    `;
    row.querySelector('[data-action="add"]').addEventListener('click', () => {
      addDeviceToWorkingList(dev.ip || dev.host);
    });
    els.discoveredDevicesList.appendChild(row);
  }
}

// Saved Scans
async function loadSavedScans() {
  try {
    const { scans } = await api('/api/scans');
    state.savedScans = scans || [];
    renderSavedScans();
  } catch {
    // ignore
  }
}

function getSideLabelFromControls(selectEl, customInputEl) {
  if (!selectEl) return '';
  const val = selectEl.value;
  if (val === 'custom') return (customInputEl?.value || '').trim();
  return val || '';
}

function syncSideCustomVisibility(selectEl, wrapEl) {
  if (!selectEl || !wrapEl) return;
  wrapEl.hidden = selectEl.value !== 'custom';
}

function applySideToSelect(selectEl, customInputEl, wrapEl, side) {
  if (!selectEl) return;
  const value = String(side || '');
  const known = Array.from(selectEl.options).some((o) => o.value === value && value !== 'custom');
  if (!value) {
    selectEl.value = '';
  } else if (known) {
    selectEl.value = value;
  } else {
    selectEl.value = 'custom';
    if (customInputEl) customInputEl.value = value;
  }
  syncSideCustomVisibility(selectEl, wrapEl);
}

function updateMergeSelectedButton() {
  if (!els.btnMergeSelectedScans) return;
  const selected = Array.from(
    els.savedScansList.querySelectorAll('input[data-merge-id]:checked')
  ).map((el) => el.getAttribute('data-merge-id'));
  els.btnMergeSelectedScans.disabled = selected.length < 2;
  const layout = els.mergeLayoutSelect?.value || 'side-by-side';
  if (els.mergeHint) {
    if (selected.length < 2) {
      els.mergeHint.textContent =
        'Select 2+ scans. Set Flip X/Y per row, then merge — Left|Right packs into a double-width map.';
    } else if (layout === 'side-by-side') {
      els.mergeHint.textContent = `${selected.length} selected · side-by-side → ~${selected.length}× width map`;
    } else if (layout === 'stacked') {
      els.mergeHint.textContent = `${selected.length} selected · stacked → ~${selected.length}× height map`;
    } else {
      els.mergeHint.textContent = `${selected.length} selected · overlay (same camera frame)`;
    }
  }
}

function resolveMergePanelIndex(side, index, count) {
  const s = String(side || '').toLowerCase();
  if (s.includes('left') || s === 'output 1' || s.includes('driver')) return 0;
  if (s.includes('right') || s === 'output 2' || s.includes('passenger')) return Math.max(1, count - 1);
  if (s.includes('front')) return 0;
  if (s.includes('rear') || s.includes('back')) return Math.max(1, count - 1);
  return index;
}

/**
 * Flip a scan's normalized coords, then pack into a left/right (or stacked) panel slot.
 */
function transformLedForMerge(led, { flipX, flipY, panelIndex, panelCount, layout }) {
  const out = { ...led };
  if (!led.found || led.x == null || led.y == null) return out;

  let x = Number(led.x);
  let y = Number(led.y);
  if (flipX) x = 1 - x;
  if (flipY) y = 1 - y;

  const n = Math.max(1, panelCount);
  const i = Math.max(0, Math.min(n - 1, panelIndex));
  if (layout === 'side-by-side' && n > 1) {
    x = (i + x) / n;
  } else if (layout === 'stacked' && n > 1) {
    y = (i + y) / n;
  }

  out.x = Math.max(0, Math.min(1, x));
  out.y = Math.max(0, Math.min(1, y));
  out.mergePanel = i;
  out.mergeFlipX = Boolean(flipX);
  out.mergeFlipY = Boolean(flipY);
  return out;
}

function getMergePanelCount() {
  const panels = state.scanMeta?.mergePanels;
  if (Array.isArray(panels) && panels.length > 1) return panels.length;
  const fromLeds = state.scanResults.reduce((max, r) => {
    const p = Number(r.mergePanel);
    return Number.isFinite(p) ? Math.max(max, p + 1) : max;
  }, 0);
  return Math.max(1, fromLeds);
}

function getMergeLayout() {
  return state.scanMeta?.mergeLayout || 'side-by-side';
}

/** Unpack a merged LED into 0–1 coords local to its panel. */
function unpackMergePanelLocal(led) {
  const n = getMergePanelCount();
  const i = Math.max(0, Math.min(n - 1, Number(led.mergePanel) || 0));
  const layout = getMergeLayout();
  let lx = Number(led.x);
  let ly = Number(led.y);
  if (!Number.isFinite(lx) || !Number.isFinite(ly)) return null;
  if (layout === 'side-by-side' && n > 1) lx = lx * n - i;
  else if (layout === 'stacked' && n > 1) ly = ly * n - i;
  return { lx, ly, i, n, layout };
}

function packMergePanelLocal(panelIndex, lx, ly) {
  const n = getMergePanelCount();
  const i = Math.max(0, Math.min(n - 1, panelIndex));
  const layout = getMergeLayout();
  let x = Math.max(0, Math.min(1, lx));
  let y = Math.max(0, Math.min(1, ly));
  if (layout === 'side-by-side' && n > 1) x = (i + x) / n;
  else if (layout === 'stacked' && n > 1) y = (i + y) / n;
  return {
    x: Math.max(0, Math.min(1, x)),
    y: Math.max(0, Math.min(1, y)),
  };
}

function ensureMergePanelMeta(panelIndex) {
  if (!state.scanMeta) state.scanMeta = {};
  if (!Array.isArray(state.scanMeta.mergePanels)) state.scanMeta.mergePanels = [];
  while (state.scanMeta.mergePanels.length <= panelIndex) {
    const idx = state.scanMeta.mergePanels.length;
    state.scanMeta.mergePanels.push({
      id: null,
      side: `Panel ${idx + 1}`,
      flipX: false,
      flipY: false,
      panelIndex: idx,
      nudgeX: 0,
      nudgeY: 0,
    });
  }
  const panel = state.scanMeta.mergePanels[panelIndex];
  if (typeof panel.nudgeX !== 'number') panel.nudgeX = 0;
  if (typeof panel.nudgeY !== 'number') panel.nudgeY = 0;
  panel.panelIndex = panelIndex;
  return panel;
}

function panelLocalCellSteps(panelIndex) {
  const width = Math.max(1, Number(els.gridWidthInput?.value) || 16);
  const height = Math.max(1, Number(els.gridHeightInput?.value) || 24);
  const n = getMergePanelCount();
  const layout = getMergeLayout();
  let cols = width;
  let rows = height;
  if (layout === 'side-by-side' && n > 1) cols = Math.max(1, Math.round(width / n));
  else if (layout === 'stacked' && n > 1) rows = Math.max(1, Math.round(height / n));
  return { stepX: 1 / cols, stepY: 1 / rows, cols, rows };
}

/**
 * Nudge every LED in a merge panel by whole grid cells (local to that panel).
 */
function nudgeMergePanel(panelIndex, dxCells, dyCells) {
  const panel = ensureMergePanelMeta(panelIndex);
  const { stepX, stepY } = panelLocalCellSteps(panelIndex);
  let moved = 0;
  for (const led of state.scanResults) {
    if (!led.found || led.x == null || led.y == null) continue;
    if ((Number(led.mergePanel) || 0) !== panelIndex) continue;
    const local = unpackMergePanelLocal(led);
    if (!local) continue;
    const packed = packMergePanelLocal(
      panelIndex,
      local.lx + dxCells * stepX,
      local.ly + dyCells * stepY
    );
    led.x = packed.x;
    led.y = packed.y;
    moved += 1;
  }
  panel.nudgeX = (panel.nudgeX || 0) + dxCells;
  panel.nudgeY = (panel.nudgeY || 0) + dyCells;
  return moved;
}

/**
 * Flip every LED in a merge panel on X or Y (local to that panel).
 */
function flipMergePanel(panelIndex, axis) {
  const panel = ensureMergePanelMeta(panelIndex);
  let moved = 0;
  for (const led of state.scanResults) {
    if (!led.found || led.x == null || led.y == null) continue;
    if ((Number(led.mergePanel) || 0) !== panelIndex) continue;
    const local = unpackMergePanelLocal(led);
    if (!local) continue;
    let { lx, ly } = local;
    if (axis === 'x') lx = 1 - lx;
    if (axis === 'y') ly = 1 - ly;
    const packed = packMergePanelLocal(panelIndex, lx, ly);
    led.x = packed.x;
    led.y = packed.y;
    if (axis === 'x') led.mergeFlipX = !led.mergeFlipX;
    if (axis === 'y') led.mergeFlipY = !led.mergeFlipY;
    moved += 1;
  }
  if (axis === 'x') panel.flipX = !panel.flipX;
  if (axis === 'y') panel.flipY = !panel.flipY;
  return moved;
}

function renderMergePanelAdjustUI() {
  if (!els.mergePanelAdjust || !els.mergePanelAdjustList) return;
  const panels = state.scanMeta?.mergePanels;
  const hasPanels =
    Array.isArray(panels) &&
    panels.length > 1 &&
    state.scanResults.some((r) => r.mergePanel != null);

  els.mergePanelAdjust.hidden = !hasPanels;
  if (!hasPanels) {
    els.mergePanelAdjustList.innerHTML = '';
    return;
  }

  els.mergePanelAdjustList.innerHTML = '';
  panels.forEach((panel, idx) => {
    ensureMergePanelMeta(idx);
    const p = state.scanMeta.mergePanels[idx];
    const count = state.scanResults.filter((r) => (Number(r.mergePanel) || 0) === idx && r.found).length;
    const row = document.createElement('div');
    row.className = 'merge-panel-row';
    row.innerHTML = `
      <div class="merge-panel-row-label">
        <strong>${escapeHtml(p.side || `Panel ${idx + 1}`)}</strong>
        <span class="merge-panel-row-meta">${count} LEDs · nudge ${p.nudgeX || 0},${p.nudgeY || 0} cells</span>
      </div>
      <div class="merge-panel-row-actions">
        <button type="button" class="btn btn-ghost btn-xs" data-panel-action="nudge" data-panel="${idx}" data-dx="0" data-dy="-1" title="Shift up 1 cell">↑</button>
        <button type="button" class="btn btn-ghost btn-xs" data-panel-action="nudge" data-panel="${idx}" data-dx="0" data-dy="1" title="Shift down 1 cell">↓</button>
        <button type="button" class="btn btn-ghost btn-xs" data-panel-action="nudge" data-panel="${idx}" data-dx="-1" data-dy="0" title="Shift left 1 cell">←</button>
        <button type="button" class="btn btn-ghost btn-xs" data-panel-action="nudge" data-panel="${idx}" data-dx="1" data-dy="0" title="Shift right 1 cell">→</button>
        <button type="button" class="btn btn-secondary btn-xs${p.flipX ? ' active' : ''}" data-panel-action="flip" data-panel="${idx}" data-axis="x" title="Flip this side horizontally">Flip X</button>
        <button type="button" class="btn btn-secondary btn-xs${p.flipY ? ' active' : ''}" data-panel-action="flip" data-panel="${idx}" data-axis="y" title="Flip this side vertically">Flip Y</button>
      </div>
    `;
    els.mergePanelAdjustList.appendChild(row);
  });
}

async function handleMergePanelAdjustClick(ev) {
  const btn = ev.target.closest('[data-panel-action]');
  if (!btn || !els.mergePanelAdjustList?.contains(btn)) return;
  const panelIndex = Number(btn.getAttribute('data-panel'));
  const action = btn.getAttribute('data-panel-action');
  if (!Number.isFinite(panelIndex)) return;

  let moved = 0;
  if (action === 'nudge') {
    const dx = Number(btn.getAttribute('data-dx')) || 0;
    const dy = Number(btn.getAttribute('data-dy')) || 0;
    moved = nudgeMergePanel(panelIndex, dx, dy);
  } else if (action === 'flip') {
    const axis = btn.getAttribute('data-axis') === 'y' ? 'y' : 'x';
    moved = flipMergePanel(panelIndex, axis);
  } else {
    return;
  }

  const panel = state.scanMeta?.mergePanels?.[panelIndex];
  const label = panel?.side || `Panel ${panelIndex + 1}`;
  rebuildMapAndRender();
  renderMergePanelAdjustUI();
  toast(
    action === 'flip'
      ? `${label}: Flip ${String(btn.getAttribute('data-axis')).toUpperCase()} (${moved} LEDs)`
      : `${label}: nudged (${moved} LEDs)`,
    'ok',
    1800
  );
  await saveCurrentScanSession({ quiet: true, auto: true });
}

function renderSavedScans() {
  if (state.savedScans.length === 0) {
    els.savedScansList.innerHTML =
      '<div class="empty-state">No saved scans yet. Complete a scan and click Save Session to keep it here.</div>';
    if (els.btnMergeSelectedScans) els.btnMergeSelectedScans.disabled = true;
    return;
  }
  els.savedScansList.innerHTML = '';
  for (const scan of state.savedScans) {
    const foundCnt = (scan.results || []).filter((r) => r.found).length;
    const totalCnt = (scan.results || []).length;
    const when = scan.savedAt ? new Date(scan.savedAt).toLocaleString() : '';
    const photoBadge = scan.hasSnapshot || scan.snapshotUrl
      ? '<span class="badge badge-ok">Photo</span>'
      : '<span class="badge badge-warn">No photo</span>';
    const side = scan.meta?.side || '';
    const sideBadge = side ? `<span class="badge badge-ok">${escapeHtml(side)}</span>` : '';
    const scope = scan.meta?.scopeLabel || (scan.meta?.scanAll ? 'All LEDs' : `Seg ${scan.meta?.segmentId ?? '?'}`);
    const flipX = Boolean(scan.meta?.scanFlipX);
    const flipY = Boolean(scan.meta?.scanFlipY);
    const row = document.createElement('div');
    row.className = 'device-item device-item-merge';
    row.innerHTML = `
      <label class="checkbox-row compact" style="margin:0;" title="Select for merge">
        <input type="checkbox" data-merge-id="${escapeHtml(scan.id)}">
      </label>
      <div class="device-meta">
        <div class="device-name">${escapeHtml(scan.mapName || scan.meta?.deviceName || 'Saved Scan')} ${sideBadge} ${photoBadge}</div>
        <div class="device-sub">${escapeHtml(scan.meta?.host || '')} · ${escapeHtml(scope)} · ${foundCnt}/${totalCnt} visible · ${escapeHtml(when)}</div>
        <div class="merge-flip-row">
          <label class="checkbox-row compact"><input type="checkbox" data-flip-x="${escapeHtml(scan.id)}" ${flipX ? 'checked' : ''}><span>Flip X</span></label>
          <label class="checkbox-row compact"><input type="checkbox" data-flip-y="${escapeHtml(scan.id)}" ${flipY ? 'checked' : ''}><span>Flip Y</span></label>
        </div>
      </div>
      <div class="btn-group">
        <button type="button" class="btn btn-primary btn-sm" data-action="load">Load</button>
        <button type="button" class="btn btn-ghost btn-xs" data-action="delete">Delete</button>
      </div>
    `;
    row.querySelector('input[data-merge-id]').addEventListener('change', updateMergeSelectedButton);
    row.querySelector('[data-action="load"]').addEventListener('click', () => loadScanSessionIntoState(scan));
    row.querySelector('[data-action="delete"]').addEventListener('click', async () => {
      await api(`/api/scans/${encodeURIComponent(scan.id)}`, { method: 'DELETE' });
      await loadSavedScans();
      toast('Deleted saved scan.', 'info');
    });
    els.savedScansList.appendChild(row);
  }
  updateMergeSelectedButton();
}

/**
 * Combine multiple segment/side scans into one session.
 * Applies per-scan Flip X/Y, then packs panels side-by-side (double width) by default.
 */
async function mergeSelectedScanSessions() {
  const ids = Array.from(els.savedScansList.querySelectorAll('input[data-merge-id]:checked')).map(
    (el) => el.getAttribute('data-merge-id')
  );
  if (ids.length < 2) {
    toast('Select at least two saved scans to merge.', 'info');
    return;
  }

  const layout = els.mergeLayoutSelect?.value || 'side-by-side';
  const fullScans = [];
  for (const id of ids) {
    try {
      const payload = await api(`/api/scans/${encodeURIComponent(id)}`);
      if (payload?.scan) fullScans.push(payload.scan);
    } catch (err) {
      toast(`Could not load scan ${id}: ${err.message}`, 'err');
      return;
    }
  }

  const hosts = new Set(fullScans.map((s) => s.meta?.host).filter(Boolean));
  if (hosts.size > 1) {
    toast('Merge only works for scans from the same WLED controller/host.', 'warn', 4500);
    return;
  }

  // Stable panel order: Left/Output1 first, Right/Output2 last, else checkbox order
  const ordered = [...fullScans].sort((a, b) => {
    const ia = resolveMergePanelIndex(a.meta?.side, ids.indexOf(a.id), fullScans.length);
    const ib = resolveMergePanelIndex(b.meta?.side, ids.indexOf(b.id), fullScans.length);
    return ia - ib || ids.indexOf(a.id) - ids.indexOf(b.id);
  });
  const panelCount = ordered.length;

  const byPhys = new Map();
  let totalLeds = 0;
  const sides = [];
  const scopeParts = [];
  const panelMeta = [];
  let host = null;
  let deviceName = null;
  let baseAspect = 1;
  let snapshotDataUrl = null;
  let snapshotUrl = null;

  ordered.forEach((scan, panelIndex) => {
    const flipX = Boolean(
      els.savedScansList.querySelector(`input[data-flip-x="${scan.id}"]`)?.checked ??
        scan.meta?.scanFlipX
    );
    const flipY = Boolean(
      els.savedScansList.querySelector(`input[data-flip-y="${scan.id}"]`)?.checked ??
        scan.meta?.scanFlipY
    );

    host = host || scan.meta?.host || null;
    deviceName = deviceName || scan.meta?.deviceName || scan.mapName || null;
    baseAspect = scan.meta?.frameAspect || baseAspect;
    totalLeds = Math.max(
      totalLeds,
      Number(scan.meta?.totalLeds) || 0,
      ...(scan.results || []).map((r) => Number(r.physicalIndex) + 1)
    );
    if (scan.meta?.side) sides.push(scan.meta.side);
    if (scan.meta?.scopeLabel) scopeParts.push(scan.meta.scopeLabel);
    panelMeta.push({
      id: scan.id,
      side: scan.meta?.side || `Panel ${panelIndex + 1}`,
      flipX,
      flipY,
      panelIndex,
      nudgeX: 0,
      nudgeY: 0,
    });
    if (!snapshotUrl && !snapshotDataUrl) {
      snapshotUrl = scan.snapshotUrl || null;
      snapshotDataUrl = scan.snapshotDataUrl || null;
    }

    for (const r of scan.results || []) {
      const transformed = transformLedForMerge(r, {
        flipX,
        flipY,
        panelIndex,
        panelCount,
        layout,
      });
      const prev = byPhys.get(r.physicalIndex);
      if (!prev) {
        byPhys.set(r.physicalIndex, transformed);
      } else if (transformed.found && !prev.found) {
        byPhys.set(r.physicalIndex, transformed);
      } else if (
        transformed.found &&
        prev.found &&
        (transformed.peakDelta || 0) > (prev.peakDelta || 0)
      ) {
        byPhys.set(r.physicalIndex, transformed);
      }
    }
  });

  const results = Array.from(byPhys.values()).sort((a, b) => a.physicalIndex - b.physicalIndex);
  const sideLabel = sides.length ? [...new Set(sides)].join('+') : 'Merged';
  const mapName = `${deviceName || 'WLED'} ${sideLabel}`.slice(0, 40);

  // Side-by-side ≈ N× wider content; stacked ≈ N× taller
  let frameAspect = baseAspect || 1;
  if (layout === 'side-by-side' && panelCount > 1) frameAspect = baseAspect * panelCount;
  else if (layout === 'stacked' && panelCount > 1) frameAspect = baseAspect / panelCount;

  state.currentScanId = null;
  state.scanResults = results;
  state.scanMeta = {
    deviceName: deviceName || 'WLED',
    host,
    scopeLabel: scopeParts.join(' + ') || 'Merged segments',
    segmentId: 0,
    scanAll: true,
    segStart: 0,
    segLen: totalLeds,
    totalLeds,
    frameAspect,
    scannedAt: new Date().toISOString(),
    side: sideLabel,
    mergedFrom: ids,
    mergeLayout: layout,
    mergePanels: panelMeta,
    scanFlipX: false,
    scanFlipY: false,
  };
  state.snapshotUrl = snapshotUrl;
  state.snapshotDataUrl = snapshotDataUrl || null;
  setSnapshotFromSource(getActiveSnapshotSrc());
  els.mapNameInput.value = mapName;
  // Per-scan flips already baked into coords — reset whole-map flips
  els.flipXCheckbox.checked = false;
  els.flipYCheckbox.checked = false;
  if (els.scanFlipXCheckbox) els.scanFlipXCheckbox.checked = false;
  if (els.scanFlipYCheckbox) els.scanFlipYCheckbox.checked = false;
  applySideToSelect(els.reviewSideSelect, els.reviewSideCustomInput, els.reviewSideCustomWrap, sideLabel);
  if (els.reviewScopeLabel) {
    els.reviewScopeLabel.textContent = `${state.scanMeta.scopeLabel} · ${layout}`;
  }

  autoFitGridDimensions();
  if (layout === 'side-by-side' && panelCount > 1) {
    const w = Number(els.gridWidthInput.value) || 16;
    els.gridWidthInput.value = Math.min(256, Math.max(w, Math.round(w * panelCount)));
    rebuildMapAndRender();
  } else if (layout === 'stacked' && panelCount > 1) {
    const h = Number(els.gridHeightInput.value) || 24;
    els.gridHeightInput.value = Math.min(256, Math.max(h, Math.round(h * panelCount)));
    rebuildMapAndRender();
  }

  updateNavBadge();
  updateSnapshotStatusUI();
  switchTab('review');
  setReviewPreviewMode('matrix');
  renderMergePanelAdjustUI();

  const foundCnt = getFoundLeds().length;
  toast(
    `Merged ${panelCount} scans (${layout}${layout === 'side-by-side' ? ', double-width' : ''}) → ${foundCnt} mapped LEDs.`,
    'ok',
    5500
  );
  await saveCurrentScanSession({ quiet: false, auto: false });
}

async function loadScanSessionIntoState(scan) {
  let full = scan;
  if (scan?.id) {
    try {
      const payload = await api(`/api/scans/${encodeURIComponent(scan.id)}`);
      if (payload?.scan) full = payload.scan;
    } catch {
      // Fall back to list payload
    }
  }

  state.currentScanId = full.id || null;
  state.scanMeta = full.meta || null;
  state.scanResults = Array.isArray(full.results) ? full.results : [];
  state.snapshotUrl = full.snapshotUrl || null;
  state.snapshotDataUrl = full.snapshotDataUrl || null;
  setSnapshotFromSource(getActiveSnapshotSrc());
  applySideToSelect(
    els.reviewSideSelect,
    els.reviewSideCustomInput,
    els.reviewSideCustomWrap,
    full.meta?.side || ''
  );
  if (els.scanFlipXCheckbox) els.scanFlipXCheckbox.checked = Boolean(full.meta?.scanFlipX);
  if (els.scanFlipYCheckbox) els.scanFlipYCheckbox.checked = Boolean(full.meta?.scanFlipY);
  if (els.reviewScopeLabel) {
    els.reviewScopeLabel.textContent = full.meta?.scopeLabel || '';
  }

  if (full.gridConfig) {
    els.mapNameInput.value = full.gridConfig.name || full.mapName || 'WLED 2D Map';
    els.gridWidthInput.value = full.gridConfig.width || 16;
    els.gridHeightInput.value = full.gridConfig.height || 24;
    els.preserveAspectCheckbox.checked = full.gridConfig.preserveAspect !== false;
    els.flipXCheckbox.checked = Boolean(full.gridConfig.flipX);
    els.flipYCheckbox.checked = Boolean(full.gridConfig.flipY);
  } else {
    autoFitGridDimensions();
  }

  // Offline placement does not require WLED; reconnect only when available
  if (full.meta?.host) {
    const match = state.workingDevices.find((d) => d.host === full.meta.host || d.ip === full.meta.host);
    if (match) {
      await selectWorkingDevice(match);
    }
  }
  updateNavBadge();
  updateSnapshotStatusUI();
  refreshDeployTargetSelect({ preferHost: full.meta?.host || state.selectedDevice?.host || null });
  switchTab('review');
  setReviewPreviewMode(getActiveSnapshotSrc() ? 'snapshot' : 'matrix');
  const photoNote = getActiveSnapshotSrc() ? ' with photo' : '';
  toast(
    `Loaded scan (${getFoundLeds().length} visible / ${getUnfoundLeds().length} unfound)${photoNote}.`,
    'ok'
  );
}

// ======================== Camera & ROI ========================
function syncViewportAspect() {
  if (els.cameraVideo.videoWidth && els.cameraVideo.videoHeight) {
    els.cameraContainer.style.aspectRatio = `${els.cameraVideo.videoWidth} / ${els.cameraVideo.videoHeight}`;
  }
}

function redrawCameraOverlay() {
  renderCameraOverlay(els.cameraOverlay, {
    roi: state.roi,
    heatmap: state.heatmap,
    foundLeds: getFoundLeds(),
    totalLeds: state.scanMeta?.segLen || getSelectedScanScope()?.segLen || 1,
    activeMarker: state.activeMarker,
    highlightPhysicalIndex: state.litPhysicalIndex,
    pulsePhase: state.uiPulsePhase,
  });
}

function isControllingRemote() {
  return Boolean(state.remote.controlledCameraId);
}

function hasActiveCameraSource() {
  return camera.isRunning || isControllingRemote();
}

/**
 * Captures a still from the local camera or the remote phone feed for offline placement.
 */
function captureScanSnapshotDataUrl(quality = 0.9) {
  const local = camera.captureSnapshotDataUrl(quality);
  if (local) return local;

  const feed = els.remoteCameraFeed;
  if (feed && !feed.hidden && feed.naturalWidth > 0) {
    try {
      const c = document.createElement('canvas');
      c.width = feed.naturalWidth;
      c.height = feed.naturalHeight;
      const ctx = c.getContext('2d');
      ctx.drawImage(feed, 0, 0);
      return c.toDataURL('image/jpeg', quality);
    } catch {
      return null;
    }
  }
  return null;
}

function setSnapshotFromSource(src) {
  state.snapshotImage = null;
  if (!src) {
    updateSnapshotStatusUI();
    return;
  }
  const img = new Image();
  img.onload = () => {
    state.snapshotImage = img;
    updateSnapshotStatusUI();
    if (state.activeTab === 'review') renderReviewCanvas();
  };
  img.onerror = () => {
    state.snapshotImage = null;
    updateSnapshotStatusUI();
  };
  img.src = src;
}

function getActiveSnapshotSrc() {
  return state.snapshotUrl || state.snapshotDataUrl || null;
}

function updateSnapshotStatusUI() {
  const hasPhoto = Boolean(state.snapshotImage || getActiveSnapshotSrc());
  if (els.btnDownloadSnapshot) {
    els.btnDownloadSnapshot.hidden = !hasPhoto;
  }
  if (!els.snapshotStatusLabel) return;
  if (hasPhoto) {
    els.snapshotStatusLabel.textContent = state.snapshotUrl
      ? 'Scan photo saved on server — load this session anytime to place LEDs offline on Camera View.'
      : 'Scan photo captured — Save Session stores it for offline placement.';
  } else {
    els.snapshotStatusLabel.textContent =
      'No scan photo yet — run a scan (with camera or remote phone) to capture one for offline placement.';
  }
}

function getEffectiveFrameAspect() {
  if (isControllingRemote() && state.remote.controlledCamera?.frameAspect) {
    return state.remote.controlledCamera.frameAspect;
  }
  return camera.frameAspect;
}

function renderHeatmapToDataUrl(delta, width, height, threshold) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(width, height);
  const data = img.data;
  for (let i = 0, p = 0; i < delta.length; i += 1, p += 4) {
    const v = delta[i];
    if (v < 8) {
      data[p + 3] = 0;
    } else if (v >= threshold) {
      data[p] = 34;
      data[p + 1] = 255;
      data[p + 2] = 136;
      data[p + 3] = Math.min(220, Math.round(80 + v * 0.7));
    } else {
      data[p] = 250;
      data[p + 1] = 160;
      data[p + 2] = 40;
      data[p + 3] = Math.min(150, Math.round(v * 3));
    }
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL('image/png');
}

async function startOrStopCamera() {
  if (camera.isRunning) {
    if (state.remote.sharingAsCamera) {
      await stopSharingRemoteCamera(true);
    }
    camera.stop();
    els.btnToggleCamera.textContent = 'Start Camera';
    els.cameraPlaceholder.hidden = isControllingRemote();
    state.heatmap = null;
    redrawCameraOverlay();
    return false;
  }

  if (isControllingRemote()) {
    disconnectRemoteCamera(true);
  }

  try {
    els.btnToggleCamera.disabled = true;
    const chosenId = els.cameraSelect.value || null;
    const info = await camera.start(chosenId);
    els.cameraVideo.hidden = false;
    els.remoteCameraFeed.hidden = true;
    els.cameraPlaceholder.hidden = true;
    els.btnToggleCamera.textContent = 'Stop Camera';
    syncViewportAspect();

    // Populate camera picker
    els.cameraSelect.innerHTML = '';
    info.devices.forEach((dev, i) => {
      const opt = document.createElement('option');
      opt.value = dev.deviceId;
      opt.textContent = dev.label || `Camera ${i + 1}`;
      if (dev.deviceId === info.deviceId) opt.selected = true;
      els.cameraSelect.appendChild(opt);
    });

    redrawCameraOverlay();
    toast(`Camera active (${info.width}×${info.height})`, 'ok');
    return true;
  } catch (err) {
    toast(err.message, 'err', 6000);
    return false;
  } finally {
    els.btnToggleCamera.disabled = false;
  }
}

// Interactive ROI drag on camera viewport (works for both local & remote phone camera!)
let roiDragStart = null;
els.cameraContainer.addEventListener('pointerdown', (e) => {
  if (!state.roiDrawingMode || !hasActiveCameraSource()) return;
  const rect = els.cameraContainer.getBoundingClientRect();
  const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
  roiDragStart = { x, y };
  els.cameraContainer.setPointerCapture(e.pointerId);
});

els.cameraContainer.addEventListener('pointermove', (e) => {
  if (!roiDragStart) return;
  const rect = els.cameraContainer.getBoundingClientRect();
  const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
  const rx = Math.min(roiDragStart.x, x);
  const ry = Math.min(roiDragStart.y, y);
  const rw = Math.abs(x - roiDragStart.x);
  const rh = Math.abs(y - roiDragStart.y);
  if (rw > 0.03 && rh > 0.03) {
    state.roi = { x: rx, y: ry, w: rw, h: rh };
    redrawCameraOverlay();
  }
});

els.cameraContainer.addEventListener('pointerup', () => {
  if (!roiDragStart) return;
  roiDragStart = null;
  state.roiDrawingMode = false;
  els.cameraContainer.classList.remove('roi-drawing');
  els.btnToggleRoi.classList.remove('btn-primary');
  els.btnToggleRoi.classList.add('btn-ghost');
  els.btnClearRoi.hidden = !state.roi;
  if (state.roi) {
    toast('Scan ROI applied. Only LEDs inside the dashed box will be detected.', 'ok');
    if (isControllingRemote()) {
      sendRemoteCommand('set-roi', { roi: state.roi }).catch(() => {});
    }
  }
});

// ======================== Pre-Scan Calibration ========================
async function ensurePreparedForControl() {
  if (!state.selectedDevice || !state.wledStatus) {
    throw new Error('Select a WLED device first.');
  }
  const scope = getSelectedScanScope();
  const brightness = Number(els.brightnessSlider.value);
  const protocol = els.protocolSelect.value;

  const prep = await api('/api/wled/prepare', {
    method: 'POST',
    body: JSON.stringify({
      host: state.selectedDevice.host,
      deviceId: state.selectedDevice.id || state.wledStatus.mac || state.selectedDevice.host,
      segmentId: scope.segmentId,
      scanAll: scope.scanAll,
      totalLeds: scope.totalLeds,
      brightness,
      protocol,
      autoBackup: true,
    }),
  });
  if (prep.originalBackup) {
    toast('Saved Original Pre-Map Backup to data/backups/ for safe rollback.', 'info', 4500);
  }
  if (!state.savedWledState && prep.savedState) {
    state.savedWledState = prep.savedState;
  }
  return scope;
}

async function restoreWledNow() {
  if (!state.selectedDevice) return;
  stopBlink();
  stopWaveTest();
  try {
    await api('/api/wled/restore', {
      method: 'POST',
      body: JSON.stringify({
        host: state.selectedDevice.host,
        savedState: state.savedWledState,
      }),
    });
    state.savedWledState = null;
    setSelectedLed(null);
    toast('Restored original WLED state.', 'ok');
  } catch (err) {
    toast(`Restore failed: ${err.message}`, 'err');
  }
}

async function runAimAll(turnOn) {
  try {
    const scope = await ensurePreparedForControl();
    const leds = turnOn
      ? Array.from({ length: scope.segLen }, (_, idx) => ({
          relIdx: idx,
          physicalIndex: scope.segStart + idx,
          color: [180, 180, 180],
        }))
      : [];

    await api('/api/wled/illuminate', {
      method: 'POST',
      body: JSON.stringify({
        host: state.selectedDevice.host,
        protocol: els.protocolSelect.value,
        segmentId: scope.segmentId,
        scanAll: scope.scanAll,
        segLen: scope.segLen,
        totalLeds: scope.totalLeds,
        brightness: Number(els.brightnessSlider.value),
        leds,
      }),
    });
    toast(turnOn ? 'All segment LEDs illuminated for camera framing.' : 'All LEDs turned off.', 'info');
  } catch (err) {
    toast(err.message, 'err');
  }
}

async function runTestSingleLedDetection(remoteCmd = null) {
  // Desktop controller path: forward test-detect to remote phone camera
  if (!remoteCmd && isControllingRemote()) {
    if (!state.selectedDevice || !state.wledStatus) {
      toast('Select a WLED device first.', 'warn');
      return;
    }
    const scope = getSelectedScanScope();
    const relIdx = Math.max(0, Math.min(scope.segLen - 1, Number(els.testLedIndex.value) || 0));
    els.btnTestDetect.disabled = true;
    els.testDetectResult.textContent = 'Running LED detection test on remote phone camera…';
    try {
      await sendRemoteCommand('test-detect', {
        host: state.selectedDevice.host,
        deviceId: state.selectedDevice.id || state.wledStatus.mac || state.selectedDevice.host,
        scope,
        relIdx,
        threshold: Number(els.thresholdSlider.value),
        settleMs: Number(els.settleSlider.value),
        brightness: Number(els.brightnessSlider.value),
        protocol: els.protocolSelect.value,
        color: getScanColorRgb(),
        roi: state.roi,
      });
    } catch (err) {
      els.btnTestDetect.disabled = false;
      els.testDetectResult.textContent = `Remote test failed: ${err.message}`;
      toast(err.message, 'err');
    }
    return;
  }

  if (!camera.isRunning) {
    toast('Start the camera first to test LED detection.', 'warn');
    if (remoteCmd) emitCameraEvent('test-detect-error', { error: 'Phone camera is not running.' });
    return;
  }

  const host = remoteCmd?.host || state.selectedDevice?.host;
  const deviceId = remoteCmd?.deviceId || state.selectedDevice?.id || state.wledStatus?.mac || host;
  const scope = remoteCmd?.scope || getSelectedScanScope();

  if (!host || !scope) {
    toast('Select a WLED device first.', 'warn');
    if (remoteCmd) emitCameraEvent('test-detect-error', { error: 'No WLED device or segment selected.' });
    return;
  }

  els.btnTestDetect.disabled = true;
  els.testDetectResult.textContent = 'Capturing dark baseline & testing LED…';

  try {
    const settleMs = remoteCmd?.settleMs ?? Number(els.settleSlider.value);
    const threshold = remoteCmd?.threshold ?? Number(els.thresholdSlider.value);
    const brightness = remoteCmd?.brightness ?? Number(els.brightnessSlider.value);
    const protocol = remoteCmd?.protocol || els.protocolSelect.value;
    const color = remoteCmd?.color || getScanColorRgb();
    const roi = remoteCmd ? (remoteCmd.roi ?? null) : state.roi;
    const relIdx = Math.max(0, Math.min(scope.segLen - 1, Number(remoteCmd?.relIdx ?? els.testLedIndex.value) || 0));
    const physicalIndex = scope.segStart + relIdx;

    // Prepare WLED cleanly
    const prep = await api('/api/wled/prepare', {
      method: 'POST',
      body: JSON.stringify({
        host,
        deviceId,
        segmentId: scope.segmentId,
        scanAll: scope.scanAll,
        totalLeds: scope.totalLeds,
        brightness,
        protocol,
        autoBackup: true,
      }),
    });
    if (!state.savedWledState && prep.savedState) {
      state.savedWledState = prep.savedState;
    }

    // Dark baseline
    await api('/api/wled/illuminate', {
      method: 'POST',
      body: JSON.stringify({
        host,
        protocol,
        segmentId: scope.segmentId,
        scanAll: scope.scanAll,
        segLen: scope.segLen,
        totalLeds: scope.totalLeds,
        brightness,
        leds: [],
      }),
    });
    await sleep(Math.max(180, settleMs));
    const darkFrame = await camera.captureAveragedBrightnessFrame(3, 35);

    // Light test LED
    await api('/api/wled/illuminate', {
      method: 'POST',
      body: JSON.stringify({
        host,
        protocol,
        segmentId: scope.segmentId,
        scanAll: scope.scanAll,
        segLen: scope.segLen,
        totalLeds: scope.totalLeds,
        brightness,
        leds: [{ relIdx, physicalIndex, color }],
      }),
    });
    await sleep(settleMs);
    const litFrame = await camera.captureAveragedBrightnessFrame(2, 30);

    const det = detectLedInFrame(litFrame.map, darkFrame.map, litFrame.width, litFrame.height, {
      threshold,
      roi,
      returnDelta: true,
    });

    state.heatmap = {
      delta: det.delta,
      width: litFrame.width,
      height: litFrame.height,
      threshold,
    };
    state.activeMarker = {
      x: det.found ? det.x : (det.pixelX != null ? det.pixelX / litFrame.width : null),
      y: det.found ? det.y : (det.pixelY != null ? det.pixelY / litFrame.height : null),
      found: det.found,
      label: `LED #${physicalIndex} (Δ${det.peakDelta})`,
    };
    redrawCameraOverlay();

    const resultHtml = det.found
      ? `<strong style="color:#86efac">DETECTED!</strong> LED #${physicalIndex} · Peak Δ: <code>${det.peakDelta}</code> (threshold ${threshold}) · Noise: <code>${det.noiseFloor}</code> · SNR: <code>${det.snr}x</code>`
      : `<strong style="color:#fda4af">NOT DETECTED</strong> LED #${physicalIndex} · Peak Δ: <code>${det.peakDelta}</code> (need ≥ ${threshold}) · Noise: <code>${det.noiseFloor}</code> · SNR: <code>${det.snr}x</code>. Check if LED is visible or lower threshold.`;
    els.testDetectResult.innerHTML = resultHtml;

    if (state.remote.sharingAsCamera) {
      const heatmapDataUrl = det.delta
        ? renderHeatmapToDataUrl(det.delta, litFrame.width, litFrame.height, threshold)
        : null;
      emitCameraEvent('test-detect-result', {
        physicalIndex,
        found: det.found,
        peakDelta: det.peakDelta,
        noiseFloor: det.noiseFloor,
        snr: det.snr,
        threshold,
        activeMarker: state.activeMarker,
        resultHtml,
        heatmapDataUrl,
      });
    }

    setTimeout(() => {
      if (!state.isScanning) {
        state.heatmap = null;
        redrawCameraOverlay();
      }
    }, 5500);
  } catch (err) {
    els.testDetectResult.textContent = `Test failed: ${err.message}`;
    toast(err.message, 'err');
    if (state.remote.sharingAsCamera) {
      emitCameraEvent('test-detect-error', { error: err.message });
    }
  } finally {
    els.btnTestDetect.disabled = false;
  }
}

// ======================== Main LED Scanning Loop ========================
function setScanUiRunning(running) {
  els.btnStartScan.hidden = running;
  els.btnPauseScan.hidden = !running;
  els.btnStopScan.hidden = !running;
  els.segmentSelect.disabled = running;
  els.protocolSelect.disabled = running;
  els.btnTestDetect.disabled = running;
  els.btnAimAllOn.disabled = running;
  els.btnAimAllOff.disabled = running;
}

function updateScanProgressUI(doneCount, totalCount, currentPhysicalIdx, foundCount, unfoundCount, startTimeMs, lastPeakDelta) {
  const pct = totalCount > 0 ? Math.min(100, Math.round((doneCount / totalCount) * 100)) : 0;
  els.progressPercent.textContent = `${pct}%`;
  els.progressBarFill.style.width = `${pct}%`;
  els.progressBarTrack.setAttribute('aria-valuenow', String(pct));

  els.statCurrentLed.textContent = currentPhysicalIdx != null ? `#${currentPhysicalIdx}` : '—';
  els.statFoundCount.textContent = String(foundCount);
  els.statUnfoundCount.textContent = String(unfoundCount);

  if (doneCount > 1 && startTimeMs) {
    const elapsedSec = (Date.now() - startTimeMs) / 1000;
    const rate = doneCount / Math.max(0.1, elapsedSec);
    const remainingSec = (totalCount - doneCount) / rate;
    els.statEta.textContent = formatDuration(remainingSec);
  } else {
    els.statEta.textContent = '…';
  }

  if (lastPeakDelta != null) {
    els.liveMetricPill.hidden = false;
    els.liveMetricPill.textContent = `Peak Δ: ${lastPeakDelta}`;
  }
}

async function startScan(remoteCmd = null) {
  // Desktop controller path: send start-scan command to remote phone camera
  if (!remoteCmd && isControllingRemote()) {
    if (!state.selectedDevice || !state.wledStatus) {
      toast('Select a WLED device on the Devices tab first.', 'warn');
      switchTab('devices');
      return;
    }
    const scope = getSelectedScanScope();
    if (!scope || scope.segLen <= 0) {
      toast('Selected WLED segment has 0 LEDs.', 'err');
      return;
    }

    stopBlink();
    stopWaveTest();

    const isRescan = Array.isArray(state.rescanQueue) && state.rescanQueue.length > 0;
    if (!isRescan) {
      state.scanResults = [];
      state.scanMeta = {
        deviceName: state.wledStatus.name,
        host: state.selectedDevice.host,
        scopeLabel: scope.label,
        segmentId: scope.segmentId,
        scanAll: scope.scanAll,
        segStart: scope.segStart,
        segLen: scope.segLen,
        totalLeds: scope.totalLeds,
        frameAspect: getEffectiveFrameAspect(),
        scannedAt: new Date().toISOString(),
      };
    }

    state.isScanning = true;
    state.isPaused = false;
    state.heatmap = null;
    state.activeMarker = null;
    setScanUiRunning(true);
    els.btnGoToReview.hidden = true;
    els.btnPauseScan.textContent = 'Pause';
    els.scanStateBadge.textContent = 'REMOTE STARTING…';
    els.scanStateBadge.className = 'hud-pill scanning';
    els.progressLabel.textContent = 'Starting scan on remote phone camera…';
    redrawCameraOverlay();

    try {
      await sendRemoteCommand('start-scan', {
        host: state.selectedDevice.host,
        deviceId: state.selectedDevice.id || state.wledStatus.mac || state.selectedDevice.host,
        deviceName: state.wledStatus.name,
        scope,
        settings: {
          threshold: Number(els.thresholdSlider.value),
          settleMs: Number(els.settleSlider.value),
          brightness: Number(els.brightnessSlider.value),
          protocol: els.protocolSelect.value,
          color: getScanColorRgb(),
          periodicDark: els.periodicDarkCheckbox.checked,
        },
        roi: state.roi,
        rescanQueue: isRescan ? [...state.rescanQueue] : null,
        existingResults: isRescan ? state.scanResults : null,
      });
    } catch (err) {
      state.isScanning = false;
      setScanUiRunning(false);
      els.scanStateBadge.textContent = 'ERROR';
      els.progressLabel.textContent = `Remote scan error: ${err.message}`;
      toast(`Could not start remote scan: ${err.message}`, 'err');
    }
    return;
  }

  // Local camera execution (or phone executing a remote command from desktop)
  const host = remoteCmd?.host || state.selectedDevice?.host;
  const deviceId = remoteCmd?.deviceId || state.selectedDevice?.id || state.wledStatus?.mac || host;
  const deviceName = remoteCmd?.deviceName || state.wledStatus?.name || host;
  const scope = remoteCmd?.scope || getSelectedScanScope();

  if (!host || !scope) {
    toast('Select a WLED device on the Devices tab first.', 'warn');
    if (remoteCmd) {
      emitCameraEvent('scan-error', { error: 'No WLED device or segment selected.' });
    } else {
      switchTab('devices');
    }
    return;
  }
  if (!camera.isRunning) {
    toast('Please start the camera and hold it steady before scanning.', 'warn');
    if (remoteCmd) emitCameraEvent('scan-error', { error: 'Phone camera is not running.' });
    return;
  }
  if (scope.segLen <= 0) {
    toast('Selected WLED segment has 0 LEDs.', 'err');
    if (remoteCmd) emitCameraEvent('scan-error', { error: 'Selected segment has 0 LEDs.' });
    return;
  }

  // Apply remote settings to local sliders so mid-scan live slider updates stay unified
  if (remoteCmd?.settings) {
    applySettingsLocally(remoteCmd.settings);
  }
  if (remoteCmd && 'roi' in remoteCmd) {
    state.roi = remoteCmd.roi;
    els.btnClearRoi.hidden = !state.roi;
  }

  stopBlink();
  stopWaveTest();

  const effectiveRescanQueue = remoteCmd ? remoteCmd.rescanQueue : state.rescanQueue;
  const isRescan = Array.isArray(effectiveRescanQueue) && effectiveRescanQueue.length > 0;
  const targets = isRescan
    ? [...effectiveRescanQueue]
    : Array.from({ length: scope.segLen }, (_, relIdx) => ({
        relIdx,
        physicalIndex: scope.segStart + relIdx,
      }));

  if (remoteCmd && isRescan && Array.isArray(remoteCmd.existingResults)) {
    state.scanResults = [...remoteCmd.existingResults];
  } else if (!isRescan) {
    state.scanResults = [];
  }

  if (!isRescan || !state.scanMeta) {
    const side = getSideLabelFromControls(els.scanSideSelect, els.scanSideCustomInput);
    state.scanMeta = {
      deviceName,
      host,
      scopeLabel: scope.label,
      segmentId: scope.segmentId,
      scanAll: scope.scanAll,
      segStart: scope.segStart,
      segLen: scope.segLen,
      totalLeds: scope.totalLeds,
      frameAspect: camera.frameAspect,
      scannedAt: new Date().toISOString(),
      side: side || '',
      scanFlipX: Boolean(els.scanFlipXCheckbox?.checked),
      scanFlipY: Boolean(els.scanFlipYCheckbox?.checked),
    };
    if (side) {
      els.mapNameInput.value = `${deviceName} ${side}`.slice(0, 38);
    }
    applySideToSelect(els.reviewSideSelect, els.reviewSideCustomInput, els.reviewSideCustomWrap, side);
  }

  state.isScanning = true;
  state.isPaused = false;
  state.abortScan = false;
  state.heatmap = null;
  state.activeMarker = null;

  setScanUiRunning(true);
  els.btnGoToReview.hidden = true;
  els.btnPauseScan.textContent = 'Pause';
  els.scanStateBadge.textContent = 'PREPARING WLED';
  els.scanStateBadge.className = 'hud-pill scanning';
  els.progressLabel.textContent = 'Preparing WLED controller & capturing dark baseline…';

  if (state.remote.sharingAsCamera) {
    emitCameraEvent('scan-status', {
      isScanning: true,
      isPaused: false,
      stateBadge: 'PREPARING WLED',
      progressLabel: 'Preparing WLED controller & capturing dark baseline…',
      scanMeta: state.scanMeta,
    });
  }

  await camera.acquireWakeLock();

  const protocol = els.protocolSelect.value;
  const brightness = Number(els.brightnessSlider.value);
  const periodicDark = els.periodicDarkCheckbox.checked;

  try {
    // 1. Prepare WLED (auto-saves Original backup if none exists + snapshots state + blanks LEDs)
    const prep = await api('/api/wled/prepare', {
      method: 'POST',
      body: JSON.stringify({
        host,
        deviceId,
        segmentId: scope.segmentId,
        scanAll: scope.scanAll,
        totalLeds: scope.totalLeds,
        brightness,
        protocol,
        autoBackup: true,
      }),
    });
    if (prep.originalBackup) {
      toast('Saved Original Pre-Map Backup to data/backups/.', 'info', 4000);
    }
    if (!state.savedWledState && prep.savedState) {
      state.savedWledState = prep.savedState;
    }

    await sleep(450);

    // Capture a high-quality still for offline / manual placement on Camera View
    if (!isRescan || !getActiveSnapshotSrc()) {
      const snap = captureScanSnapshotDataUrl(0.9);
      if (snap) {
        state.snapshotDataUrl = snap;
        state.snapshotUrl = null;
        setSnapshotFromSource(snap);
      }
    }

    // 2. Capture initial averaged dark baseline frame
    els.scanStateBadge.textContent = 'DARK BASELINE';
    if (state.remote.sharingAsCamera) {
      emitCameraEvent('scan-status', {
        isScanning: true,
        isPaused: false,
        stateBadge: 'DARK BASELINE',
        progressLabel: 'Capturing dark baseline frame…',
      });
    }
    let darkFrame = await camera.captureAveragedBrightnessFrame(4, 35);

    const startTimeMs = Date.now();
    let doneInPass = 0;

    // 3. Sequential one-LED-at-a-time scan loop
    for (let i = 0; i < targets.length; i += 1) {
      let sentPaused = false;
      while (state.isPaused && !state.abortScan) {
        els.scanStateBadge.textContent = 'PAUSED';
        els.scanStateBadge.className = 'hud-pill paused';
        if (state.remote.sharingAsCamera && !sentPaused) {
          sentPaused = true;
          emitCameraEvent('scan-status', { isScanning: true, isPaused: true, stateBadge: 'PAUSED' });
        }
        await sleep(120);
      }
      if (state.abortScan) break;

      const threshold = Number(els.thresholdSlider.value);
      const settleMs = Number(els.settleSlider.value);
      const liveBri = Number(els.brightnessSlider.value);
      const color = getScanColorRgb();

      if (periodicDark && i > 0 && i % 30 === 0) {
        els.scanStateBadge.textContent = 'REFRESHING BASELINE';
        if (state.remote.sharingAsCamera) {
          emitCameraEvent('scan-status', { isScanning: true, isPaused: false, stateBadge: 'REFRESHING BASELINE' });
        }
        await api('/api/wled/illuminate', {
          method: 'POST',
          body: JSON.stringify({
            host,
            protocol,
            segmentId: scope.segmentId,
            scanAll: scope.scanAll,
            segLen: scope.segLen,
            totalLeds: scope.totalLeds,
            brightness: liveBri,
            leds: [],
          }),
        });
        await sleep(Math.max(220, settleMs));
        darkFrame = await camera.captureAveragedBrightnessFrame(3, 30);
      }

      const target = targets[i];
      const badgeText = `SCANNING ${i + 1} / ${targets.length}`;
      const progText = isRescan
        ? `Re-scanning unfound LED #${target.physicalIndex} (${i + 1} of ${targets.length})`
        : `Scanning LED #${target.physicalIndex} (${i + 1} of ${targets.length})`;

      els.scanStateBadge.textContent = badgeText;
      els.scanStateBadge.className = 'hud-pill scanning';
      els.progressLabel.textContent = progText;

      await api('/api/wled/illuminate', {
        method: 'POST',
        body: JSON.stringify({
          host,
          protocol,
          segmentId: scope.segmentId,
          scanAll: scope.scanAll,
          segLen: scope.segLen,
          totalLeds: scope.totalLeds,
          brightness: liveBri,
          leds: [{ relIdx: target.relIdx, physicalIndex: target.physicalIndex, color }],
        }),
      });

      await sleep(settleMs);
      if (state.abortScan) break;

      const litFrame = await camera.captureAveragedBrightnessFrame(2, 25);
      const det = detectLedInFrame(litFrame.map, darkFrame.map, litFrame.width, litFrame.height, {
        threshold,
        roi: state.roi,
      });

      const record = {
        physicalIndex: target.physicalIndex,
        relIdx: target.relIdx,
        found: det.found,
        x: det.x,
        y: det.y,
        peakDelta: det.peakDelta,
        snr: det.snr,
        noiseFloor: det.noiseFloor,
        blobPixels: det.blobPixels,
      };

      const existingIdx = state.scanResults.findIndex((r) => r.physicalIndex === target.physicalIndex);
      if (existingIdx >= 0) {
        state.scanResults[existingIdx] = record;
      } else {
        state.scanResults.push(record);
      }

      doneInPass += 1;
      const foundCnt = getFoundLeds().length;
      const unfoundCnt = getUnfoundLeds().length;

      state.activeMarker = det.found
        ? { x: det.x, y: det.y, found: true, label: `#${target.physicalIndex}` }
        : null;

      updateScanProgressUI(doneInPass, targets.length, target.physicalIndex, foundCnt, unfoundCnt, startTimeMs, det.peakDelta);
      redrawCameraOverlay();

      if (state.remote.sharingAsCamera) {
        emitCameraEvent('scan-progress', {
          doneCount: doneInPass,
          totalCount: targets.length,
          currentPhysicalIdx: target.physicalIndex,
          foundCount: foundCnt,
          unfoundCount: unfoundCnt,
          startTimeMs,
          lastPeakDelta: det.peakDelta,
          latestRecord: record,
          activeMarker: state.activeMarker,
          stateBadge: badgeText,
          progressLabel: progText,
        });
      }
    }

    // Turn all LEDs off cleanly at end of scan
    await api('/api/wled/illuminate', {
      method: 'POST',
      body: JSON.stringify({
        host,
        protocol,
        segmentId: scope.segmentId,
        scanAll: scope.scanAll,
        segLen: scope.segLen,
        totalLeds: scope.totalLeds,
        brightness,
        leds: [],
      }),
    }).catch(() => {});

    state.scanResults.sort((a, b) => a.physicalIndex - b.physicalIndex);
    state.activeMarker = null;
    redrawCameraOverlay();

    state.rescanQueue = null;
    updateRescanBannerUI();

    if (state.abortScan) {
      els.scanStateBadge.textContent = 'STOPPED';
      els.scanStateBadge.className = 'hud-pill paused';
      els.progressLabel.textContent = `Scan stopped (${getFoundLeds().length} found so far).`;
      await api('/api/wled/restore', {
        method: 'POST',
        body: JSON.stringify({ host, savedState: state.savedWledState }),
      }).catch(() => {});
      state.savedWledState = null;
    } else {
      const foundCnt = getFoundLeds().length;
      const unfoundCnt = getUnfoundLeds().length;
      els.scanStateBadge.textContent = 'COMPLETE';
      els.scanStateBadge.className = 'hud-pill scanning';
      els.progressLabel.textContent = `Scan complete! ${foundCnt} visible, ${unfoundCnt} not found.`;
      els.statEta.textContent = 'Done';
      els.btnGoToReview.hidden = false;

      if (!isRescan) {
        els.mapNameInput.value = `${deviceName} 2D`.slice(0, 38);
        autoFitGridDimensions();
      } else {
        rebuildMapAndRender();
      }
      updateNavBadge();
      toast(`Scan finished: ${foundCnt} LEDs mapped, ${unfoundCnt} not found.`, 'ok', 5000);

      // Auto-persist results + photo so tablet/offline placement works without re-scanning
      if (!getActiveSnapshotSrc()) {
        const lateSnap = captureScanSnapshotDataUrl(0.9);
        if (lateSnap) {
          state.snapshotDataUrl = lateSnap;
          state.snapshotUrl = null;
          setSnapshotFromSource(lateSnap);
        }
      }
      await saveCurrentScanSession({ quiet: true, auto: true });
    }

    if (state.remote.sharingAsCamera) {
      emitCameraEvent('scan-complete', {
        aborted: state.abortScan,
        isRescan,
        scanMeta: state.scanMeta,
        scanResults: state.scanResults,
        snapshotDataUrl: state.snapshotDataUrl,
      });
    }
  } catch (err) {
    els.scanStateBadge.textContent = 'ERROR';
    els.scanStateBadge.className = 'hud-pill paused';
    els.progressLabel.textContent = `Scan error: ${err.message}`;
    toast(`Scan failed: ${err.message}`, 'err', 6000);
    if (state.remote.sharingAsCamera) {
      emitCameraEvent('scan-error', { error: err.message });
    }
  } finally {
    state.isScanning = false;
    state.isPaused = false;
    setScanUiRunning(false);
    if (state.remote.sharingAsCamera) {
      emitCameraEvent('scan-status', { isScanning: false, isPaused: false });
    } else {
      await camera.releaseWakeLock();
    }
    if (state.scanResults.length > 0) {
      els.btnGoToReview.hidden = false;
      updateNavBadge();
    }
  }
}

function updateRescanBannerUI() {
  if (Array.isArray(state.rescanQueue) && state.rescanQueue.length > 0) {
    els.rescanBanner.hidden = false;
    els.rescanCountLabel.textContent = String(state.rescanQueue.length);
    els.btnStartScan.textContent = `Re-scan ${state.rescanQueue.length} Unfound LEDs`;
  } else {
    els.rescanBanner.hidden = true;
    els.btnStartScan.textContent = 'Start Scan';
  }
}

function updateNavBadge() {
  const unfound = getUnfoundLeds().length;
  if (state.scanResults.length > 0 && unfound > 0) {
    els.navUnfoundBadge.hidden = false;
    els.navUnfoundBadge.textContent = String(unfound);
  } else {
    els.navUnfoundBadge.hidden = true;
  }
}

// ======================== Review, Unfound Illumination & 2D Map ========================
function getActiveWledControlParams() {
  const host = state.selectedDevice?.host || state.scanMeta?.host;
  if (!host) throw new Error('No WLED device connected.');
  return {
    host,
    protocol: els.protocolSelect.value,
    segmentId: state.scanMeta?.segmentId ?? 0,
    scanAll: Boolean(state.scanMeta?.scanAll),
    segStart: state.scanMeta?.segStart ?? 0,
    segLen: state.scanMeta?.segLen ?? state.wledStatus?.ledCount ?? 1,
    totalLeds: state.scanMeta?.totalLeds ?? state.wledStatus?.ledCount ?? 1,
    brightness: Number(els.brightnessSlider.value),
  };
}

async function sendIlluminate(leds) {
  const ctrl = getActiveWledControlParams();
  await api('/api/wled/illuminate', {
    method: 'POST',
    body: JSON.stringify({
      ...ctrl,
      leds,
    }),
  });
}

function stopBlink() {
  if (state.blinkTimer) {
    clearInterval(state.blinkTimer);
    state.blinkTimer = null;
  }
  state.blinkOn = false;
}

function stopUiSelectionPulse() {
  if (state.uiPulseRaf) {
    cancelAnimationFrame(state.uiPulseRaf);
    state.uiPulseRaf = null;
  }
  state.uiPulsePhase = 1;
}

function startUiSelectionPulse() {
  stopUiSelectionPulse();
  state.uiPulseStartedAt = performance.now();
  const tick = (now) => {
    // ~1.25Hz soft sine pulse
    const t = (now - state.uiPulseStartedAt) / 800;
    state.uiPulsePhase = (Math.sin(t * Math.PI * 2) + 1) / 2;
    if (state.activeTab === 'review') {
      renderReviewCanvas();
    } else if (state.activeTab === 'scan') {
      redrawCameraOverlay();
    }
    state.uiPulseRaf = requestAnimationFrame(tick);
  };
  state.uiPulseRaf = requestAnimationFrame(tick);
}

function setSelectedLed(physicalIndex) {
  state.litPhysicalIndex = physicalIndex;
  if (physicalIndex == null) {
    stopUiSelectionPulse();
  } else {
    startUiSelectionPulse();
  }
  updateUnfoundSelectionUI();
}

const WHITE_PULSE_BRIGHT = [255, 255, 255];
const WHITE_PULSE_DIM = [28, 28, 28];

function buildSurroundIlluminatePayload(targetLed, color = WHITE_PULSE_BRIGHT) {
  const payload = [
    {
      relIdx: targetLed.relIdx,
      physicalIndex: targetLed.physicalIndex,
      color,
    },
  ];
  if (!state.showSurroundingWhilePlacing) return payload;

  const { lower, upper, neighbors } = getSurroundingMappedLeds(
    getFoundLeds(),
    targetLed.physicalIndex,
    3
  );
  // Nearest prev = green, nearest next = cyan; other nearby = dim amber
  for (const n of neighbors) {
    const led = n.led;
    if (led.physicalIndex === targetLed.physicalIndex) continue;
    let c = [180, 120, 40];
    if (lower && led.physicalIndex === lower.physicalIndex) c = [0, 220, 80];
    else if (upper && led.physicalIndex === upper.physicalIndex) c = [40, 180, 255];
    payload.push({
      relIdx: led.relIdx ?? led.physicalIndex,
      physicalIndex: led.physicalIndex,
      color: c,
    });
  }
  return payload;
}

/**
 * Pulses an unmapped LED white on the strip so its physical location is obvious.
 * Optionally keeps surrounding mapped neighbors lit (green/cyan) while placing.
 */
async function pulseUnmappedLedWhite(ledRecord, { withNeighbors = false } = {}) {
  stopBlink();
  stopWaveTest();

  setSelectedLed(ledRecord.physicalIndex);
  renderReviewCanvas();

  const showNeighbors =
    withNeighbors &&
    state.manualPlaceMode &&
    state.showSurroundingWhilePlacing &&
    state.placePhysicalIndex === ledRecord.physicalIndex;

  const brightPayload = showNeighbors
    ? buildSurroundIlluminatePayload(ledRecord, WHITE_PULSE_BRIGHT)
    : [
        {
          relIdx: ledRecord.relIdx,
          physicalIndex: ledRecord.physicalIndex,
          color: WHITE_PULSE_BRIGHT,
        },
      ];

  try {
    await sendIlluminate(brightPayload);
    if (showNeighbors) {
      const { lower, upper } = getSurroundingMappedLeds(getFoundLeds(), ledRecord.physicalIndex, 3);
      const lo = lower ? `#${lower.physicalIndex}` : '—';
      const hi = upper ? `#${upper.physicalIndex}` : '—';
      els.activeUnfoundLabel.textContent = `Pulsing #${ledRecord.physicalIndex} WHITE · neighbors ${lo} (green) → ${hi} (cyan)`;
    } else {
      els.activeUnfoundLabel.textContent = `Pulsing LED #${ledRecord.physicalIndex} WHITE on strip`;
    }

    // Soft pulse: bright white ↔ dim white (not hard off) so it stays findable
    let phase = 0;
    state.blinkOn = true;
    state.blinkTimer = setInterval(async () => {
      phase = 1 - phase;
      state.blinkOn = phase === 0;
      const targetColor = phase === 0 ? WHITE_PULSE_BRIGHT : WHITE_PULSE_DIM;
      try {
        const frame = showNeighbors
          ? buildSurroundIlluminatePayload(ledRecord, targetColor)
          : [
              {
                relIdx: ledRecord.relIdx,
                physicalIndex: ledRecord.physicalIndex,
                color: targetColor,
              },
            ];
        await sendIlluminate(frame);
      } catch {
        stopBlink();
      }
    }, 380);
  } catch (err) {
    toast(`Could not pulse LED #${ledRecord.physicalIndex}: ${err.message}`, 'err');
  }
}

async function illuminateSingleLed(ledRecord, color = [255, 50, 50], allowBlink = true) {
  stopBlink();
  stopWaveTest();

  setSelectedLed(ledRecord.physicalIndex);
  renderReviewCanvas();

  const payload = [{ relIdx: ledRecord.relIdx, physicalIndex: ledRecord.physicalIndex, color }];

  try {
    await sendIlluminate(payload);
    els.activeUnfoundLabel.textContent = `Illuminating LED #${ledRecord.physicalIndex}${ledRecord.relIdx !== ledRecord.physicalIndex ? ` (seg #${ledRecord.relIdx})` : ''}`;

    if (allowBlink && els.blinkSelectedCheckbox.checked) {
      state.blinkOn = true;
      state.blinkTimer = setInterval(async () => {
        state.blinkOn = !state.blinkOn;
        try {
          await sendIlluminate(state.blinkOn ? payload : []);
        } catch {
          stopBlink();
        }
      }, 480);
    }
  } catch (err) {
    toast(`Could not illuminate LED #${ledRecord.physicalIndex}: ${err.message}`, 'err');
  }
}

async function illuminateAllUnfound() {
  stopBlink();
  stopWaveTest();
  const unfound = getUnfoundLeds();
  if (unfound.length === 0) {
    toast('All LEDs were found — no unfound LEDs to illuminate!', 'ok');
    return;
  }
  try {
    await sendIlluminate(
      unfound.map((u) => ({ relIdx: u.relIdx, physicalIndex: u.physicalIndex, color: [255, 35, 35] }))
    );
    setSelectedLed(null);
    els.activeUnfoundLabel.textContent = `Illuminating ALL ${unfound.length} unfound LEDs in RED`;
    toast(`Illuminated ${unfound.length} unfound LEDs in RED so you can verify they are hidden.`, 'info');
  } catch (err) {
    toast(err.message, 'err');
  }
}

async function illuminateCompareFoundVsUnfound() {
  stopBlink();
  stopWaveTest();
  try {
    const leds = [
      ...getFoundLeds().map((f) => ({ relIdx: f.relIdx, physicalIndex: f.physicalIndex, color: [0, 210, 60] })),
      ...getUnfoundLeds().map((u) => ({ relIdx: u.relIdx, physicalIndex: u.physicalIndex, color: [255, 30, 30] })),
    ];
    await sendIlluminate(leds);
    setSelectedLed(null);
    els.activeUnfoundLabel.textContent = 'GREEN = Mapped (Found) · RED = Omitted (Not Found)';
    toast('Showing Found LEDs in GREEN and Unfound LEDs in RED.', 'info');
  } catch (err) {
    toast(err.message, 'err');
  }
}

async function turnAllReviewLedsOff() {
  stopBlink();
  stopWaveTest();
  try {
    await sendIlluminate([]);
    setSelectedLed(null);
    renderReviewCanvas();
    els.activeUnfoundLabel.textContent = 'All LEDs turned off.';
  } catch (err) {
    toast(err.message, 'err');
  }
}

function autoFitGridDimensions() {
  const found = getFoundLeds();
  const frameAspect = state.scanMeta?.frameAspect || camera.frameAspect || 1;
  const suggested = suggestGridDimensions(found, { frameAspect });
  els.gridWidthInput.value = suggested.width;
  els.gridHeightInput.value = suggested.height;
  rebuildMapAndRender();
}

function rebuildMapAndRender() {
  const found = getFoundLeds();
  const width = Math.max(1, Math.min(256, Number(els.gridWidthInput.value) || 16));
  const height = Math.max(1, Math.min(256, Number(els.gridHeightInput.value) || 24));
  const name = els.mapNameInput.value.trim() || 'WLED 2D Map';

  state.builtMap = buildWledLedMap(found, {
    name,
    width,
    height,
    frameAspect: state.scanMeta?.frameAspect || camera.frameAspect || 1,
    preserveAspect: els.preserveAspectCheckbox.checked,
    flipX: els.flipXCheckbox.checked,
    flipY: els.flipYCheckbox.checked,
  });

  const { stats } = state.builtMap;
  els.matrixStatsText.textContent = `${width} × ${height} = ${stats.totalCells} cells · ${stats.mappedCount} mapped · ${stats.emptyCells} empty (-1)`;
  els.hintDimensions.textContent = `${width} × ${height}`;

  if (stats.overflowCount > 0) {
    els.gridOverflowWarning.hidden = false;
    els.gridOverflowWarning.textContent = `Grid is too small! ${stats.overflowCount} visible LED(s) could not fit in ${width}×${height}. Increase Width or Height.`;
  } else if (stats.totalCells > 2048) {
    els.gridOverflowWarning.hidden = false;
    els.gridOverflowWarning.textContent = `Large grid (${stats.totalCells} cells): works on ESP32, but may exceed memory on older ESP8266 boards.`;
  } else {
    els.gridOverflowWarning.hidden = true;
  }

  if (stats.collisionCount === 0) {
    els.matrixCollisionBadge.className = 'badge badge-ok';
    els.matrixCollisionBadge.textContent = '0 collisions';
  } else {
    els.matrixCollisionBadge.className = 'badge badge-warn';
    els.matrixCollisionBadge.textContent = `${stats.collisionCount} shifted (max ${stats.maxDisplacement} cells)`;
  }

  syncTheaterCanvasMetrics();
  renderReviewCanvas();
}

function setReviewPreviewMode(mode) {
  state.reviewPreviewMode = mode === 'snapshot' ? 'snapshot' : 'matrix';
  els.btnShowMatrix.classList.toggle('active', state.reviewPreviewMode === 'matrix');
  els.btnShowSnapshot.classList.toggle('active', state.reviewPreviewMode === 'snapshot');
  if (state.theaterMode && state.reviewPreviewMode !== 'matrix') {
    setTheaterMode(false);
  }
  syncTheaterCanvasMetrics();
  renderReviewCanvas();
}

const THEATER_MIN_CELL_PX = 14;
const THEATER_PAD_PX = 28;

/**
 * Size the matrix canvas so each cell is at least ~14px in theater mode
 * (scroll inside the stage when the map is wider/taller than the viewport).
 */
function syncTheaterCanvasMetrics() {
  const stage = els.previewStage;
  if (!stage) return;

  if (!state.theaterMode || state.reviewPreviewMode !== 'matrix') {
    stage.style.removeProperty('--theater-canvas-w');
    stage.style.removeProperty('--theater-canvas-h');
    if (els.matrixCanvas) {
      els.matrixCanvas.style.width = '';
      els.matrixCanvas.style.height = '';
    }
    return;
  }

  const cols = Math.max(
    1,
    Number(state.builtMap?.ledmap?.width) || Number(els.gridWidthInput?.value) || 16
  );
  const rows = Math.max(
    1,
    Number(state.builtMap?.ledmap?.height) || Number(els.gridHeightInput?.value) || 24
  );
  const needW = cols * THEATER_MIN_CELL_PX + THEATER_PAD_PX;
  const needH = rows * THEATER_MIN_CELL_PX + THEATER_PAD_PX;
  const stageW = Math.max(stage.clientWidth, 1);
  const stageH = Math.max(stage.clientHeight, 1);
  // Fit when possible; otherwise expand so cells stay readable and allow scroll
  const canvasW = Math.max(stageW, needW);
  const canvasH = Math.max(stageH, needH);
  // Prefer matching matrix aspect when expanding both axes
  const aspect = cols / rows;
  let w = canvasW;
  let h = canvasH;
  if (w / h > aspect) {
    h = Math.max(needH, Math.round(w / aspect));
  } else {
    w = Math.max(needW, Math.round(h * aspect));
  }
  stage.style.setProperty('--theater-canvas-w', `${w}px`);
  stage.style.setProperty('--theater-canvas-h', `${h}px`);
}

function setTheaterMode(on) {
  const enable = Boolean(on);
  state.theaterMode = enable;
  els.reviewWorkspace?.classList.toggle('theater-mode', enable);
  document.body.classList.toggle('theater-matrix', enable);
  if (els.btnTheaterMode) {
    els.btnTheaterMode.classList.toggle('active', enable);
    els.btnTheaterMode.textContent = enable ? 'Exit Theater' : 'Theater';
    els.btnTheaterMode.setAttribute('aria-pressed', enable ? 'true' : 'false');
  }
  if (enable) {
    if (state.reviewPreviewMode !== 'matrix') setReviewPreviewMode('matrix');
    else {
      syncTheaterCanvasMetrics();
      renderReviewCanvas();
    }
    // Re-measure after layout settles (full-bleed + taller stage)
    requestAnimationFrame(() => {
      syncTheaterCanvasMetrics();
      renderReviewCanvas();
    });
  } else {
    syncTheaterCanvasMetrics();
    renderReviewCanvas();
  }
}

function toggleTheaterMode() {
  setTheaterMode(!state.theaterMode);
}

const MATRIX_POPOUT_CHANNEL = 'wled-mapper-matrix-popout';
let matrixPopoutBc = null;

function getMatrixPopoutChannel() {
  if (matrixPopoutBc) return matrixPopoutBc;
  try {
    matrixPopoutBc = new BroadcastChannel(MATRIX_POPOUT_CHANNEL);
    matrixPopoutBc.onmessage = (ev) => handleMatrixPopoutMessage(ev.data);
  } catch {
    matrixPopoutBc = null;
  }
  return matrixPopoutBc;
}

function serializeLiveColors(liveColors) {
  if (!liveColors) return null;
  if (liveColors instanceof Map) return Array.from(liveColors.entries());
  if (typeof liveColors === 'object') return Object.entries(liveColors);
  return null;
}

function buildMatrixPopoutPayload() {
  if (!state.builtMap?.ledmap) return null;
  return {
    channel: MATRIX_POPOUT_CHANNEL,
    type: 'matrix-state',
    mapName: els.mapNameInput?.value?.trim() || state.scanMeta?.deviceName || 'WLED 2D Map',
    builtMap: {
      ledmap: state.builtMap.ledmap,
      placements: state.builtMap.placements || [],
      stats: state.builtMap.stats || null,
    },
    options: {
      totalLeds: state.scanMeta?.totalLeds || state.scanResults.length,
      highlightPhysicalIndex: state.litPhysicalIndex,
      liveColors: serializeLiveColors(state.waveLiveColors),
      pulsePhase: state.uiPulsePhase,
      showCollisions: true,
    },
  };
}

function pushMatrixPopoutState() {
  const win = state.matrixPopout;
  if (!win || win.closed) {
    if (state.matrixPopout) {
      state.matrixPopout = null;
      updatePopoutButtonUI();
    }
    return;
  }
  const payload = buildMatrixPopoutPayload();
  if (!payload) return;

  // Convert liveColors array back isn't needed — popout accepts entries array
  // but renderMatrixPreview expects a Map. Fix in popout by converting.
  try {
    getMatrixPopoutChannel()?.postMessage(payload);
  } catch {
    /* ignore */
  }
  try {
    win.postMessage(payload, window.location.origin);
  } catch {
    /* ignore */
  }
}

function updatePopoutButtonUI() {
  const open = Boolean(state.matrixPopout && !state.matrixPopout.closed);
  if (!els.btnPopoutMatrix) return;
  els.btnPopoutMatrix.classList.toggle('active', open);
  els.btnPopoutMatrix.textContent = open ? 'Focus Popout' : 'Pop out';
}

function openMatrixPopout() {
  if (state.matrixPopout && !state.matrixPopout.closed) {
    try {
      state.matrixPopout.focus();
    } catch {
      /* ignore */
    }
    pushMatrixPopoutState();
    return;
  }

  const cols = Math.max(1, Number(els.gridWidthInput?.value) || 64);
  const rows = Math.max(1, Number(els.gridHeightInput?.value) || 25);
  const aspect = cols / Math.max(1, rows);
  const height = Math.min(900, Math.max(360, Math.round(window.screen.availHeight * 0.55)));
  const width = Math.min(
    Math.max(900, Math.round(height * aspect) + 40),
    Math.max(1000, window.screen.availWidth - 80)
  );
  const left = Math.max(0, Math.round((window.screen.availWidth - width) / 2));
  const top = Math.max(0, Math.round((window.screen.availHeight - height) / 2));
  const features = `popup=yes,width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`;

  getMatrixPopoutChannel();
  const win = window.open('./matrix-popout.html', 'wledMapperMatrixPopout', features);
  if (!win) {
    toast('Pop-out blocked — allow pop-ups for this site, then try again.', 'warn', 4500);
    return;
  }
  state.matrixPopout = win;
  updatePopoutButtonUI();
  // Initial sync after the child boots (ready message also triggers push)
  setTimeout(() => pushMatrixPopoutState(), 250);
  setTimeout(() => pushMatrixPopoutState(), 800);
  toast('Matrix pop-out opened — drag it to your second screen.', 'ok', 3500);
}

function handleMatrixPopoutMessage(data) {
  if (!data || data.channel !== MATRIX_POPOUT_CHANNEL) return;
  if (data.type === 'ready' || data.type === 'pong') {
    pushMatrixPopoutState();
    return;
  }
  if (data.type === 'closed') {
    state.matrixPopout = null;
    updatePopoutButtonUI();
    return;
  }
  if (data.type === 'illuminate') {
    const idx = Number(data.physicalIndex);
    if (!Number.isFinite(idx) || idx < 0) return;
    const rec = state.scanResults.find((r) => r.physicalIndex === idx);
    if (rec) illuminateSingleLed(rec, [56, 189, 248], false);
  }
}

window.addEventListener('message', (ev) => {
  if (ev.origin !== window.location.origin) return;
  handleMatrixPopoutMessage(ev.data);
});

function isCoarsePointer() {
  return window.matchMedia('(pointer: coarse)').matches || window.matchMedia('(hover: none)').matches;
}

function snapshotHitRadiusPx() {
  return isCoarsePointer() ? 28 : 14;
}

function updateConfirmMoveBanner() {
  if (!els.confirmMoveBanner) return;
  const pending = state.pendingMovePhysicalIndex;
  els.confirmMoveBanner.hidden = pending == null;
  if (pending == null) return;
  els.confirmMoveTitle.textContent = `Move LED #${pending}?`;
  els.confirmMoveHint.textContent =
    'Confirm this is the right LED, then tap the Camera View for its new position.';
}

function isMoveInteractMode() {
  return state.previewInteractMode === 'move';
}

function updateInteractModeUI() {
  const move = isMoveInteractMode();
  els.btnInteractIlluminate?.classList.toggle('active', !move);
  els.btnInteractMove?.classList.toggle('active', move);
  els.btnInteractIlluminate?.setAttribute('aria-pressed', !move ? 'true' : 'false');
  els.btnInteractMove?.setAttribute('aria-pressed', move ? 'true' : 'false');
  if (els.interactModeHint) {
    if (move) {
      const armed = state.placePhysicalIndex;
      els.interactModeHint.textContent = armed != null
        ? `Move mode: LED #${armed} selected — tap a new cell/photo spot, or use ←↑↓→ to nudge 1 cell. Esc cancels.`
        : 'Move mode: tap an LED to select it, then tap a destination (or use arrow keys). Illuminate mode is off.';
    } else {
      els.interactModeHint.textContent =
        'Illuminate mode: tap a cell to light that LED. Switch to Move to reposition.';
    }
  }
  if (els.matrixHoverInfo && !move) {
    els.matrixHoverInfo.textContent = 'Hover or tap any mapped cell to inspect & illuminate that LED.';
  }
}

function setPreviewInteractMode(mode, { silent = false } = {}) {
  const next = mode === 'move' ? 'move' : 'illuminate';
  const changed = state.previewInteractMode !== next;
  state.previewInteractMode = next;
  if (next === 'illuminate') {
    state.manualPlaceMode = false;
    state.placePhysicalIndex = null;
    state.placeCursorNorm = null;
    clearPendingMove();
    updateManualPlaceBanner();
  } else {
    clearPendingMove();
    state.manualPlaceMode = true;
    if (els.showSurroundingCheckbox) {
      els.showSurroundingCheckbox.checked = state.showSurroundingWhilePlacing;
    }
    updateManualPlaceBanner();
  }
  updateInteractModeUI();
  renderReviewCanvas();
  if (changed && !silent) {
    toast(next === 'move' ? 'Move mode on — select an LED, then relocate it.' : 'Illuminate mode on.', 'info', 2500);
  }
}

function updateManualPlaceBanner() {
  if (!els.manualPlaceBanner) return;
  const active = state.manualPlaceMode && isMoveInteractMode();
  els.manualPlaceBanner.hidden = !active;
  els.reviewWorkspace?.classList.toggle('place-layout', active && state.reviewPreviewMode === 'snapshot');
  document.body.classList.toggle('placing-leds', active || state.pendingMovePhysicalIndex != null);
  els.previewStage?.classList.toggle('place-mode', active && state.reviewPreviewMode === 'snapshot');
  if (els.btnManualPlace) {
    els.btnManualPlace.classList.toggle('active', active);
    els.btnManualPlace.textContent = active ? 'Moving…' : 'Place on Camera';
  }
  if (!active) {
    els.manualPlaceHint.textContent =
      'Switch to Move mode (above the preview), select an LED, then tap or use arrow keys.';
    updateInteractModeUI();
    return;
  }
  if (state.placePhysicalIndex != null) {
    els.manualPlaceHint.textContent = `LED #${state.placePhysicalIndex} — tap grid/photo or press ←↑↓→ to nudge.`;
  } else {
    els.manualPlaceHint.textContent =
      'Tap a mapped LED (grid or photo), or an unfound chip, then relocate it.';
  }
  updateInteractModeUI();
}

function clearPendingMove() {
  state.pendingMovePhysicalIndex = null;
  updateConfirmMoveBanner();
}

/**
 * Arm an LED for relocation in Move mode (works on 2D grid and/or camera photo).
 */
function armLedForMove(physicalIndex, { preferSnapshot = false } = {}) {
  if (physicalIndex == null) return;
  stopWaveTest();
  clearPendingMove();
  setPreviewInteractMode('move', { silent: true });
  state.manualPlaceMode = true;
  state.placePhysicalIndex = physicalIndex;
  state.placeCursorNorm = null;
  setSelectedLed(physicalIndex);
  if (preferSnapshot && (getActiveSnapshotSrc() || state.snapshotImage)) {
    setReviewPreviewMode('snapshot');
  }
  if (els.showSurroundingCheckbox) {
    els.showSurroundingCheckbox.checked = state.showSurroundingWhilePlacing;
  }
  updateManualPlaceBanner();
  updateUnfoundSelectionUI();
  renderReviewCanvas();
  toast(`LED #${physicalIndex} armed — tap destination or use arrow keys.`, 'ok', 2800);
}

/** @deprecated Confirm banner kept for Escape/cancel paths; Move mode replaces the two-step confirm. */
function requestMoveConfirm(physicalIndex) {
  armLedForMove(physicalIndex, { preferSnapshot: Boolean(getActiveSnapshotSrc() || state.snapshotImage) });
}

function confirmPendingMove() {
  const idx = state.pendingMovePhysicalIndex;
  if (idx == null) return;
  clearPendingMove();
  armLedForMove(idx, { preferSnapshot: true });
}

function enterManualPlaceMode(physicalIndex = null) {
  setPreviewInteractMode('move', { silent: true });
  const needsPhoto = physicalIndex == null || getUnfoundLeds().some((u) => u.physicalIndex === physicalIndex);
  if (needsPhoto && !getActiveSnapshotSrc() && !state.snapshotImage) {
    toast('No scan photo available. Re-run a scan with the camera (or load a saved session that has a Photo badge).', 'warn', 5000);
    // Still allow matrix-only moves for found LEDs
    if (physicalIndex == null) return;
  }
  stopWaveTest();
  clearPendingMove();
  state.manualPlaceMode = true;
  if (physicalIndex != null) {
    state.placePhysicalIndex = physicalIndex;
    setSelectedLed(physicalIndex);
  } else if (state.placePhysicalIndex == null && state.litPhysicalIndex != null) {
    state.placePhysicalIndex = state.litPhysicalIndex;
  }
  if (els.showSurroundingCheckbox) {
    els.showSurroundingCheckbox.checked = state.showSurroundingWhilePlacing;
  }
  if (getActiveSnapshotSrc() || state.snapshotImage) {
    setReviewPreviewMode('snapshot');
  }
  updateManualPlaceBanner();
  updateUnfoundSelectionUI();
  renderReviewCanvas();
  requestAnimationFrame(() => {
    els.previewStage?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
  if (state.placePhysicalIndex != null) {
    toast(
      `Move LED #${state.placePhysicalIndex}: tap grid/photo or use ←↑↓→.`,
      'info',
      4200
    );
  } else {
    toast('Select an LED, then tap where it belongs (or use arrow keys).', 'info', 4000);
  }
}

function exitManualPlaceMode({ silent = false } = {}) {
  state.manualPlaceMode = false;
  state.placePhysicalIndex = null;
  state.placeCursorNorm = null;
  clearPendingMove();
  if (isMoveInteractMode()) {
    // Stay in Move mode so the next LED can be selected; just clear the armed target
    updateManualPlaceBanner();
    renderReviewCanvas();
    if (!silent) toast('Selection cleared — still in Move mode.', 'info');
    return;
  }
  updateManualPlaceBanner();
  renderReviewCanvas();
  if (!silent) toast('Manual place mode cancelled.', 'info');
}

/**
 * Convert a matrix cell to approximate camera-normalized coords using current map bounds.
 */
function matrixCellToCameraNorm(col, row) {
  const width = Math.max(1, Number(state.builtMap?.ledmap?.width) || Number(els.gridWidthInput?.value) || 16);
  const height = Math.max(1, Number(state.builtMap?.ledmap?.height) || Number(els.gridHeightInput?.value) || 24);
  const frameAspect = Number(state.scanMeta?.frameAspect) || 1;
  const preserveAspect = els.preserveAspectCheckbox?.checked !== false;
  const flipX = Boolean(els.flipXCheckbox?.checked);
  const flipY = Boolean(els.flipYCheckbox?.checked);

  const movingIdx = state.placePhysicalIndex;
  const peers = getFoundLeds().filter(
    (l) => l.physicalIndex !== movingIdx && l.x != null && l.y != null
  );
  const bounds = computeBounds(peers.length ? peers : getFoundLeds(), frameAspect);
  const gridMaxX = Math.max(0, width - 1);
  const gridMaxY = Math.max(0, height - 1);

  let gx = Number(col);
  let gy = Number(row);
  if (flipX) gx = gridMaxX - gx;
  if (flipY) gy = gridMaxY - gy;

  let normX;
  let normY;
  if (preserveAspect && width > 1 && height > 1) {
    const scale = Math.min(gridMaxX / bounds.spanX, gridMaxY / bounds.spanY);
    const usedW = bounds.spanX * scale;
    const usedH = bounds.spanY * scale;
    const offsetX = (gridMaxX - usedW) / 2;
    const offsetY = (gridMaxY - usedH) / 2;
    normX = usedW > 1e-6 ? (gx - offsetX) / usedW : 0.5;
    normY = usedH > 1e-6 ? (gy - offsetY) / usedH : 0.5;
  } else {
    normX = gridMaxX > 0 ? gx / gridMaxX : 0.5;
    normY = gridMaxY > 0 ? gy / gridMaxY : 0.5;
  }

  normX = Math.max(0, Math.min(1, normX));
  normY = Math.max(0, Math.min(1, normY));
  const x = (bounds.minX + normX * bounds.spanX) / frameAspect;
  const y = bounds.minY + normY * bounds.spanY;
  return {
    x: Math.max(0, Math.min(1, x)),
    y: Math.max(0, Math.min(1, y)),
  };
}

/**
 * Find which matrix cell currently holds (or best matches) a physical LED.
 */
function findMatrixCellForLed(physicalIndex) {
  const placement = state.builtMap?.placements?.find((p) => p.physicalIndex === physicalIndex);
  if (placement && placement.col != null && placement.row != null) {
    return { col: placement.col, row: placement.row };
  }
  const map = state.builtMap?.ledmap?.map;
  const width = state.builtMap?.ledmap?.width;
  if (!map || !width) return null;
  const idx = map.indexOf(physicalIndex);
  if (idx < 0) return null;
  return { col: idx % width, row: Math.floor(idx / width) };
}

/**
 * Select a Found/Mapped LED so it can be nudged with arrow keys or relocated.
 * Arms placePhysicalIndex even when still in Illuminate mode.
 */
function selectFoundLedFromList(led) {
  if (!led) return;
  clearPendingMove();
  state.placePhysicalIndex = led.physicalIndex;
  setSelectedLed(led.physicalIndex);
  if (isMoveInteractMode()) {
    armLedForMove(led.physicalIndex);
    return;
  }
  // Illuminate for feedback, but keep the LED armed so ←↑↓→ can move it
  illuminateSingleLed(led, [0, 255, 136], false);
  state.placePhysicalIndex = led.physicalIndex;
  if (els.interactModeHint) {
    els.interactModeHint.textContent = `LED #${led.physicalIndex} selected — press ←↑↓→ to nudge on the grid (enters Move mode), or switch to Move to tap a new spot.`;
  }
  if (els.matrixHoverInfo) {
    els.matrixHoverInfo.textContent = `Selected LED #${led.physicalIndex} from Found list — use arrow keys to nudge`;
  }
}

/**
 * Nudge the selected/armed LED by whole grid cells via arrow keys.
 * Works for Found-list selections and Move-mode arms; auto-enters Move mode.
 */
function nudgeArmedLedByCells(dx, dy) {
  const phys = state.placePhysicalIndex ?? state.litPhysicalIndex;
  if (phys == null) {
    toast('Select an LED in the Found list (or tap one in Move mode) first.', 'info', 2200);
    return false;
  }

  // Found-list selections should be arrow-movable even if Illuminate was active
  if (!isMoveInteractMode()) {
    setPreviewInteractMode('move', { silent: true });
  }
  state.placePhysicalIndex = phys;
  state.manualPlaceMode = true;
  setSelectedLed(phys);
  updateManualPlaceBanner();

  if (!state.builtMap?.ledmap) {
    rebuildMapAndRender();
  }
  const cell = findMatrixCellForLed(phys);
  if (!cell) {
    toast(`Could not locate LED #${phys} on the grid.`, 'warn');
    return false;
  }
  const width = state.builtMap.ledmap.width;
  const height = state.builtMap.ledmap.height;
  const col = Math.max(0, Math.min(width - 1, cell.col + dx));
  const row = Math.max(0, Math.min(height - 1, cell.row + dy));
  if (col === cell.col && row === cell.row) return true;

  const norm = matrixCellToCameraNorm(col, row);
  applyManualPlacement(phys, norm.x, norm.y, { advance: false });
  // Keep armed after nudge so further arrows keep working
  state.placePhysicalIndex = phys;
  state.manualPlaceMode = true;
  if (els.matrixHoverInfo) {
    els.matrixHoverInfo.textContent = `Moved LED #${phys} → cell (${col}, ${row})`;
  }
  updateInteractModeUI();
  return true;
}

function armUnfoundForPlacement(led, cursorIdx = null) {
  if (!led) return;
  if (cursorIdx != null) state.unfoundCursor = cursorIdx;
  state.placePhysicalIndex = led.physicalIndex;
  if (state.manualPlaceMode) {
    setReviewPreviewMode('snapshot');
    updateManualPlaceBanner();
    els.activeUnfoundLabel.textContent = `Place LED #${led.physicalIndex} — tap Camera View`;
  }
}

/**
 * Guess a camera position for a hidden LED by interpolating between nearest mapped neighbors.
 */
function estimatePositionForLed(physicalIndex) {
  const found = getFoundLeds()
    .filter((r) => r.x != null && r.y != null)
    .sort((a, b) => a.physicalIndex - b.physicalIndex);

  if (found.length === 0) {
    return { x: 0.5, y: 0.5, method: 'center' };
  }

  let lower = null;
  let upper = null;
  for (const led of found) {
    if (led.physicalIndex < physicalIndex) lower = led;
    if (led.physicalIndex > physicalIndex && !upper) upper = led;
  }

  if (lower && upper && upper.physicalIndex !== lower.physicalIndex) {
    const t =
      (physicalIndex - lower.physicalIndex) / (upper.physicalIndex - lower.physicalIndex);
    return {
      x: lower.x + (upper.x - lower.x) * t,
      y: lower.y + (upper.y - lower.y) * t,
      method: 'neighbors',
    };
  }
  if (lower) {
    return { x: lower.x, y: Math.min(1, lower.y + 0.03), method: 'after' };
  }
  if (upper) {
    return { x: upper.x, y: Math.max(0, upper.y - 0.03), method: 'before' };
  }
  return { x: found[0].x, y: found[0].y, method: 'nearest' };
}

function addUnfoundLedByEstimate(led, { refresh = true } = {}) {
  if (!led || led.found) return false;
  const est = estimatePositionForLed(led.physicalIndex);
  led.found = true;
  led.x = Math.max(0, Math.min(1, est.x));
  led.y = Math.max(0, Math.min(1, est.y));
  led.manual = true;
  led.estimated = true;
  led.peakDelta = led.peakDelta ?? 0;
  led.snr = led.snr ?? 0;
  if (refresh) {
    updateNavBadge();
    renderReviewTab();
    if (state.currentScanId || getActiveSnapshotSrc()) {
      saveCurrentScanSession({ quiet: true }).catch(() => {});
    }
  }
  return true;
}

function estimateAllUnfoundToFound() {
  const unfound = getUnfoundLeds();
  if (unfound.length === 0) {
    toast('No unfound LEDs left to estimate.', 'ok');
    return;
  }
  let added = 0;
  for (const led of unfound) {
    if (addUnfoundLedByEstimate(led, { refresh: false })) added += 1;
  }
  updateNavBadge();
  renderReviewTab();
  if (state.currentScanId || getActiveSnapshotSrc()) {
    saveCurrentScanSession({ quiet: true }).catch(() => {});
  }
  toast(
    `Added ${added} LED(s) to Found via estimate. Use Move → Confirm → retap to fine-tune on the photo.`,
    'ok',
    5000
  );
}

function startPlaceUnfoundLed(led, cursorIdx = null) {
  if (!led) return;
  if (cursorIdx != null) state.unfoundCursor = cursorIdx;
  enterManualPlaceMode(led.physicalIndex);
  // Pulse white after place mode is on so surrounding neighbors light up too
  pulseUnmappedLedWhite(led, { withNeighbors: true });
  els.activeUnfoundLabel.textContent = `Placing #${led.physicalIndex} — white pulse on strip; tap near yellow estimate on photo`;
}

function applyManualPlacement(physicalIndex, x, y, { advance = true } = {}) {
  const rec = state.scanResults.find((r) => r.physicalIndex === physicalIndex);
  if (!rec) return false;

  const wasUnfound = !rec.found;
  rec.found = true;
  rec.x = Math.max(0, Math.min(1, x));
  rec.y = Math.max(0, Math.min(1, y));
  rec.manual = true;
  rec.estimated = false; // photo tap overrides estimate
  rec.peakDelta = rec.peakDelta ?? 0;
  rec.snr = rec.snr ?? 0;

  setSelectedLed(physicalIndex);
  state.placeCursorNorm = null;
  clearPendingMove();

  if (advance && state.manualPlaceMode && wasUnfound) {
    const nextUnfound = getUnfoundLeds();
    if (nextUnfound.length > 0) {
      const next = nextUnfound[0];
      state.placePhysicalIndex = next.physicalIndex;
      state.unfoundCursor = 0;
      pulseUnmappedLedWhite(next, { withNeighbors: true });
      updateManualPlaceBanner();
      requestAnimationFrame(() => {
        els.unfoundLedGrid
          ?.querySelector(`[data-phys="${next.physicalIndex}"]`)
          ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      });
      toast(`Placed LED #${physicalIndex}. Next: #${next.physicalIndex} (pulsing white)`, 'ok', 2800);
    } else {
      state.placePhysicalIndex = null;
      state.manualPlaceMode = false;
      updateManualPlaceBanner();
      toast(`Placed LED #${physicalIndex}. All LEDs mapped!`, 'ok', 3500);
    }
  } else {
    if (state.manualPlaceMode) {
      state.placePhysicalIndex = physicalIndex;
      updateManualPlaceBanner();
    }
    toast(`Placed LED #${physicalIndex} at camera position.`, 'ok', 2200);
  }

  updateNavBadge();
  renderReviewTab();
  // Keep offline edits durable without requiring another Save click
  if (state.currentScanId || getActiveSnapshotSrc()) {
    saveCurrentScanSession({ quiet: true }).catch(() => {});
  }
  return true;
}

function renderReviewCanvas() {
  if (state.reviewPreviewMode === 'matrix') {
    els.matrixCanvas.hidden = false;
    els.snapshotCanvas.hidden = true;
    els.previewStage?.classList.remove('place-mode');
    if (state.builtMap) {
      renderMatrixPreview(els.matrixCanvas, state.builtMap, {
        totalLeds: state.scanMeta?.totalLeds || state.scanResults.length,
        highlightPhysicalIndex: state.litPhysicalIndex,
        liveColors: state.waveLiveColors,
        pulsePhase: state.uiPulsePhase,
      });
    }
    pushMatrixPopoutState();
  } else {
    els.matrixCanvas.hidden = true;
    els.snapshotCanvas.hidden = false;
    els.previewStage?.classList.toggle('place-mode', state.manualPlaceMode);
    const placeIdx = state.placePhysicalIndex;
    const selectedIdx = state.litPhysicalIndex;
    const estimateHint =
      selectedIdx != null && !getFoundLeds().some((l) => l.physicalIndex === selectedIdx)
        ? estimatePositionForLed(selectedIdx)
        : state.manualPlaceMode && placeIdx != null
          ? estimatePositionForLed(placeIdx)
          : null;
    renderReviewSnapshot(
      els.snapshotCanvas,
      state.snapshotImage,
      getFoundLeds(),
      state.scanMeta?.totalLeds || state.scanResults.length,
      state.litPhysicalIndex,
      {
        placeMode: state.manualPlaceMode,
        placePhysicalIndex: placeIdx,
        cursorNorm: state.placeCursorNorm,
        estimateHint,
        showSurrounding: state.showSurroundingWhilePlacing,
        surroundRadius: 4,
        pulsePhase: state.uiPulsePhase,
      }
    );
  }
}

function renderReviewTab() {
  const hasData = state.scanResults.length > 0;
  els.reviewEmptyState.hidden = hasData;
  els.reviewWorkspace.hidden = !hasData;
  if (!hasData) return;

  const total = state.scanResults.length;
  const found = getFoundLeds();
  const unfound = getUnfoundLeds();
  const pct = total > 0 ? Math.round((found.length / total) * 100) : 0;

  els.revTotalScanned.textContent = String(total);
  els.revFoundCount.textContent = String(found.length);
  els.revUnfoundCount.textContent = String(unfound.length);
  els.revCoveragePct.textContent = `${pct}%`;

  els.unfoundHeaderCount.textContent = String(unfound.length);
  els.foundHeaderCount.textContent = String(found.length);
  els.btnRescanUnfound.disabled = unfound.length === 0;
  els.btnLightAllUnfound.disabled = unfound.length === 0;
  if (els.btnEstimateAllUnfound) els.btnEstimateAllUnfound.disabled = unfound.length === 0;
  if (els.btnManualPlace) els.btnManualPlace.disabled = unfound.length === 0;

  if (els.reviewScopeLabel) {
    const side = state.scanMeta?.side ? ` · ${state.scanMeta.side}` : '';
    els.reviewScopeLabel.textContent = `${state.scanMeta?.scopeLabel || 'Scan'}${side}`;
  }
  applySideToSelect(
    els.reviewSideSelect,
    els.reviewSideCustomInput,
    els.reviewSideCustomWrap,
    state.scanMeta?.side || ''
  );
  if (els.scanFlipXCheckbox) {
    els.scanFlipXCheckbox.checked = Boolean(state.scanMeta?.scanFlipX);
  }
  if (els.scanFlipYCheckbox) {
    els.scanFlipYCheckbox.checked = Boolean(state.scanMeta?.scanFlipY);
  }

  renderUnfoundGrid(unfound);
  renderFoundList(found);
  rebuildMapAndRender();
  renderMergePanelAdjustUI();
  refreshDeployTargetSelect();
  updateInteractModeUI();
  updateSnapshotStatusUI();
}

function renderUnfoundGrid(unfound) {
  els.unfoundLedGrid.innerHTML = '';
  if (unfound.length === 0) {
    els.unfoundLedGrid.innerHTML =
      '<div class="empty-state">Every scanned LED is in Found / Mapped.</div>';
    els.unfoundStepperBar.hidden = true;
    return;
  }

  els.unfoundStepperBar.hidden = false;
  unfound.forEach((led, idx) => {
    const row = document.createElement('div');
    const armed = state.placePhysicalIndex === led.physicalIndex && state.manualPlaceMode;
    row.className = `unfound-row${state.litPhysicalIndex === led.physicalIndex || armed ? ' lit' : ''}`;
    row.dataset.phys = String(led.physicalIndex);
    row.innerHTML = `
      <div class="unfound-row-main" title="Tap to pulse LED #${led.physicalIndex} WHITE on the strip">
        <strong>#${led.physicalIndex}</strong>
        <small>${armed ? 'Armed — tap Camera View' : `Not in map · tap to pulse white`}</small>
      </div>
      <div class="btn-group">
        <button type="button" class="btn btn-primary btn-xs" data-action="place" title="Tap photo to add this LED to Found">Place</button>
        <button type="button" class="btn btn-secondary btn-xs" data-action="estimate" title="Auto-add to Found between neighbor LEDs">Estimate</button>
      </div>
    `;
    row.querySelector('.unfound-row-main').addEventListener('click', () => {
      state.unfoundCursor = idx;
      if (state.manualPlaceMode) {
        armUnfoundForPlacement(led, idx);
        pulseUnmappedLedWhite(led, { withNeighbors: true });
      } else {
        pulseUnmappedLedWhite(led, { withNeighbors: false });
      }
    });
    row.querySelector('[data-action="place"]').addEventListener('click', (e) => {
      e.stopPropagation();
      startPlaceUnfoundLed(led, idx);
    });
    row.querySelector('[data-action="estimate"]').addEventListener('click', (e) => {
      e.stopPropagation();
      if (!addUnfoundLedByEstimate(led)) return;
      toast(
        `LED #${led.physicalIndex} added to Found (estimated). Use Move to fine-tune on the photo.`,
        'ok',
        4000
      );
    });
    els.unfoundLedGrid.appendChild(row);
  });
}

function updateUnfoundSelectionUI() {
  for (const row of els.unfoundLedGrid.querySelectorAll('.unfound-row, .led-chip')) {
    row.classList.toggle('lit', Number(row.dataset.phys) === state.litPhysicalIndex);
  }
  for (const row of els.foundLedList.querySelectorAll('.found-row')) {
    row.classList.toggle('lit', Number(row.dataset.phys) === state.litPhysicalIndex);
  }
}

function renderFoundList(found) {
  els.foundLedList.innerHTML = '';
  if (found.length === 0) {
    els.foundLedList.innerHTML = '<div class="empty-state">No visible LEDs mapped yet.</div>';
    return;
  }

  const sortMode = els.foundSortSelect.value;
  const sorted = [...found];
  if (sortMode === 'delta-asc') {
    sorted.sort((a, b) => (a.peakDelta ?? 0) - (b.peakDelta ?? 0));
  } else if (sortMode === 'delta-desc') {
    sorted.sort((a, b) => (b.peakDelta ?? 0) - (a.peakDelta ?? 0));
  } else {
    sorted.sort((a, b) => a.physicalIndex - b.physicalIndex);
  }

  const totalLeds = state.scanMeta?.totalLeds || state.scanResults.length || 1;

  for (const led of sorted) {
    const row = document.createElement('div');
    row.className = `found-row${state.litPhysicalIndex === led.physicalIndex ? ' lit' : ''}`;
    row.dataset.phys = String(led.physicalIndex);

    const swatchColor = indexToHsl(led.relIdx ?? led.physicalIndex, totalLeds);
    const manualBadge = led.manual
      ? `<span class="manual-badge">${led.estimated ? 'Estimated' : 'Manual'}</span>`
      : '';
    const metaBits = led.manual
      ? `(${Math.round(led.x * 100)}%, ${Math.round(led.y * 100)}%) · ${led.estimated ? 'estimated' : 'manual'}`
      : `(${Math.round(led.x * 100)}%, ${Math.round(led.y * 100)}%) · Δ${led.peakDelta ?? 0}`;
    row.innerHTML = `
      <div class="found-row-main" title="Click to illuminate LED #${led.physicalIndex} on WLED">
        <span class="color-swatch" style="background:${swatchColor}"></span>
        <strong class="mono">#${led.physicalIndex}</strong>${manualBadge}
        <span class="muted mono small">${metaBits}</span>
      </div>
      <div class="btn-group">
        <button type="button" class="btn btn-ghost btn-xs" data-action="reposition" title="Arm this LED in Move mode (tap destination or use arrow keys)">Move</button>
        <button type="button" class="btn btn-ghost btn-xs" data-action="exclude" title="Exclude from ledmap.json">Exclude</button>
      </div>
    `;

    row.querySelector('.found-row-main').addEventListener('click', () => {
      selectFoundLedFromList(led);
    });
    row.querySelector('[data-action="reposition"]').addEventListener('click', () => {
      armLedForMove(led.physicalIndex);
    });
    row.querySelector('[data-action="exclude"]').addEventListener('click', () => {
      led.found = false;
      led.x = null;
      led.y = null;
      led.manual = false;
      if (state.placePhysicalIndex === led.physicalIndex) state.placePhysicalIndex = null;
      if (state.pendingMovePhysicalIndex === led.physicalIndex) clearPendingMove();
      updateNavBadge();
      renderReviewTab();
      toast(`Moved LED #${led.physicalIndex} to Not Found (excluded from ledmap.json).`, 'info');
    });

    els.foundLedList.appendChild(row);
  }
}

// Stepper for walking through unfound LEDs one by one
function stepUnfound(delta) {
  const unfound = getUnfoundLeds();
  if (unfound.length === 0) return;
  if (state.unfoundCursor < 0) {
    state.unfoundCursor = delta > 0 ? 0 : unfound.length - 1;
  } else {
    state.unfoundCursor = (state.unfoundCursor + delta + unfound.length) % unfound.length;
  }
  const led = unfound[state.unfoundCursor];
  if (state.manualPlaceMode) {
    armUnfoundForPlacement(led, state.unfoundCursor);
    pulseUnmappedLedWhite(led, { withNeighbors: true });
  } else {
    pulseUnmappedLedWhite(led, { withNeighbors: false });
  }
  const row = els.unfoundLedGrid.querySelector(`[data-phys="${led.physicalIndex}"]`);
  row?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

// Live 2D Wave Test on physical WLED using quantized 2D coordinates
function stopWaveTest() {
  state.waveRunning = false;
  state.waveLiveColors = null;
  els.btnTest2dWave.textContent = 'Run 2D Wave Test on WLED';
  renderReviewCanvas();
}

function hsvToRgb(h, s, v) {
  const i = Math.floor(h * 6);
  const f = h * 6 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  let r, g, b;
  switch (i % 6) {
    case 0: r = v; g = t; b = p; break;
    case 1: r = q; g = v; b = p; break;
    case 2: r = p; g = v; b = t; break;
    case 3: r = p; g = q; b = v; break;
    case 4: r = t; g = p; b = v; break;
    default: r = v; g = p; b = q; break;
  }
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

async function toggle2dWaveTest() {
  if (state.waveRunning) {
    stopWaveTest();
    await turnAllReviewLedsOff();
    return;
  }
  if (!state.builtMap || state.builtMap.placements.length === 0) {
    toast('No mapped LEDs to animate.', 'warn');
    return;
  }

  stopBlink();
  state.waveRunning = true;
  els.btnTest2dWave.textContent = 'Stop 2D Wave Test';

  const { width, height } = state.builtMap.ledmap;
  const placements = state.builtMap.placements;
  const frameDelay = els.protocolSelect.value === 'ddp' ? 55 : 150;

  try {
    // Pass 1: Left-to-Right rainbow band; Pass 2: Top-to-Bottom rainbow band
    const totalFrames = 36;
    for (let f = 0; f < totalFrames && state.waveRunning; f += 1) {
      const horizontal = f < 18;
      const phase = (f % 18) / 17;
      const leds = [];
      const colorMap = new Map();

      for (const p of placements) {
        const coord = horizontal
          ? p.col / Math.max(1, width - 1)
          : p.row / Math.max(1, height - 1);
        const dist = Math.abs(coord - phase);
        let rgb = [0, 0, 0];
        if (dist < 0.22) {
          const intensity = Math.max(0.15, 1 - dist / 0.22);
          rgb = hsvToRgb((coord * 0.75 + phase * 0.4) % 1, 1, intensity);
        }
        colorMap.set(p.physicalIndex, rgb);
        if (rgb[0] + rgb[1] + rgb[2] > 0) {
          leds.push({ relIdx: p.relIdx, physicalIndex: p.physicalIndex, color: rgb });
        }
      }

      state.waveLiveColors = colorMap;
      renderReviewCanvas();
      await sendIlluminate(leds);
      await sleep(frameDelay);
    }
  } catch (err) {
    toast(`2D Wave Test error: ${err.message}`, 'err');
  } finally {
    stopWaveTest();
  }
}

// Export & Direct Upload to WLED
function downloadLedMapJson() {
  if (!state.builtMap?.ledmap) return;
  const filename = els.uploadFilenameSelect.value || 'ledmap.json';
  const jsonText = JSON.stringify(state.builtMap.ledmap, null, 2);
  const blob = new Blob([jsonText], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  toast(`Downloaded ${filename}`, 'ok');
}

function normalizeHostKey(host) {
  return String(host || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/+$/, '');
}

function findWorkingDeviceByHost(host) {
  const key = normalizeHostKey(host);
  if (!key) return null;
  return (
    state.workingDevices.find(
      (d) => normalizeHostKey(d.host) === key || normalizeHostKey(d.ip) === key
    ) || null
  );
}

/**
 * Rebuild the Deploy Target dropdown from the Devices working list + scan host.
 * Preserves the current selection when possible.
 */
function refreshDeployTargetSelect({ preferHost = null } = {}) {
  const sel = els.deployTargetSelect;
  if (!sel) return;

  const prev = sel.value;
  const scanHost = state.scanMeta?.host || '';
  const selectedHost = state.selectedDevice?.host || '';
  const options = [];

  const seen = new Set();
  const addOpt = (value, label) => {
    const key = normalizeHostKey(value);
    if (!key || seen.has(key)) return;
    seen.add(key);
    options.push({ value: String(value).trim(), label });
  };

  for (const dev of state.workingDevices) {
    const host = dev.host || dev.ip;
    if (!host) continue;
    const leds = dev.ledCount != null ? ` · ${dev.ledCount} LEDs` : '';
    const mark =
      selectedHost && normalizeHostKey(selectedHost) === normalizeHostKey(host) ? ' ★' : '';
    addOpt(host, `${dev.name || host} (${host})${leds}${mark}`);
  }

  if (scanHost && !seen.has(normalizeHostKey(scanHost))) {
    addOpt(scanHost, `Scan host · ${scanHost}`);
  }

  addOpt('__custom__', 'Custom host / IP…');

  sel.innerHTML = '';
  if (options.length === 1 && options[0].value === '__custom__') {
    const empty = document.createElement('option');
    empty.value = '';
    empty.textContent = 'Add a device on the Devices tab first';
    sel.appendChild(empty);
  }
  for (const opt of options) {
    const el = document.createElement('option');
    el.value = opt.value;
    el.textContent = opt.label;
    sel.appendChild(el);
  }

  const prefer =
    preferHost ||
    (prev && prev !== '__custom__' ? prev : null) ||
    selectedHost ||
    scanHost ||
    state.workingDevices[0]?.host ||
    '';

  if (prefer && [...sel.options].some((o) => normalizeHostKey(o.value) === normalizeHostKey(prefer))) {
    const match = [...sel.options].find((o) => normalizeHostKey(o.value) === normalizeHostKey(prefer));
    sel.value = match.value;
  } else if (prev && [...sel.options].some((o) => o.value === prev)) {
    sel.value = prev;
  }

  syncDeployTargetCustomVisibility();
  updateDeployTargetHint();
}

function syncDeployTargetCustomVisibility() {
  const isCustom = els.deployTargetSelect?.value === '__custom__';
  if (els.deployTargetCustomWrap) els.deployTargetCustomWrap.hidden = !isCustom;
}

function getDeployTargetSelection() {
  const raw = els.deployTargetSelect?.value || '';
  if (!raw) return null;

  if (raw === '__custom__') {
    const custom = String(els.deployTargetCustomInput?.value || '').trim();
    if (!custom) return null;
    const dev = findWorkingDeviceByHost(custom);
    return {
      host: custom,
      deviceId: dev?.id || custom,
      name: dev?.name || custom,
      ledCount: dev?.ledCount ?? null,
      fromCustom: true,
    };
  }

  const dev = findWorkingDeviceByHost(raw);
  return {
    host: raw,
    deviceId: dev?.id || state.wledStatus?.mac || raw,
    name: dev?.name || raw,
    ledCount: dev?.ledCount ?? null,
    fromCustom: false,
  };
}

function updateDeployTargetHint() {
  if (!els.deployTargetHint) return;
  const target = getDeployTargetSelection();
  const scanHost = state.scanMeta?.host || '';
  const mapLeds = state.scanMeta?.totalLeds || state.builtMap?.stats?.mappedCount || null;
  const gridCells =
    state.builtMap?.ledmap != null
      ? state.builtMap.ledmap.width * state.builtMap.ledmap.height
      : null;

  if (!target?.host) {
    els.deployTargetHint.textContent =
      'Pick any controller in your Devices list — maps are not locked to the scan host.';
    return;
  }

  const parts = [`Will upload to ${target.name} (${target.host})`];
  if (scanHost && normalizeHostKey(scanHost) !== normalizeHostKey(target.host)) {
    parts.push(`scan was from ${scanHost}`);
  }
  if (target.ledCount != null && mapLeds != null && Number(target.ledCount) < Number(mapLeds)) {
    parts.push(`⚠ target reports ${target.ledCount} LEDs but map covers ${mapLeds}`);
  } else if (target.ledCount != null && gridCells != null && Number(target.ledCount) < Number(gridCells)) {
    parts.push(`note: target ${target.ledCount} LEDs · grid ${gridCells} cells`);
  }
  els.deployTargetHint.textContent = parts.join(' · ');
}

async function uploadLedMapToWled() {
  if (!state.builtMap?.ledmap) return;
  refreshDeployTargetSelect();
  const target = getDeployTargetSelection();
  if (!target?.host) {
    toast('Choose a deploy target controller (or enter a custom host).', 'warn');
    return;
  }

  const host = target.host;
  const deviceId = target.deviceId;
  const filename = els.uploadFilenameSelect.value || 'ledmap.json';
  const configure2d = els.configure2dCheckbox.checked;
  const reboot = els.rebootAfterUploadCheckbox.checked;
  const activate = els.activateAfterUploadCheckbox.checked;
  const autoBackup = els.autoBackupBeforeUploadCheckbox.checked;
  const { width, height } = state.builtMap.ledmap;

  stopBlink();
  stopWaveTest();

  els.btnUploadWled.disabled = true;
  els.btnUploadWled.textContent = reboot ? 'Uploading & Rebooting…' : 'Uploading…';
  els.deployStatusBox.hidden = false;
  els.deployStatusBox.textContent =
    `Uploading /${filename} → ${target.name} (${host})` +
    (configure2d ? `, configuring 2D Matrix (${width}×${height})` : '') +
    (reboot ? ', and rebooting WLED (takes ~5s)…' : '…');

  try {
    const result = await api('/api/wled/upload-map', {
      method: 'POST',
      body: JSON.stringify({
        host,
        deviceId,
        filename,
        ledmap: state.builtMap.ledmap,
        configure2d,
        activate,
        reboot,
        autoBackup,
      }),
    });

    const parts = [
      `Uploaded /${result.filename} → ${host} (${result.bytes} bytes${result.verified ? ', verified' : ''})`,
    ];
    if (result.matrixConfigured) parts.push(`2D Matrix set to ${result.width}×${result.height}`);
    if (result.rebooted) parts.push('WLED rebooted');
    if (result.activatedSlot != null) parts.push(`slot #${result.activatedSlot} active`);
    if (result.originalBackup) parts.push('Original backup saved to data/backups/');

    const msg = `${parts.join(' · ')}!`;
    els.deployStatusBox.textContent = msg;
    toast(msg, 'ok', 7000);

    // If we deployed to the currently selected device, refresh its status
    if (
      state.selectedDevice &&
      normalizeHostKey(state.selectedDevice.host) === normalizeHostKey(host)
    ) {
      await refreshSelectedWledStatus(true);
    } else {
      // Opportunistically refresh status for the deploy target if it's in the working list
      const deployedDev = findWorkingDeviceByHost(host);
      if (deployedDev) {
        try {
          await api(`/api/wled/status?host=${encodeURIComponent(host)}`);
        } catch {
          /* ignore */
        }
      }
    }
  } catch (err) {
    els.deployStatusBox.textContent = `Deploy failed: ${err.message}`;
    toast(`Upload failed: ${err.message}`, 'err', 7000);
  } finally {
    els.btnUploadWled.disabled = false;
    els.btnUploadWled.textContent = 'Upload & Configure WLED';
  }
}

// ======================== Backups & Reset to 1D ========================
function getActiveDeviceIdForBackup() {
  return state.selectedDevice?.id || state.wledStatus?.mac || state.selectedDevice?.host || null;
}

async function openBackupDialog() {
  els.backupActionStatus.hidden = true;
  els.backupDialog.showModal();
  await refreshBackupDialogContent();
}

async function refreshBackupDialogContent() {
  const dev = state.selectedDevice;
  const st = state.wledStatus;

  if (!dev) {
    els.backupNoDeviceAlert.hidden = false;
    els.backupManagerContent.hidden = true;
    return;
  }

  els.backupNoDeviceAlert.hidden = false;
  els.backupNoDeviceAlert.hidden = true;
  els.backupManagerContent.hidden = false;

  els.backupDeviceName.textContent = `${st?.name || dev.name} (${dev.host})`;
  const modeStr = st?.is2d && st?.matrix ? `2D Matrix ${st.matrix.w}×${st.matrix.h}` : '1D Strip';
  const mapsStr = st?.existingLedMaps?.length ? st.existingLedMaps.join(', ') : 'None';
  els.backupDeviceDetail.textContent = `Mode: ${modeStr} · LEDs: ${st?.ledCount ?? dev.ledCount ?? '?'} · Maps on WLED: ${mapsStr}`;

  const deviceId = getActiveDeviceIdForBackup();
  try {
    const { backups } = await api(`/api/backups?deviceId=${encodeURIComponent(deviceId)}`);
    renderBackupList(backups || []);
  } catch (err) {
    els.backupList.innerHTML = `<div class="empty-state">Could not load backups: ${escapeHtml(err.message)}</div>`;
  }
}

function renderBackupList(backups) {
  if (!backups.length) {
    els.backupList.innerHTML =
      '<div class="empty-state">No backups saved for this device yet. Click <strong>Backup Now</strong> above (or one is saved automatically before your first upload).</div>';
    return;
  }

  els.backupList.innerHTML = '';
  for (const b of backups) {
    const mode = b.is2d && b.matrix ? `2D (${b.matrix.w}×${b.matrix.h})` : '1D Strip';
    const maps = b.ledmapFiles?.length ? `maps: ${b.ledmapFiles.join(', ')}` : 'no ledmap';
    const when = b.createdAt ? new Date(b.createdAt).toLocaleString() : '';

    const row = document.createElement('div');
    row.className = 'device-item';
    row.innerHTML = `
      <div class="device-meta">
        <div class="device-name">
          <span>${escapeHtml(b.label || b.id)}</span>
          ${b.isOriginal ? '<span class="badge badge-ok">ORIGINAL</span>' : ''}
        </div>
        <div class="device-sub">${escapeHtml(mode)} · ${b.ledCount ?? '?'} LEDs · ${escapeHtml(maps)} · ${escapeHtml(when)}</div>
        <div class="device-sub" style="opacity:0.75">${escapeHtml(b.relativePath || '')}</div>
      </div>
      <div class="btn-group">
        <button type="button" class="btn btn-primary btn-sm" data-action="restore">Revert WLED</button>
        <button type="button" class="btn btn-ghost btn-xs" data-action="delete">Delete</button>
      </div>
    `;

    row.querySelector('[data-action="restore"]').addEventListener('click', () => restoreBackupById(b));
    row.querySelector('[data-action="delete"]').addEventListener('click', async () => {
      try {
        const { backups: updated } = await api(
          `/api/backups/${encodeURIComponent(b.deviceId)}/${encodeURIComponent(b.id)}`,
          { method: 'DELETE' }
        );
        renderBackupList(updated || []);
        toast(`Deleted backup "${b.label}".`, 'info');
      } catch (err) {
        toast(err.message, 'err');
      }
    });

    els.backupList.appendChild(row);
  }
}

async function createBackupNow(e) {
  e.preventDefault();
  if (!state.selectedDevice) return;

  els.btnCreateBackup.disabled = true;
  els.backupActionStatus.hidden = false;
  els.backupActionStatus.textContent = 'Downloading cfg, presets, state & ledmaps from WLED…';

  try {
    const label = els.backupLabelInput.value.trim() || null;
    const { backup, backups } = await api('/api/backups', {
      method: 'POST',
      body: JSON.stringify({
        host: state.selectedDevice.host,
        deviceId: getActiveDeviceIdForBackup(),
        label,
      }),
    });
    els.backupLabelInput.value = '';
    renderBackupList(backups || []);
    els.backupActionStatus.textContent = `Saved backup "${backup.label}" → ${backup.relativePath}`;
    toast(`Backup saved to ${backup.relativePath}`, 'ok', 5000);
  } catch (err) {
    els.backupActionStatus.textContent = `Backup failed: ${err.message}`;
    toast(err.message, 'err');
  } finally {
    els.btnCreateBackup.disabled = false;
  }
}

async function restoreBackupById(backupMeta) {
  if (!state.selectedDevice) return;
  stopBlink();
  stopWaveTest();

  const restorePresets = els.restorePresetsCheckbox.checked;
  els.backupActionStatus.hidden = false;
  els.backupActionStatus.textContent = `Reverting WLED to "${backupMeta.label}", updating 1D/2D settings & rebooting (~6s)…`;

  try {
    const res = await api('/api/wled/restore-backup', {
      method: 'POST',
      body: JSON.stringify({
        host: state.selectedDevice.host,
        deviceId: backupMeta.deviceId,
        backupId: backupMeta.id,
        restorePresets,
      }),
    });

    const msg =
      `Reverted WLED to "${res.label}" (${res.restoredMode})` +
      (res.deletedMaps?.length ? ` · removed ${res.deletedMaps.join(', ')}` : '') +
      (res.restoredMaps?.length ? ` · restored ${res.restoredMaps.join(', ')}` : '') +
      '!';
    els.backupActionStatus.textContent = msg;
    toast(msg, 'ok', 6500);
    await refreshSelectedWledStatus(true);
    await refreshBackupDialogContent();
  } catch (err) {
    els.backupActionStatus.textContent = `Revert failed: ${err.message}`;
    toast(`Revert failed: ${err.message}`, 'err', 6500);
  }
}

async function runResetTo1d(triggerBtn = null) {
  if (!state.selectedDevice) {
    toast('Select a WLED device first.', 'warn');
    return;
  }
  stopBlink();
  stopWaveTest();

  const origLabel = triggerBtn?.textContent;
  if (triggerBtn) {
    triggerBtn.disabled = true;
    triggerBtn.textContent = 'Resetting & Rebooting…';
  }
  els.backupActionStatus.hidden = false;
  els.backupActionStatus.textContent = 'Deleting ledmap file(s), switching WLED to 1D Strip, and rebooting (~6s)…';

  try {
    const res = await api('/api/wled/reset-1d', {
      method: 'POST',
      body: JSON.stringify({
        host: state.selectedDevice.host,
        deleteAllLedMaps: true,
        reboot: true,
      }),
    });

    const deleted = res.deletedMaps?.length ? `Deleted ${res.deletedMaps.join(', ')}. ` : '';
    const msg = `${deleted}WLED reset to normal 1D Strip and rebooted — all LEDs are now ready!`;
    els.backupActionStatus.textContent = msg;
    toast(msg, 'ok', 6500);
    await refreshSelectedWledStatus(true);
    if (els.backupDialog.open) {
      await refreshBackupDialogContent();
    }
  } catch (err) {
    els.backupActionStatus.textContent = `Reset failed: ${err.message}`;
    toast(`Reset failed: ${err.message}`, 'err', 6500);
  } finally {
    if (triggerBtn) {
      triggerBtn.disabled = false;
      triggerBtn.textContent = origLabel;
    }
  }
}

async function saveCurrentScanSession({ quiet = false, auto = false } = {}) {
  if (state.scanResults.length === 0) return null;
  try {
    // Refresh still from live camera if we somehow lost it
    if (!state.snapshotDataUrl && !state.snapshotUrl) {
      const snap = captureScanSnapshotDataUrl(0.9);
      if (snap) state.snapshotDataUrl = snap;
    }

    const side = getSideLabelFromControls(els.reviewSideSelect, els.reviewSideCustomInput);
    if (!state.scanMeta) state.scanMeta = {};
    state.scanMeta.side = side || state.scanMeta.side || '';
    state.scanMeta.scanFlipX = Boolean(els.scanFlipXCheckbox?.checked);
    state.scanMeta.scanFlipY = Boolean(els.scanFlipYCheckbox?.checked);

    const payload = await api('/api/scans', {
      method: 'POST',
      body: JSON.stringify({
        id: state.currentScanId || undefined,
        mapName: els.mapNameInput.value.trim() || state.scanMeta?.deviceName || 'WLED 2D Scan',
        meta: state.scanMeta,
        results: state.scanResults,
        snapshotDataUrl: state.snapshotDataUrl,
        gridConfig: {
          name: els.mapNameInput.value.trim(),
          width: Number(els.gridWidthInput.value),
          height: Number(els.gridHeightInput.value),
          preserveAspect: els.preserveAspectCheckbox.checked,
          flipX: els.flipXCheckbox.checked,
          flipY: els.flipYCheckbox.checked,
        },
      }),
    });

    const saved = payload?.scan;
    if (saved?.id) {
      state.currentScanId = saved.id;
      if (saved.snapshotUrl) {
        state.snapshotUrl = saved.snapshotUrl;
        // Prefer stable file URL over huge data URL after persist
        setSnapshotFromSource(saved.snapshotUrl);
      }
    }
    await loadSavedScans();
    updateSnapshotStatusUI();
    if (!quiet) {
      toast(
        saved?.hasSnapshot || saved?.snapshotUrl
          ? 'Scan + photo saved for offline placement.'
          : 'Scan session saved (no photo — re-scan with camera to capture one).',
        saved?.hasSnapshot || saved?.snapshotUrl ? 'ok' : 'warn'
      );
    } else if (auto && (saved?.hasSnapshot || saved?.snapshotUrl)) {
      toast('Auto-saved scan photo for offline mapping.', 'ok', 3200);
    }
    return saved;
  } catch (err) {
    if (!quiet) toast(`Could not save scan: ${err.message}`, 'err');
    return null;
  }
}

function downloadCurrentSnapshot() {
  const src = getActiveSnapshotSrc();
  if (!src) {
    toast('No scan photo to download.', 'info');
    return;
  }
  const a = document.createElement('a');
  a.href = src;
  a.download = `${(els.mapNameInput.value || 'wled-scan').replace(/[^\w.-]+/g, '_')}-snapshot.jpg`;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

// ======================== Dialogs ========================
async function openPhoneDialog() {
  els.phoneDialog.showModal();
  try {
    const info = await api('/api/server-info');
    els.phoneUrlList.innerHTML = '';
    const urls = info.phoneUrls?.length ? info.phoneUrls : [info.localUrl];
    for (const url of urls) {
      const row = document.createElement('div');
      row.className = 'url-row';
      row.innerHTML = `
        <a href="${escapeHtml(url)}" target="_blank" rel="noopener">${escapeHtml(url)}</a>
        <button type="button" class="btn btn-secondary btn-xs">Copy</button>
      `;
      row.querySelector('button').addEventListener('click', async () => {
        await navigator.clipboard?.writeText(url).catch(() => {});
        toast(`Copied ${url}`, 'ok');
      });
      els.phoneUrlList.appendChild(row);
    }
  } catch {
    els.phoneUrlList.textContent = 'Could not load LAN addresses.';
  }
}

function openJsonDialog() {
  if (!state.builtMap?.ledmap) return;
  const jsonText = JSON.stringify(state.builtMap.ledmap);
  const pretty = JSON.stringify(state.builtMap.ledmap, null, 2);
  els.jsonStatsSummary.textContent =
    `${state.builtMap.ledmap.width}×${state.builtMap.ledmap.height} · ${state.builtMap.stats.mappedCount} mapped LEDs · ${jsonText.length} bytes (minified)`;
  els.rawJsonOutput.textContent = pretty;
  els.jsonDialog.showModal();
}

// Fallback light-dismiss for browsers without native <dialog closedby="any"> (Safari)
if (!('closedBy' in HTMLDialogElement.prototype)) {
  const outside = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = outside(e, dialog);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && outside(e, dialog)) dialog.close();
    });
  }
}

// Reset returnValue on dialog close per modern-web-guidance
for (const dialog of [els.phoneDialog, els.jsonDialog, els.backupDialog]) {
  dialog.addEventListener('close', () => {
    dialog.returnValue = '';
  });
}

// ======================== Remote Phone Camera & Desktop Control ========================
function getDeviceShortLabel() {
  const ua = navigator.userAgent || '';
  if (/iPhone/i.test(ua)) return 'iPhone Camera';
  if (/iPad/i.test(ua)) return 'iPad Camera';
  if (/Android/i.test(ua)) return 'Android Camera';
  return 'Remote Camera';
}

function applySettingsLocally(s) {
  if (!s) return;
  if (s.threshold != null) {
    els.thresholdSlider.value = String(s.threshold);
    els.thresholdVal.textContent = String(s.threshold);
  }
  if (s.settleMs != null) {
    els.settleSlider.value = String(s.settleMs);
    els.settleVal.textContent = `${s.settleMs} ms`;
  }
  if (s.brightness != null) {
    els.brightnessSlider.value = String(s.brightness);
    els.brightnessVal.textContent = String(s.brightness);
  }
  if (s.protocol) {
    els.protocolSelect.value = s.protocol;
  }
  if (Array.isArray(s.color) && s.color.length === 3) {
    const val = s.color.join(',');
    if (Array.from(els.ledColorSelect.options).some((o) => o.value === val)) {
      els.ledColorSelect.value = val;
    }
  }
  if (typeof s.periodicDark === 'boolean') {
    els.periodicDarkCheckbox.checked = s.periodicDark;
  }
}

async function sendRemoteCommand(type, payload = {}) {
  if (!state.remote.controlledCameraId) {
    throw new Error('No remote camera connected');
  }
  return api('/api/remote/command', {
    method: 'POST',
    body: JSON.stringify({
      cameraId: state.remote.controlledCameraId,
      type,
      payload,
    }),
  });
}

function emitCameraEvent(eventType, payload = {}) {
  if (!state.remote.sharingAsCamera) return;
  fetch('/api/remote/camera-event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      cameraId: TAB_CLIENT_ID,
      eventType,
      payload,
    }),
  }).catch(() => {});
}

function scheduleRemoteSettingsSync() {
  if (!isControllingRemote()) return;
  clearTimeout(state.remote.settingsSyncTimer);
  state.remote.settingsSyncTimer = setTimeout(() => {
    sendRemoteCommand('update-settings', {
      threshold: Number(els.thresholdSlider.value),
      settleMs: Number(els.settleSlider.value),
      brightness: Number(els.brightnessSlider.value),
      protocol: els.protocolSelect.value,
      color: getScanColorRgb(),
      periodicDark: els.periodicDarkCheckbox.checked,
    }).catch(() => {});
  }, 150);
}

function updateRemoteBarUI() {
  // 1. Phone sharing its camera
  if (state.remote.sharingAsCamera) {
    els.remoteCameraBar.hidden = false;
    els.remoteCameraBar.classList.remove('controlling');
    const w = state.remote.watchers;
    els.remoteBarText.textContent =
      `Sharing Camera Live — ${w > 0 ? `${w} desktop controller connected` : 'Open this app on your laptop/desktop to control remotely'}`;
    els.btnUseRemoteCamera.hidden = true;
    els.btnDisconnectRemote.hidden = false;
    els.btnDisconnectRemote.textContent = 'Stop Sharing';
    els.btnShareRemoteCamera.textContent = 'Stop Sharing';
    els.btnShareRemoteCamera.classList.remove('btn-secondary');
    els.btnShareRemoteCamera.classList.add('btn-success');
    els.placeholderRemoteAction.hidden = true;
    return;
  }

  els.btnShareRemoteCamera.textContent = 'Share Remote';
  els.btnShareRemoteCamera.classList.remove('btn-success');
  els.btnShareRemoteCamera.classList.add('btn-secondary');

  // 2. Desktop actively controlling a remote phone camera
  if (isControllingRemote() && state.remote.controlledCamera) {
    const c = state.remote.controlledCamera;
    els.remoteCameraBar.hidden = false;
    els.remoteCameraBar.classList.add('controlling');
    els.remoteBarText.textContent = `Controlling Remote: ${c.label} (${c.width}×${c.height})`;
    els.btnUseRemoteCamera.hidden = true;
    els.btnDisconnectRemote.hidden = false;
    els.btnDisconnectRemote.textContent = 'Disconnect';
    els.placeholderRemoteAction.hidden = true;
    return;
  }

  // 3. Remote camera detected on network (available to connect!)
  const available = state.remote.availableCameras;
  if (available.length > 0) {
    const c = available[0];
    els.remoteCameraBar.hidden = false;
    els.remoteCameraBar.classList.remove('controlling');
    els.remoteBarText.textContent = `Remote Camera Ready: ${c.label} (${c.width}×${c.height})`;
    els.btnUseRemoteCamera.hidden = false;
    els.btnDisconnectRemote.hidden = true;
    els.placeholderRemoteAction.hidden = camera.isRunning;
    return;
  }

  els.remoteCameraBar.hidden = true;
  els.placeholderRemoteAction.hidden = true;
}

async function pushOnePreviewFrame() {
  if (!state.remote.sharingAsCamera || !camera.isRunning || state.remote.frameInFlight) return;
  if (state.remote.watchers <= 0) return;

  state.remote.frameInFlight = true;
  try {
    const shot = await camera.capturePreviewJpegBlob(520, 0.56);
    if (!shot || !state.remote.sharingAsCamera) return;
    const res = await fetch(
      `/api/remote/camera/${encodeURIComponent(TAB_CLIENT_ID)}/frame?w=${shot.width}&h=${shot.height}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'image/jpeg' },
        body: shot.blob,
      }
    );
    if (res.ok) {
      const data = await res.json().catch(() => null);
      if (data && typeof data.watchers === 'number') {
        state.remote.watchers = data.watchers;
      }
    }
  } catch {
    // Ignore transient Wi-Fi hiccup
  } finally {
    state.remote.frameInFlight = false;
  }
}

async function handleIncomingCameraCommand(cmd) {
  if (!cmd || !cmd.type) return;
  const payload = cmd.payload || {};

  switch (cmd.type) {
    case 'set-roi':
      state.roi = payload.roi || null;
      els.btnClearRoi.hidden = !state.roi;
      redrawCameraOverlay();
      break;

    case 'update-settings':
      applySettingsLocally(payload);
      break;

    case 'lock-camera': {
      state.cameraLocked = Boolean(payload.lock);
      const res = await camera.tryLockCameraSettings(state.cameraLocked);
      if (res.supported) {
        els.btnLockCamera.textContent = state.cameraLocked ? 'Unlock Exp' : 'Lock Exp';
      } else {
        state.cameraLocked = false;
      }
      emitCameraEvent('camera-lock-result', {
        locked: state.cameraLocked,
        supported: res.supported,
        applied: res.applied || [],
      });
      break;
    }

    case 'test-detect':
      if (!state.isScanning) {
        runTestSingleLedDetection(payload);
      }
      break;

    case 'start-scan':
      if (!state.isScanning) {
        startScan(payload);
      }
      break;

    case 'pause-scan':
      if (state.isScanning) {
        state.isPaused = Boolean(payload.paused);
        els.btnPauseScan.textContent = state.isPaused ? 'Resume' : 'Pause';
      }
      break;

    case 'stop-scan':
      if (state.isScanning) {
        state.abortScan = true;
        state.isPaused = false;
      }
      break;

    default:
      break;
  }
}

async function startSharingRemoteCamera() {
  if (state.remote.sharingAsCamera) {
    await stopSharingRemoteCamera(false);
    return;
  }

  if (!camera.isRunning) {
    const started = await startOrStopCamera();
    if (!started) return;
  }

  await camera.acquireWakeLock();

  // Open SSE channel for receiving commands from desktop controller
  const sse = new EventSource(`/api/remote/events?role=camera&clientId=${encodeURIComponent(TAB_CLIENT_ID)}`);
  state.remote.cameraSse = sse;
  state.remote.sharingAsCamera = true;

  sse.addEventListener('connected', (ev) => {
    try {
      const data = JSON.parse(ev.data);
      state.remote.watchers = data.watchers || 0;
      updateRemoteBarUI();
    } catch { /* ignore */ }
  });

  sse.addEventListener('watchers', (ev) => {
    try {
      const data = JSON.parse(ev.data);
      state.remote.watchers = data.watchers || 0;
      updateRemoteBarUI();
      if (state.remote.watchers > 0) {
        pushOnePreviewFrame();
      }
    } catch { /* ignore */ }
  });

  sse.addEventListener('command', (ev) => {
    try {
      const cmd = JSON.parse(ev.data);
      handleIncomingCameraCommand(cmd);
    } catch { /* ignore */ }
  });

  const reg = await api('/api/remote/camera/register', {
    method: 'POST',
    body: JSON.stringify({
      clientId: TAB_CLIENT_ID,
      label: getDeviceShortLabel(),
      width: els.cameraVideo.videoWidth || camera.analysisWidth || 640,
      height: els.cameraVideo.videoHeight || camera.analysisHeight || 480,
      frameAspect: camera.frameAspect,
    }),
  });
  state.remote.watchers = reg.watchers || 0;

  // Send initial preview frame right away, then stream at ~3 fps while watched
  pushOnePreviewFrame();
  state.remote.frameTimer = setInterval(pushOnePreviewFrame, 340);

  updateRemoteBarUI();
  toast('Remote Camera is LIVE! Place your phone and control everything from your desktop.', 'ok', 6000);
}

async function stopSharingRemoteCamera(silent = false) {
  if (!state.remote.sharingAsCamera) return;
  state.remote.sharingAsCamera = false;

  if (state.remote.frameTimer) {
    clearInterval(state.remote.frameTimer);
    state.remote.frameTimer = null;
  }
  if (state.remote.cameraSse) {
    state.remote.cameraSse.close();
    state.remote.cameraSse = null;
  }

  await api('/api/remote/camera/unregister', {
    method: 'POST',
    body: JSON.stringify({ clientId: TAB_CLIENT_ID }),
  }).catch(() => {});

  if (!state.isScanning) {
    await camera.releaseWakeLock();
  }
  updateRemoteBarUI();
  if (!silent) toast('Stopped sharing remote camera.', 'info');
}

function loadNextRemoteFrame(cameraId, seq) {
  if (state.remote.controlledCameraId !== cameraId) return;
  if (state.remote.imgLoading) {
    state.remote.pendingFrameSeq = seq;
    return;
  }
  state.remote.imgLoading = true;
  state.remote.pendingFrameSeq = null;
  els.remoteCameraFeed.src = `/api/remote/camera/${encodeURIComponent(cameraId)}/frame?seq=${seq}&t=${Date.now()}`;
}

els.remoteCameraFeed.addEventListener('load', () => {
  state.remote.imgLoading = false;
  if (els.remoteCameraFeed.naturalWidth && els.remoteCameraFeed.naturalHeight) {
    els.cameraContainer.style.aspectRatio = `${els.remoteCameraFeed.naturalWidth} / ${els.remoteCameraFeed.naturalHeight}`;
    if (state.remote.controlledCamera) {
      state.remote.controlledCamera.frameAspect =
        els.remoteCameraFeed.naturalWidth / els.remoteCameraFeed.naturalHeight;
    }
    redrawCameraOverlay();
  }
  if (state.remote.pendingFrameSeq != null && state.remote.controlledCameraId) {
    const nextSeq = state.remote.pendingFrameSeq;
    state.remote.pendingFrameSeq = null;
    loadNextRemoteFrame(state.remote.controlledCameraId, nextSeq);
  }
});

els.remoteCameraFeed.addEventListener('error', () => {
  state.remote.imgLoading = false;
});

function connectRemoteCamera(cam = null) {
  const target = cam || state.remote.availableCameras[0];
  if (!target) {
    toast('No remote camera online right now.', 'warn');
    return;
  }

  if (camera.isRunning) {
    camera.stop();
    els.btnToggleCamera.textContent = 'Start Camera';
  }

  state.remote.controlledCameraId = target.id;
  state.remote.controlledCamera = { ...target };
  els.cameraVideo.hidden = true;
  els.remoteCameraFeed.hidden = false;
  els.cameraPlaceholder.hidden = true;

  if (target.width && target.height) {
    els.cameraContainer.style.aspectRatio = `${target.width} / ${target.height}`;
  }

  updateRemoteBarUI();
  loadNextRemoteFrame(target.id, target.frameSeq || Date.now());
  redrawCameraOverlay();
  toast(`Connected to ${target.label}! You can now run scans from this screen.`, 'ok', 4500);
}

function disconnectRemoteCamera(silent = false) {
  if (!state.remote.controlledCameraId) return;
  state.remote.controlledCameraId = null;
  state.remote.controlledCamera = null;
  state.remote.imgLoading = false;
  state.remote.pendingFrameSeq = null;
  els.remoteCameraFeed.hidden = true;
  els.remoteCameraFeed.removeAttribute('src');
  els.cameraVideo.hidden = false;
  els.cameraPlaceholder.hidden = camera.isRunning;
  updateRemoteBarUI();
  redrawCameraOverlay();
  if (!silent) toast('Disconnected from remote camera.', 'info');
}

function initRemoteController() {
  if (state.remote.controllerSse) return;
  const sse = new EventSource(`/api/remote/events?role=controller&clientId=${encodeURIComponent(TAB_CLIENT_ID)}`);
  state.remote.controllerSse = sse;

  sse.addEventListener('cameras', (ev) => {
    try {
      const data = JSON.parse(ev.data);
      const prevCount = state.remote.availableCameras.length;
      const others = (data.cameras || []).filter((c) => c.id !== TAB_CLIENT_ID);
      state.remote.availableCameras = others;

      if (state.remote.controlledCameraId) {
        const match = others.find((c) => c.id === state.remote.controlledCameraId);
        if (match) {
          state.remote.controlledCamera = { ...match };
        }
      } else if (prevCount === 0 && others.length > 0 && !state.remote.sharingAsCamera) {
        toast(`Remote phone camera online (${others[0].label})! Open Scan → Use Remote Camera.`, 'ok', 5500);
      }
      updateRemoteBarUI();
    } catch { /* ignore */ }
  });

  sse.addEventListener('camera-disconnected', (ev) => {
    try {
      const data = JSON.parse(ev.data);
      if (data.cameraId && data.cameraId === state.remote.controlledCameraId) {
        disconnectRemoteCamera(true);
        if (state.isScanning) {
          state.isScanning = false;
          setScanUiRunning(false);
          els.scanStateBadge.textContent = 'DISCONNECTED';
          els.scanStateBadge.className = 'hud-pill paused';
        }
        toast('Remote phone camera disconnected.', 'warn', 5000);
      }
    } catch { /* ignore */ }
  });

  sse.addEventListener('camera-frame', (ev) => {
    try {
      const data = JSON.parse(ev.data);
      if (data.cameraId === state.remote.controlledCameraId) {
        loadNextRemoteFrame(data.cameraId, data.seq);
      }
    } catch { /* ignore */ }
  });

  sse.addEventListener('camera-lock-result', (ev) => {
    try {
      const data = JSON.parse(ev.data);
      if (data.cameraId !== state.remote.controlledCameraId) return;
      state.cameraLocked = Boolean(data.locked);
      if (data.supported) {
        els.btnLockCamera.textContent = state.cameraLocked ? 'Unlock Exp' : 'Lock Exp';
        toast(state.cameraLocked ? `Remote camera locked: ${(data.applied || []).join(', ')}` : 'Remote camera unlocked.', 'ok');
      } else {
        toast('Manual exposure lock is not exposed by the remote phone browser (periodic dark refresh will still compensate).', 'info', 4500);
      }
    } catch { /* ignore */ }
  });

  sse.addEventListener('test-detect-result', (ev) => {
    try {
      const data = JSON.parse(ev.data);
      if (data.cameraId !== state.remote.controlledCameraId) return;
      els.btnTestDetect.disabled = false;
      els.testDetectResult.innerHTML = data.resultHtml || 'Remote test finished.';
      state.activeMarker = data.activeMarker || null;
      if (data.heatmapDataUrl) {
        const img = new Image();
        img.onload = () => {
          state.heatmap = { image: img };
          redrawCameraOverlay();
        };
        img.src = data.heatmapDataUrl;
      } else {
        redrawCameraOverlay();
      }
      setTimeout(() => {
        if (!state.isScanning) {
          state.heatmap = null;
          redrawCameraOverlay();
        }
      }, 5500);
    } catch { /* ignore */ }
  });

  sse.addEventListener('test-detect-error', (ev) => {
    try {
      const data = JSON.parse(ev.data);
      if (data.cameraId !== state.remote.controlledCameraId) return;
      els.btnTestDetect.disabled = false;
      els.testDetectResult.textContent = `Remote test failed: ${data.error}`;
      toast(data.error || 'Remote test failed', 'err');
    } catch { /* ignore */ }
  });

  sse.addEventListener('scan-status', (ev) => {
    try {
      const data = JSON.parse(ev.data);
      if (data.cameraId !== state.remote.controlledCameraId) return;
      if (data.stateBadge) {
        els.scanStateBadge.textContent = data.stateBadge;
        els.scanStateBadge.className = data.isPaused ? 'hud-pill paused' : 'hud-pill scanning';
      }
      if (data.progressLabel) {
        els.progressLabel.textContent = data.progressLabel;
      }
      if (data.scanMeta) {
        state.scanMeta = data.scanMeta;
      }
    } catch { /* ignore */ }
  });

  sse.addEventListener('scan-progress', (ev) => {
    try {
      const data = JSON.parse(ev.data);
      if (data.cameraId !== state.remote.controlledCameraId) return;

      if (data.latestRecord) {
        const idx = state.scanResults.findIndex((r) => r.physicalIndex === data.latestRecord.physicalIndex);
        if (idx >= 0) state.scanResults[idx] = data.latestRecord;
        else state.scanResults.push(data.latestRecord);
      }
      state.activeMarker = data.activeMarker || null;
      if (data.stateBadge) {
        els.scanStateBadge.textContent = data.stateBadge;
        els.scanStateBadge.className = 'hud-pill scanning';
      }
      if (data.progressLabel) {
        els.progressLabel.textContent = data.progressLabel;
      }
      updateScanProgressUI(
        data.doneCount,
        data.totalCount,
        data.currentPhysicalIdx,
        data.foundCount,
        data.unfoundCount,
        data.startTimeMs,
        data.lastPeakDelta
      );
      redrawCameraOverlay();
    } catch { /* ignore */ }
  });

  sse.addEventListener('scan-complete', (ev) => {
    try {
      const data = JSON.parse(ev.data);
      if (data.cameraId !== state.remote.controlledCameraId) return;

      state.isScanning = false;
      state.isPaused = false;
      setScanUiRunning(false);
      state.activeMarker = null;
      state.rescanQueue = null;
      updateRescanBannerUI();

      if (data.scanMeta) state.scanMeta = data.scanMeta;
      if (Array.isArray(data.scanResults)) {
        state.scanResults = data.scanResults;
      }
      if (data.snapshotDataUrl) {
        state.snapshotDataUrl = data.snapshotDataUrl;
        const img = new Image();
        img.onload = () => {
          state.snapshotImage = img;
          if (state.activeTab === 'review') renderReviewCanvas();
        };
        img.src = state.snapshotDataUrl;
      }
      redrawCameraOverlay();

      if (data.aborted) {
        els.scanStateBadge.textContent = 'STOPPED';
        els.scanStateBadge.className = 'hud-pill paused';
        els.progressLabel.textContent = `Remote scan stopped (${getFoundLeds().length} found so far).`;
      } else {
        const foundCnt = getFoundLeds().length;
        const unfoundCnt = getUnfoundLeds().length;
        els.scanStateBadge.textContent = 'COMPLETE';
        els.scanStateBadge.className = 'hud-pill scanning';
        els.progressLabel.textContent = `Remote scan complete! ${foundCnt} visible, ${unfoundCnt} not found.`;
        els.statEta.textContent = 'Done';
        els.btnGoToReview.hidden = false;

        if (!data.isRescan) {
          els.mapNameInput.value = `${state.scanMeta?.deviceName || 'WLED'} 2D`.slice(0, 38);
          autoFitGridDimensions();
        } else {
          rebuildMapAndRender();
        }
        toast(`Remote scan finished: ${foundCnt} LEDs mapped, ${unfoundCnt} not found.`, 'ok', 5500);
      }

      if (state.scanResults.length > 0) {
        els.btnGoToReview.hidden = false;
        updateNavBadge();
      }
    } catch { /* ignore */ }
  });

  sse.addEventListener('scan-error', (ev) => {
    try {
      const data = JSON.parse(ev.data);
      if (data.cameraId !== state.remote.controlledCameraId) return;
      state.isScanning = false;
      state.isPaused = false;
      setScanUiRunning(false);
      els.scanStateBadge.textContent = 'ERROR';
      els.scanStateBadge.className = 'hud-pill paused';
      els.progressLabel.textContent = `Remote scan error: ${data.error}`;
      toast(`Remote scan error: ${data.error}`, 'err', 6000);
    } catch { /* ignore */ }
  });
}

window.addEventListener('beforeunload', () => {
  if (state.remote.sharingAsCamera && navigator.sendBeacon) {
    const blob = new Blob([JSON.stringify({ clientId: TAB_CLIENT_ID })], { type: 'application/json' });
    navigator.sendBeacon('/api/remote/camera/unregister', blob);
  }
});

// ======================== Event Wiring ========================
els.btnOpenBackups.addEventListener('click', openBackupDialog);
els.btnScanOpenBackups.addEventListener('click', openBackupDialog);
els.btnReviewBackups.addEventListener('click', openBackupDialog);
els.btnScanReset1d.addEventListener('click', () => runResetTo1d(els.btnScanReset1d));
els.btnResetTo1d.addEventListener('click', () => runResetTo1d(els.btnResetTo1d));
els.btnBackupRefreshDevice.addEventListener('click', async () => {
  await refreshSelectedWledStatus(true);
  await refreshBackupDialogContent();
});
els.createBackupForm.addEventListener('submit', createBackupNow);
els.btnPhoneConnect.addEventListener('click', openPhoneDialog);
els.manualAddForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const host = els.manualHostInput.value.trim();
  if (!host) return;
  await addDeviceToWorkingList(host);
  els.manualHostInput.value = '';
});
els.btnRefreshWorking.addEventListener('click', loadWorkingDevices);
els.btnDiscoverMdns.addEventListener('click', () => runDiscovery(false));
els.btnDiscoverSubnet.addEventListener('click', () => runDiscovery(true));

// Scan & Remote Camera controls
els.btnToggleCamera.addEventListener('click', startOrStopCamera);
els.btnShareRemoteCamera.addEventListener('click', startSharingRemoteCamera);
els.btnUseRemoteCamera.addEventListener('click', () => connectRemoteCamera());
els.btnPlaceholderConnectRemote.addEventListener('click', () => connectRemoteCamera());
els.btnDisconnectRemote.addEventListener('click', () => {
  if (state.remote.sharingAsCamera) {
    stopSharingRemoteCamera(false);
  } else {
    disconnectRemoteCamera(false);
  }
});

els.cameraSelect.addEventListener('change', async () => {
  if (camera.isRunning) {
    try {
      await camera.start(els.cameraSelect.value);
      syncViewportAspect();
      redrawCameraOverlay();
      if (state.remote.sharingAsCamera) {
        await api('/api/remote/camera/register', {
          method: 'POST',
          body: JSON.stringify({
            clientId: TAB_CLIENT_ID,
            label: getDeviceShortLabel(),
            width: els.cameraVideo.videoWidth || 640,
            height: els.cameraVideo.videoHeight || 480,
            frameAspect: camera.frameAspect,
          }),
        }).catch(() => {});
        pushOnePreviewFrame();
      }
    } catch (err) {
      toast(err.message, 'err');
    }
  }
});

els.btnLockCamera.addEventListener('click', async () => {
  if (!hasActiveCameraSource()) {
    toast('Start local camera or connect a remote camera first.', 'warn');
    return;
  }
  state.cameraLocked = !state.cameraLocked;
  if (isControllingRemote()) {
    try {
      await sendRemoteCommand('lock-camera', { lock: state.cameraLocked });
    } catch (err) {
      toast(err.message, 'err');
    }
    return;
  }
  const res = await camera.tryLockCameraSettings(state.cameraLocked);
  if (res.supported) {
    els.btnLockCamera.textContent = state.cameraLocked ? 'Unlock Exp' : 'Lock Exp';
    toast(state.cameraLocked ? `Locked: ${res.applied.join(', ')}` : 'Camera exposure/focus unlocked.', 'ok');
  } else {
    state.cameraLocked = false;
    toast('Manual exposure lock is not exposed by this browser/camera (periodic dark refresh will still compensate).', 'info', 4500);
  }
});

els.btnToggleRoi.addEventListener('click', () => {
  if (!hasActiveCameraSource()) {
    toast('Start local camera or connect a remote camera first to draw an ROI crop box.', 'warn');
    return;
  }
  state.roiDrawingMode = !state.roiDrawingMode;
  els.cameraContainer.classList.toggle('roi-drawing', state.roiDrawingMode);
  els.btnToggleRoi.classList.toggle('btn-primary', state.roiDrawingMode);
  els.btnToggleRoi.classList.toggle('btn-ghost', !state.roiDrawingMode);
  if (state.roiDrawingMode) {
    toast('Drag a rectangle over your tree/LEDs on the camera preview.', 'info');
  }
});

els.btnClearRoi.addEventListener('click', () => {
  state.roi = null;
  els.btnClearRoi.hidden = true;
  redrawCameraOverlay();
  if (isControllingRemote()) {
    sendRemoteCommand('set-roi', { roi: null }).catch(() => {});
  }
  toast('Cleared scan ROI.', 'info');
});

els.btnReloadWledStatus.addEventListener('click', () => refreshSelectedWledStatus(false));
els.segmentSelect.addEventListener('change', updateScopeSummary);
els.scanSideSelect?.addEventListener('change', () => {
  syncSideCustomVisibility(els.scanSideSelect, els.scanSideCustomWrap);
});
els.reviewSideSelect?.addEventListener('change', () => {
  syncSideCustomVisibility(els.reviewSideSelect, els.reviewSideCustomWrap);
  if (!state.scanMeta) state.scanMeta = {};
  state.scanMeta.side = getSideLabelFromControls(els.reviewSideSelect, els.reviewSideCustomInput);
  if (els.reviewScopeLabel) {
    const side = state.scanMeta.side ? ` · ${state.scanMeta.side}` : '';
    els.reviewScopeLabel.textContent = `${state.scanMeta.scopeLabel || 'Scan'}${side}`;
  }
});
els.reviewSideCustomInput?.addEventListener('change', () => {
  if (!state.scanMeta) state.scanMeta = {};
  state.scanMeta.side = getSideLabelFromControls(els.reviewSideSelect, els.reviewSideCustomInput);
});
els.btnMergeSelectedScans?.addEventListener('click', () => {
  mergeSelectedScanSessions().catch((err) => toast(err.message, 'err'));
});
els.mergeLayoutSelect?.addEventListener('change', updateMergeSelectedButton);
els.scanFlipXCheckbox?.addEventListener('change', () => {
  if (!state.scanMeta) state.scanMeta = {};
  state.scanMeta.scanFlipX = Boolean(els.scanFlipXCheckbox.checked);
});
els.scanFlipYCheckbox?.addEventListener('change', () => {
  if (!state.scanMeta) state.scanMeta = {};
  state.scanMeta.scanFlipY = Boolean(els.scanFlipYCheckbox.checked);
});
els.mergePanelAdjustList?.addEventListener('click', (ev) => {
  handleMergePanelAdjustClick(ev).catch((err) => toast(err.message, 'err'));
});

els.btnAimAllOn.addEventListener('click', () => runAimAll(true));
els.btnAimAllOff.addEventListener('click', () => runAimAll(false));
els.btnAimRestore.addEventListener('click', restoreWledNow);
els.btnTestDetect.addEventListener('click', () => runTestSingleLedDetection(null));

els.thresholdSlider.addEventListener('input', () => {
  els.thresholdVal.textContent = els.thresholdSlider.value;
  scheduleRemoteSettingsSync();
});
els.settleSlider.addEventListener('input', () => {
  els.settleVal.textContent = `${els.settleSlider.value} ms`;
  scheduleRemoteSettingsSync();
});
els.brightnessSlider.addEventListener('input', () => {
  els.brightnessVal.textContent = els.brightnessSlider.value;
  scheduleRemoteSettingsSync();
});
els.ledColorSelect.addEventListener('change', scheduleRemoteSettingsSync);
els.periodicDarkCheckbox.addEventListener('change', scheduleRemoteSettingsSync);
els.protocolSelect.addEventListener('change', () => {
  if (els.protocolSelect.value === 'ddp' && Number(els.settleSlider.value) > 150) {
    els.settleSlider.value = '110';
    els.settleVal.textContent = '110 ms';
  } else if (els.protocolSelect.value === 'http' && Number(els.settleSlider.value) < 150) {
    els.settleSlider.value = '200';
    els.settleVal.textContent = '200 ms';
  }
  scheduleRemoteSettingsSync();
});

els.btnStartScan.addEventListener('click', () => startScan(null));
els.btnPauseScan.addEventListener('click', () => {
  state.isPaused = !state.isPaused;
  els.btnPauseScan.textContent = state.isPaused ? 'Resume' : 'Pause';
  if (isControllingRemote()) {
    sendRemoteCommand('pause-scan', { paused: state.isPaused }).catch((err) => toast(err.message, 'err'));
  }
});
els.btnStopScan.addEventListener('click', () => {
  if (isControllingRemote()) {
    sendRemoteCommand('stop-scan', {}).catch((err) => toast(err.message, 'err'));
    return;
  }
  state.abortScan = true;
  state.isPaused = false;
});
els.btnCancelRescanMode.addEventListener('click', () => {
  state.rescanQueue = null;
  updateRescanBannerUI();
});

// Review controls
els.btnSaveScan.addEventListener('click', () => saveCurrentScanSession());
els.btnDownloadSnapshot.addEventListener('click', downloadCurrentSnapshot);
els.btnReviewRestore.addEventListener('click', restoreWledNow);
els.btnManualPlace.addEventListener('click', () => {
  if (state.manualPlaceMode && isMoveInteractMode() && state.placePhysicalIndex != null) {
    exitManualPlaceMode();
    return;
  }
  const unfound = getUnfoundLeds();
  if (unfound.length === 0) {
    setPreviewInteractMode('move');
    toast('Move mode on — tap a mapped LED to relocate it.', 'info', 2800);
    return;
  }
  let seed = unfound.find((u) => u.physicalIndex === state.litPhysicalIndex) || unfound[0];
  const seedIdx = unfound.findIndex((u) => u.physicalIndex === seed.physicalIndex);
  state.unfoundCursor = seedIdx;
  enterManualPlaceMode(seed.physicalIndex);
  pulseUnmappedLedWhite(seed, { withNeighbors: true });
});
els.btnCancelManualPlace.addEventListener('click', () => exitManualPlaceMode());
els.btnInteractIlluminate?.addEventListener('click', () => setPreviewInteractMode('illuminate'));
els.btnInteractMove?.addEventListener('click', () => setPreviewInteractMode('move'));
els.showSurroundingCheckbox?.addEventListener('change', () => {
  state.showSurroundingWhilePlacing = Boolean(els.showSurroundingCheckbox.checked);
  renderReviewCanvas();
  if (state.manualPlaceMode && state.placePhysicalIndex != null) {
    const led = state.scanResults.find((r) => r.physicalIndex === state.placePhysicalIndex);
    if (led) pulseUnmappedLedWhite(led, { withNeighbors: true });
  }
});
els.btnConfirmMove.addEventListener('click', confirmPendingMove);
els.btnCancelConfirmMove.addEventListener('click', () => {
  clearPendingMove();
  updateManualPlaceBanner();
  renderReviewCanvas();
  toast('Move cancelled.', 'info');
});
els.btnEstimateAllUnfound.addEventListener('click', estimateAllUnfoundToFound);
els.btnLightAllUnfound.addEventListener('click', illuminateAllUnfound);
els.btnLightCompare.addEventListener('click', illuminateCompareFoundVsUnfound);
els.btnLightOff.addEventListener('click', turnAllReviewLedsOff);
els.btnPrevUnfound.addEventListener('click', () => stepUnfound(-1));
els.btnNextUnfound.addEventListener('click', () => stepUnfound(1));
els.foundSortSelect.addEventListener('change', () => renderFoundList(getFoundLeds()));

els.btnRescanUnfound.addEventListener('click', () => {
  const unfound = getUnfoundLeds();
  if (unfound.length === 0) return;
  stopBlink();
  stopWaveTest();
  if (state.manualPlaceMode) exitManualPlaceMode({ silent: true });
  state.rescanQueue = unfound.map((u) => ({ physicalIndex: u.physicalIndex, relIdx: u.relIdx }));
  updateRescanBannerUI();
  switchTab('scan');
  toast(`Queued ${unfound.length} unfound LEDs for re-scan. Lower threshold or raise brightness if needed.`, 'info', 4500);
});

els.btnShowMatrix.addEventListener('click', () => setReviewPreviewMode('matrix'));
els.btnTheaterMode?.addEventListener('click', () => toggleTheaterMode());
els.btnPopoutMatrix?.addEventListener('click', () => openMatrixPopout());
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && state.theaterMode) {
    e.preventDefault();
    setTheaterMode(false);
  }
});
window.addEventListener('resize', () => {
  if (!state.theaterMode) return;
  syncTheaterCanvasMetrics();
  if (state.activeTab === 'review') renderReviewCanvas();
});
els.btnShowSnapshot.addEventListener('click', () => setReviewPreviewMode('snapshot'));

// Matrix interactive hover & click (Illuminate vs Move)
els.matrixCanvas.addEventListener('pointermove', (e) => {
  if (!state.builtMap) return;
  const hit = hitTestMatrixCell(els.matrixCanvas, e.clientX, e.clientY, state.builtMap);
  if (!hit) return;
  if (isMoveInteractMode()) {
    if (state.placePhysicalIndex != null) {
      els.matrixHoverInfo.textContent =
        hit.physicalIndex >= 0
          ? `Move LED #${state.placePhysicalIndex} → cell (${hit.col}, ${hit.row}) (currently #${hit.physicalIndex}) · ←↑↓→ also nudge`
          : `Move LED #${state.placePhysicalIndex} → empty cell (${hit.col}, ${hit.row}) · ←↑↓→ also nudge`;
    } else if (hit.physicalIndex >= 0) {
      els.matrixHoverInfo.textContent = `Cell (${hit.col}, ${hit.row}) → LED #${hit.physicalIndex} (click to select for Move)`;
    } else {
      els.matrixHoverInfo.textContent = `Cell (${hit.col}, ${hit.row}) → empty — select an LED first`;
    }
    return;
  }
  if (hit.physicalIndex >= 0) {
    els.matrixHoverInfo.textContent = `Cell (${hit.col}, ${hit.row}) → Physical LED #${hit.physicalIndex} (click to illuminate)`;
  } else {
    els.matrixHoverInfo.textContent = `Cell (${hit.col}, ${hit.row}) → Empty (-1)`;
  }
});

els.matrixCanvas.addEventListener('click', (e) => {
  if (!state.builtMap) return;
  const hit = hitTestMatrixCell(els.matrixCanvas, e.clientX, e.clientY, state.builtMap);
  if (!hit) return;

  if (isMoveInteractMode()) {
    if (state.placePhysicalIndex != null) {
      const norm = matrixCellToCameraNorm(hit.col, hit.row);
      applyManualPlacement(state.placePhysicalIndex, norm.x, norm.y, { advance: false });
      els.matrixHoverInfo.textContent = `Moved LED #${state.placePhysicalIndex} → (${hit.col}, ${hit.row})`;
      updateInteractModeUI();
      return;
    }
    if (hit.physicalIndex >= 0) {
      armLedForMove(hit.physicalIndex);
      return;
    }
    toast('Select an LED first, then tap the destination cell.', 'info');
    return;
  }

  if (hit.physicalIndex < 0) return;
  const rec = state.scanResults.find((r) => r.physicalIndex === hit.physicalIndex);
  if (rec) illuminateSingleLed(rec, [56, 189, 248], false);
});

// Camera View: Illuminate lights LEDs; Move relocates the armed LED
els.snapshotCanvas.addEventListener('pointermove', (e) => {
  if (state.reviewPreviewMode !== 'snapshot') return;
  if (!isMoveInteractMode() || !state.manualPlaceMode) return;
  state.placeCursorNorm = clientToNormalizedSnapshot(
    els.snapshotCanvas,
    e.clientX,
    e.clientY,
    state.snapshotImage
  );
  renderReviewCanvas();

  if (state.placePhysicalIndex != null) {
    els.matrixHoverInfo.textContent = `Tap to place LED #${state.placePhysicalIndex} (or use ←↑↓→ on the grid)`;
  }
});

els.snapshotCanvas.addEventListener('pointerdown', (e) => {
  if (state.reviewPreviewMode !== 'snapshot') return;
  if (e.pointerType === 'touch') e.preventDefault();

  const hitRadius = snapshotHitRadiusPx();
  const hit = hitTestSnapshotLed(
    els.snapshotCanvas,
    e.clientX,
    e.clientY,
    state.snapshotImage,
    getFoundLeds(),
    hitRadius
  );

  if (isMoveInteractMode()) {
    if (state.placePhysicalIndex != null) {
      const norm = clientToNormalizedSnapshot(
        els.snapshotCanvas,
        e.clientX,
        e.clientY,
        state.snapshotImage
      );
      if (!norm) {
        toast('Tap inside the camera image area.', 'info');
        return;
      }
      const wasUnfound = getUnfoundLeds().some((u) => u.physicalIndex === state.placePhysicalIndex);
      applyManualPlacement(state.placePhysicalIndex, norm.x, norm.y, { advance: wasUnfound });
      updateInteractModeUI();
      return;
    }
    if (hit) {
      armLedForMove(hit.physicalIndex, { preferSnapshot: true });
      return;
    }
    toast('Tap a mapped LED to select it for Move.', 'info');
    return;
  }

  // Illuminate mode on Camera View
  if (hit) {
    const rec = state.scanResults.find((r) => r.physicalIndex === hit.physicalIndex);
    if (rec) illuminateSingleLed(rec, [56, 189, 248], false);
  }
});

document.addEventListener('keydown', (e) => {
  // Arrow-key nudge in Move mode (ignore when typing in inputs)
  const tag = (e.target && e.target.tagName) || '';
  const typing =
    tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable;

  if (
    !typing &&
    state.activeTab === 'review' &&
    (isMoveInteractMode() || state.placePhysicalIndex != null || state.litPhysicalIndex != null)
  ) {
    const arrow = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[e.key];
    if (arrow) {
      e.preventDefault();
      nudgeArmedLedByCells(arrow[0], arrow[1]);
      return;
    }
  }

  if (e.key !== 'Escape') return;
  if (state.pendingMovePhysicalIndex != null) {
    clearPendingMove();
    updateManualPlaceBanner();
    renderReviewCanvas();
    toast('Move cancelled.', 'info');
    return;
  }
  if (state.placePhysicalIndex != null && isMoveInteractMode()) {
    exitManualPlaceMode();
    return;
  }
  if (state.manualPlaceMode) {
    exitManualPlaceMode();
  }
});

for (const input of [
  els.mapNameInput,
  els.gridWidthInput,
  els.gridHeightInput,
  els.preserveAspectCheckbox,
  els.flipXCheckbox,
  els.flipYCheckbox,
]) {
  input.addEventListener('input', rebuildMapAndRender);
  input.addEventListener('change', rebuildMapAndRender);
}

els.btnAutoFitGrid.addEventListener('click', autoFitGridDimensions);
els.btnTest2dWave.addEventListener('click', toggle2dWaveTest);
els.btnUploadWled.addEventListener('click', uploadLedMapToWled);
els.btnDownloadJson.addEventListener('click', downloadLedMapJson);
els.btnInspectJson.addEventListener('click', openJsonDialog);
els.deployTargetSelect?.addEventListener('change', () => {
  syncDeployTargetCustomVisibility();
  updateDeployTargetHint();
});
els.deployTargetCustomInput?.addEventListener('input', updateDeployTargetHint);
els.deployTargetCustomInput?.addEventListener('change', updateDeployTargetHint);
els.btnCopyJson.addEventListener('click', async () => {
  if (!state.builtMap?.ledmap) return;
  await navigator.clipboard?.writeText(JSON.stringify(state.builtMap.ledmap, null, 2)).catch(() => {});
  toast('Copied ledmap.json to clipboard!', 'ok');
});

window.addEventListener('resize', () => {
  if (state.activeTab === 'scan') redrawCameraOverlay();
  if (state.activeTab === 'review') renderReviewCanvas();
});

// ======================== Boot ========================
async function refreshGitDebugBadge() {
  if (!els.gitDebugBadge) return;
  try {
    const info = await api('/api/server-info');
    const git = info?.git;
    if (!git?.label) {
      els.gitDebugBadge.hidden = true;
      return;
    }
    els.gitDebugBadge.hidden = false;
    els.gitDebugBadge.textContent = git.label;
    els.gitDebugBadge.title = `branch ${git.branch}\ncommit ${git.commit}${git.dirty ? '\n(working tree dirty)' : ''}`;
  } catch {
    els.gitDebugBadge.hidden = true;
  }
}

async function init() {
  initRemoteController();
  refreshGitDebugBadge();
  await Promise.all([loadWorkingDevices(), loadCachedDiscovery(), loadSavedScans()]);
  if (state.workingDevices.length > 0) {
    await selectWorkingDevice(state.workingDevices[0]);
  }
  // Automatically trigger a quick non-intrusive mDNS discovery on launch
  runDiscovery(false);
}

init();
