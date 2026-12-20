const draftStore = new Map();
const mediaStore = new Map();

export async function saveDraft(proj) {
  if (!proj?.id) return;
  draftStore.set(proj.id, { ...proj, updatedAt: Date.now() });
}

export async function listDrafts() {
  return Array.from(draftStore.values()).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

export async function deleteDraft(id) {
  draftStore.delete(id);
}

export function saveMediaBlob(id, blob, meta = {}) {
  mediaStore.set(id, { blob, meta, url: URL.createObjectURL(blob) });
}

export function getMediaBlob(id) {
  return mediaStore.get(id) || null;
}
