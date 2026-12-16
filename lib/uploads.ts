// Rules for files agents upload (avatar training + consent clips, voice sample, logo, headshot).
// Shared by the upload token route and the server action that records the result,
// so the browser can't save a file kind, type or location we didn't allow.

export type UploadKind = "twin-clip" | "consent-clip" | "voice-sample" | "logo" | "headshot";

export const UPLOAD_RULES: Record<UploadKind, { contentTypes: string[]; maxBytes: number; label: string }> = {
  "twin-clip": {
    contentTypes: ["video/mp4", "video/quicktime", "video/webm"],
    maxBytes: 2 * 1024 * 1024 * 1024, // 2 GB: 1-2 minutes of 4K phone footage
    label: "training video",
  },
  "consent-clip": {
    contentTypes: ["video/mp4", "video/quicktime", "video/webm"],
    maxBytes: 500 * 1024 * 1024, // under 30 seconds
    label: "consent video",
  },
  "voice-sample": {
    contentTypes: ["audio/mpeg", "audio/mp4", "audio/x-m4a", "audio/m4a", "audio/wav", "audio/x-wav", "audio/webm", "audio/aac", "video/mp4", "video/quicktime"],
    maxBytes: 200 * 1024 * 1024,
    label: "voice recording",
  },
  logo: {
    contentTypes: ["image/png", "image/jpeg", "image/webp", "image/svg+xml"],
    maxBytes: 5 * 1024 * 1024,
    label: "logo",
  },
  headshot: {
    contentTypes: ["image/png", "image/jpeg", "image/webp"],
    maxBytes: 10 * 1024 * 1024,
    label: "headshot",
  },
};

export function isUploadKind(v: unknown): v is UploadKind {
  return typeof v === "string" && Object.prototype.hasOwnProperty.call(UPLOAD_RULES, v);
}

/** Every agent's files live under their own folder in the blob store. */
export function uploadPrefix(agentId: string, kind: UploadKind) {
  return `agents/${agentId}/${kind}/`;
}

/** True when `url` is a Vercel Blob URL inside this agent's folder for this kind. */
export function isOwnBlobUrl(url: string, agentId: string, kind: UploadKind): boolean {
  try {
    const u = new URL(url);
    return (
      u.protocol === "https:" &&
      u.hostname.endsWith(".blob.vercel-storage.com") &&
      u.pathname.startsWith("/" + uploadPrefix(agentId, kind))
    );
  } catch {
    return false;
  }
}
