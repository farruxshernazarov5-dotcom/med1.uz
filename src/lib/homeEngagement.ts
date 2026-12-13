/** A draft is passed in navigation state, never in a URL or device storage. */
export function homeSymptomDraft(state: unknown): string {
  if (!state || typeof state !== "object") return "";
  const draft = (state as { homeSymptomDraft?: unknown }).homeSymptomDraft;
  return typeof draft === "string" ? draft.trim().slice(0, 1000) : "";
}

export function reelProfilePath(type: string, id: string | null): string | null {
  if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return null;
  if (type === "doctor") return `/doctors/${id}`;
  if (type === "clinic") return `/clinics/${id}`;
  return null; // External doctors use slugs, not this media record's UUID.
}