export async function setKeepScreenOn() {}

export async function listGalleryVideos() {
  return [];
}

export async function deleteGalleryVideo() {}

export async function shareGalleryVideo() {}

export async function playGalleryVideo() {}

export function openDeviceGallery() {}

export async function createGalleryStreamSession(filename, mimeType) {
  const parts = [];
  return {
    enqueueBlob(b) { parts.push(b); },
    async finish(meta = {}) {
      return { filename, mimeType, size: parts.reduce((a, b) => a + b.size, 0), ...meta };
    },
  };
}
