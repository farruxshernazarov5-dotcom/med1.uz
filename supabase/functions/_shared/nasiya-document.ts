export function nasiyaDocumentUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  try {
    const u = new URL(value);
    if (u.protocol !== 'https:' || u.username || u.password) return null;
    if (!['uzumnasiya.uz', 'paymart.uz'].some(h => u.hostname === h || u.hostname.endsWith(`.${h}`))) return null;
    return u.href;
  } catch { return null; }
}

export function nasiyaDocumentType(bytes: Uint8Array): { mime: string; extension: string } | null {
  const head = new TextDecoder().decode(bytes.slice(0, 512)).trimStart();
  if (head.startsWith('%PDF-')) return { mime: 'application/pdf', extension: 'pdf' };
  if (/^(<!doctype html|<html)/i.test(head)) return { mime: 'text/html', extension: 'html' };
  return null;
}

export function canArchiveNasiyaDocument(status: unknown, state: string): boolean {
  return status === 1 && state !== 'cancelled';
}

export async function fetchNasiyaDocument(source: string): Promise<{ bytes: Uint8Array; mime: string; extension: string }> {
  let url = nasiyaDocumentUrl(source);
  for (let i = 0; i < 4 && url; i++) {
    const res = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(20000) });
    if ([301, 302, 303, 307, 308].includes(res.status)) {
      const location = res.headers.get('location');
      await res.body?.cancel();
      url = location ? nasiyaDocumentUrl(new URL(location, url).href) : null;
      continue;
    }
    if (!res.ok || !res.body || Number(res.headers.get('content-length')) > 10 * 1024 * 1024) {
      await res.body?.cancel();
      throw new Error('document_unavailable');
    }
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let length = 0;
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      length += part.value.length;
      if (length > 10 * 1024 * 1024) { await reader.cancel(); throw new Error('document_too_large'); }
      chunks.push(part.value);
    }
    const bytes = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
    const type = nasiyaDocumentType(bytes);
    if (!type) throw new Error('document_format');
    return { bytes, ...type };
  }
  throw new Error('document_url');
}