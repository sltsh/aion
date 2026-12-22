import { CONTENT } from './content.js';
const COPIED_MS = 2000;

/** Pages served over plain HTTP, such as a preview on the local network, have no Clipboard API. */
function copySelection(doc: Document, value: string): boolean {
  const focused = doc.activeElement as HTMLElement | null;
  const field = doc.createElement('textarea');
  field.value = value; field.readOnly = true;
  Object.assign(field.style, { position: 'fixed', top: '0', opacity: '0' });
  doc.body.append(field); field.select();
  try { return doc.execCommand('copy'); } catch { return false; } finally { field.remove(); focused?.focus({ preventScroll: true }); }
}

export function mountCopy(root: Document | HTMLElement): () => void {
  const doc = root.nodeType === 9 ? root as Document : root.ownerDocument!;
  const view = doc.defaultView;
  const lifetime = new AbortController();
  const { signal } = lifetime;
  root.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((source) => { source.disabled = false; });
  const status = doc.querySelector<HTMLElement>('.page-status');
  let statusTimer: ReturnType<typeof setTimeout> | undefined;
  const copiedTimers = new Map<HTMLElement, ReturnType<typeof setTimeout>>();
  let copyRequest = 0;
  const clearCopy = (source: HTMLElement): void => {
    const previous = copiedTimers.get(source);
    if (previous !== undefined) clearTimeout(previous);
    copiedTimers.delete(source);
    delete source.dataset['copied'];
    delete source.dataset['copyStatus'];
  };
  const clearStatus = (): void => {
    clearTimeout(statusTimer);
    if (!status) return;
    status.textContent = '';
    status.removeAttribute('data-visible');
    status.removeAttribute('data-status');
  };
  const announce = (message: string, visible: boolean, kind: 'success' | 'error'): void => {
    clearStatus();
    if (!status) return;
    status.textContent = message;
    status.toggleAttribute('data-visible', visible);
    status.dataset['status'] = kind;
    statusTimer = setTimeout(clearStatus, COPIED_MS);
  };
  const showCopyResult = (source: HTMLElement, success: boolean): void => {
    clearCopy(source);
    source.dataset['copyStatus'] = success ? 'success' : 'error';
    if (success) source.dataset['copied'] = 'true';
    announce(success ? CONTENT.copy.success : CONTENT.copy.failed, !success, success ? 'success' : 'error');
    copiedTimers.set(source, setTimeout(() => clearCopy(source), COPIED_MS));
  };

  root.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const source = event.target.closest<HTMLElement>('[data-copy]');
    if (!source || source.matches(':disabled')) return;
    const value = source.dataset['text'];
    if (value === undefined) return;
    const request = ++copyRequest;
    for (const previous of copiedTimers.keys()) clearCopy(previous);
    clearStatus();
    const done = (success: boolean): void => {
      if (request === copyRequest && source.isConnected && !signal.aborted && !doc.hidden) showCopyResult(source, success);
    };
    const clipboard = view?.navigator.clipboard;
    if (!clipboard) { done(copySelection(doc, value)); return; }
    try { void clipboard.writeText(value).then(() => done(true), () => done(copySelection(doc, value))); }
    catch { done(false); }
  }, { signal });
  const reset = (): void => {
    ++copyRequest;
    for (const source of copiedTimers.keys()) clearCopy(source);
    clearStatus();
  };
  doc.addEventListener('visibilitychange', () => { if (doc.hidden) reset(); }, { signal });
  view?.addEventListener('pagehide', reset, { signal });
  view?.addEventListener('pageshow', (event) => { if (event.persisted) reset(); }, { signal });
  return () => { lifetime.abort(); reset(); };
}
