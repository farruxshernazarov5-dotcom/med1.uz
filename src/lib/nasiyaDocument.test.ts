import { describe, expect, it } from 'vitest';
import { nasiyaDocumentUrl, nasiyaDocumentType, canArchiveNasiyaDocument } from '../../supabase/functions/_shared/nasiya-document';

describe('Signed Nasiya documents', () => {
  it('archives only bank-confirmed contracts, never unsigned or locally cancelled attempts', () => {
    expect(canArchiveNasiyaDocument(1, 'confirmed')).toBe(true);
    for (const s of [0, 2, 5, 9, null]) expect(canArchiveNasiyaDocument(s, 'created')).toBe(false);
    expect(canArchiveNasiyaDocument(1, 'cancelled')).toBe(false);
  });
  it('keeps private bank document downloads on approved production hosts', () => {
    expect(nasiyaDocumentUrl('https://auth.uzumnasiya.uz/contracts/68331379.pdf')).toBe('https://auth.uzumnasiya.uz/contracts/68331379.pdf');
    for (const u of ['http://auth.uzumnasiya.uz/a','https://uzumnasiya.uz.evil.test/a','https://merchants-api.unfintech.uz/a','https://user:pass@uzumnasiya.uz/a','http://127.0.0.1/a']) expect(nasiyaDocumentUrl(u)).toBeNull();
  });
  it('retains genuine PDFs and identifies HTML contracts without mislabelling them as PDF', () => {
    const bytes = (s: string) => new TextEncoder().encode(s);
    expect(nasiyaDocumentType(bytes('%PDF-1.7'))).toEqual({ mime: 'application/pdf', extension: 'pdf' });
    expect(nasiyaDocumentType(bytes('<!DOCTYPE html>\n<html lang="uz">'))).toEqual({ mime: 'text/html', extension: 'html' });
    expect(nasiyaDocumentType(bytes('{"error":"not found"}'))).toBeNull();
  });
});