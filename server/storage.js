import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DEVICES_FILE = path.join(DATA_DIR, 'devices.json');
const SCANS_FILE = path.join(DATA_DIR, 'scans.json');
const SCANS_DIR = path.join(DATA_DIR, 'scans');
const BACKUPS_DIR = path.join(DATA_DIR, 'backups');

function ensureDataDir() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function sanitizeKey(str) {
  return String(str || 'device').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 64) || 'device';
}

function readJsonSafe(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJsonSafe(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(value, null, 2), 'utf8');
}

export function getWorkingDevices() {
  return readJsonSafe(DEVICES_FILE, []);
}

export function saveWorkingDevices(devices) {
  writeJsonSafe(DEVICES_FILE, devices);
  return devices;
}

export function upsertWorkingDevice(device) {
  const list = getWorkingDevices();
  const normalizedHost = String(device.host || device.ip || '').trim();
  const id = device.id || device.mac || normalizedHost;
  const idx = list.findIndex(
    (d) =>
      (device.mac && d.mac && d.mac === device.mac) ||
      d.id === id ||
      d.host === normalizedHost
  );

  const entry = {
    id,
    name: device.name || normalizedHost,
    host: normalizedHost,
    ip: device.ip || normalizedHost,
    mac: device.mac || null,
    ver: device.ver || null,
    arch: device.arch || null,
    ledCount: device.ledCount ?? null,
    addedAt: idx >= 0 ? list[idx].addedAt : new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  if (idx >= 0) {
    list[idx] = { ...list[idx], ...entry };
  } else {
    list.push(entry);
  }
  saveWorkingDevices(list);
  return entry;
}

export function removeWorkingDevice(id) {
  const list = getWorkingDevices().filter((d) => d.id !== id && d.host !== id);
  saveWorkingDevices(list);
  return list;
}

function getScanDir(scanId) {
  return path.join(SCANS_DIR, sanitizeKey(scanId));
}

function getScanSnapshotPath(scanId) {
  return path.join(getScanDir(scanId), 'snapshot.jpg');
}

/**
 * Decodes a data URL / base64 JPEG and writes it under data/scans/<id>/snapshot.jpg.
 * Returns true if a file was written.
 */
export function saveScanSnapshotFile(scanId, snapshotDataUrl) {
  if (!scanId || !snapshotDataUrl || typeof snapshotDataUrl !== 'string') return false;
  const match = snapshotDataUrl.match(/^data:image\/(?:jpeg|jpg|png|webp);base64,(.+)$/i);
  const b64 = match ? match[1] : null;
  if (!b64) return false;
  try {
    const buf = Buffer.from(b64, 'base64');
    if (buf.length < 64) return false;
    const filePath = getScanSnapshotPath(scanId);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, buf);
    return true;
  } catch {
    return false;
  }
}

export function getScanSnapshotAbsolutePath(scanId) {
  const filePath = getScanSnapshotPath(scanId);
  return fs.existsSync(filePath) ? filePath : null;
}

export function scanHasSnapshot(scanId) {
  return Boolean(getScanSnapshotAbsolutePath(scanId));
}

function enrichScanRecord(scan) {
  if (!scan?.id) return scan;
  const hasFile = scanHasSnapshot(scan.id);
  return {
    ...scan,
    hasSnapshot: hasFile || Boolean(scan.snapshotDataUrl),
    snapshotUrl: hasFile ? `/api/scans/${encodeURIComponent(scan.id)}/snapshot` : null,
    // Keep listing payloads small — full data URL stays out of list responses when a file exists
    snapshotDataUrl: hasFile ? undefined : scan.snapshotDataUrl || undefined,
  };
}

export function getSavedScans() {
  const scans = readJsonSafe(SCANS_FILE, []);
  return scans.map(enrichScanRecord);
}

export function getSavedScanById(id) {
  const scans = readJsonSafe(SCANS_FILE, []);
  const scan = scans.find((s) => s.id === id);
  if (!scan) return null;
  const enriched = enrichScanRecord(scan);
  // When loading one scan for editing, prefer file URL; fall back to embedded data URL
  if (enriched.snapshotUrl) {
    return { ...enriched, snapshotDataUrl: undefined };
  }
  return enriched;
}

export function saveScanSession(scan) {
  ensureDataDir();
  const scans = readJsonSafe(SCANS_FILE, []);
  const id = sanitizeKey(scan.id || `scan_${Date.now()}`);
  const snapshotDataUrl = scan.snapshotDataUrl || null;
  const wroteSnapshot = saveScanSnapshotFile(id, snapshotDataUrl);

  const record = {
    id,
    mapName: scan.mapName || 'WLED 2D Scan',
    meta: scan.meta || null,
    results: Array.isArray(scan.results) ? scan.results : [],
    gridConfig: scan.gridConfig || null,
    // Prefer on-disk JPEG; keep embedded data URL only if write failed (legacy / tiny)
    snapshotDataUrl: wroteSnapshot ? undefined : snapshotDataUrl || undefined,
    hasSnapshot: wroteSnapshot || Boolean(snapshotDataUrl),
    savedAt: new Date().toISOString(),
  };

  const idx = scans.findIndex((s) => s.id === id);
  if (idx >= 0) {
    // Preserve previous embedded snapshot if this save had none and file also missing
    if (!wroteSnapshot && !snapshotDataUrl && scans[idx].snapshotDataUrl) {
      record.snapshotDataUrl = scans[idx].snapshotDataUrl;
      record.hasSnapshot = true;
    }
    scans[idx] = record;
  } else {
    scans.unshift(record);
  }

  // Drop orphaned snapshot folders for trimmed scans
  const trimmed = scans.slice(0, 30);
  const keep = new Set(trimmed.map((s) => s.id));
  writeJsonSafe(SCANS_FILE, trimmed);

  if (fs.existsSync(SCANS_DIR)) {
    for (const ent of fs.readdirSync(SCANS_DIR, { withFileTypes: true })) {
      if (ent.isDirectory() && !keep.has(ent.name)) {
        fs.rmSync(path.join(SCANS_DIR, ent.name), { recursive: true, force: true });
      }
    }
  }

  return enrichScanRecord(record);
}

export function deleteScanSession(id) {
  const safeId = sanitizeKey(id);
  const scans = readJsonSafe(SCANS_FILE, []).filter((s) => s.id !== safeId);
  writeJsonSafe(SCANS_FILE, scans);
  const dir = getScanDir(safeId);
  if (fs.existsSync(dir)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  return scans.map(enrichScanRecord);
}

// ======================== WLED Settings Backups ========================

function getDeviceBackupDir(deviceId) {
  return path.join(BACKUPS_DIR, sanitizeKey(deviceId));
}

/**
 * Saves a complete WLED backup JSON file under data/backups/<deviceId>/<backupId>.json.
 */
export function saveDeviceBackup(deviceId, backupPayload) {
  const safeDev = sanitizeKey(deviceId);
  const id = backupPayload.meta?.id || `backup_${Date.now()}`;
  const safeId = sanitizeKey(id);
  const filePath = path.join(getDeviceBackupDir(safeDev), `${safeId}.json`);

  const record = {
    meta: {
      ...backupPayload.meta,
      id: safeId,
      deviceId: safeDev,
      createdAt: backupPayload.meta?.createdAt || new Date().toISOString(),
      relativePath: path.relative(process.cwd(), filePath).replace(/\\/g, '/'),
    },
    cfg: backupPayload.cfg || null,
    presets: backupPayload.presets || null,
    state: backupPayload.state || null,
    ledmaps: backupPayload.ledmaps || {},
  };

  writeJsonSafe(filePath, record);
  return record.meta;
}

/**
 * Lists backup summaries for a specific deviceId, or across all devices if omitted.
 */
export function listDeviceBackups(deviceId = null) {
  if (!fs.existsSync(BACKUPS_DIR)) return [];
  const results = [];

  const dirs = deviceId
    ? [getDeviceBackupDir(deviceId)]
    : fs
        .readdirSync(BACKUPS_DIR, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => path.join(BACKUPS_DIR, d.name));

  for (const dir of dirs) {
    if (!fs.existsSync(dir)) continue;
    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));
    for (const file of files) {
      const fullPath = path.join(dir, file);
      const data = readJsonSafe(fullPath, null);
      if (data && data.meta) {
        results.push({
          ...data.meta,
          ledmapFiles: Object.keys(data.ledmaps || {}),
          hasPresets: Boolean(data.presets && Object.keys(data.presets).length > 0),
          relativePath: path.relative(process.cwd(), fullPath).replace(/\\/g, '/'),
        });
      }
    }
  }

  // Sort Original backup first, then newest first
  results.sort((a, b) => {
    if (Boolean(a.isOriginal) !== Boolean(b.isOriginal)) {
      return a.isOriginal ? -1 : 1;
    }
    return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
  });
  return results;
}

export function hasOriginalBackup(deviceId) {
  return listDeviceBackups(deviceId).some((b) => b.isOriginal);
}

export function getDeviceBackup(deviceId, backupId) {
  const filePath = path.join(getDeviceBackupDir(deviceId), `${sanitizeKey(backupId)}.json`);
  return readJsonSafe(filePath, null);
}

export function deleteDeviceBackup(deviceId, backupId) {
  const filePath = path.join(getDeviceBackupDir(deviceId), `${sanitizeKey(backupId)}.json`);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
  return listDeviceBackups(deviceId);
}
