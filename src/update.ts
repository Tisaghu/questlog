// In-app updates: look for a newer GitHub release and install its APK.
import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { useSyncExternalStore } from 'react';
import { isNative } from './native';

const REPO = 'Tisaghu/questlog';
const EVERY = 3 * 60 * 60 * 1000; // re-check at most every 3 hours

interface AppUpdaterPlugin {
  canInstall(): Promise<{ allowed: boolean }>;
  openInstallSettings(): Promise<void>;
  downloadAndInstall(o: { url: string }): Promise<void>;
  addListener(e: 'progress', fn: (p: { pct: number; bytes: number }) => void): Promise<PluginListenerHandle>;
}
const AppUpdater = registerPlugin<AppUpdaterPlugin>('AppUpdater');

export interface Release {
  version: string;
  notes: string;
  apkUrl?: string;
  pageUrl: string;
  size?: number;
}
export type UpdateState =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'current'; at: number }
  | { kind: 'available'; rel: Release }
  | { kind: 'downloading'; rel: Release; pct: number }
  | { kind: 'error'; msg: string; rel?: Release };

let state: UpdateState = { kind: 'idle' };
let lastCheck = 0;
const subs = new Set<() => void>();
const emit = (s: UpdateState) => {
  state = s;
  subs.forEach((f) => f());
};
export function useUpdate(): UpdateState {
  return useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => state,
  );
}

/** 1.15.1 > 1.15.0; "v" prefix ignored */
export function newer(a: string, b: string): boolean {
  const pa = a.replace(/^v/, '').split('.').map(Number);
  const pb = b.replace(/^v/, '').split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0);
  return false;
}

export async function checkForUpdate(force = false): Promise<void> {
  if (!force && Date.now() - lastCheck < EVERY) return;
  if (state.kind === 'downloading' || state.kind === 'checking') return;
  lastCheck = Date.now();
  const had = state.kind === 'available' ? state : null;
  if (force) emit({ kind: 'checking' });
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } });
    if (!r.ok) throw new Error(`GitHub said ${r.status}`);
    const j = await r.json();
    const version = String(j.tag_name ?? '').replace(/^v/, '');
    if (!version || !newer(version, __APP_VERSION__)) return emit({ kind: 'current', at: Date.now() });
    const apk = (j.assets ?? []).find((x: { name: string }) => x.name.toLowerCase().endsWith('.apk'));
    emit({ kind: 'available', rel: { version, notes: String(j.body ?? ''), apkUrl: apk?.browser_download_url, size: apk?.size, pageUrl: j.html_url } });
  } catch (e) {
    // a quiet background check that fails just keeps what it knew
    if (force) emit({ kind: 'error', msg: e instanceof Error ? e.message : 'Could not reach GitHub' });
    else if (had) emit(had);
  }
}

/** true when the app may open the installer; false sends the user to the system switch first */
export async function canInstall(): Promise<boolean> {
  if (!isNative) return false;
  return (await AppUpdater.canInstall()).allowed;
}
export const openInstallSettings = () => AppUpdater.openInstallSettings();

export async function installUpdate(rel: Release): Promise<void> {
  if (!rel.apkUrl) return;
  if (!isNative) {
    window.open(rel.pageUrl, '_blank');
    return;
  }
  emit({ kind: 'downloading', rel, pct: 0 });
  const h = await AppUpdater.addListener('progress', (p) => emit({ kind: 'downloading', rel, pct: p.pct }));
  try {
    await AppUpdater.downloadAndInstall({ url: rel.apkUrl });
    // the installer is open; if they back out, offer it again
    emit({ kind: 'available', rel });
  } catch (e) {
    emit({ kind: 'error', msg: e instanceof Error ? e.message : 'Download failed', rel });
  } finally {
    h.remove();
  }
}
