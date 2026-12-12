// Rules for files agents upload (avatar training clip, logo).
// Shared by the upload token route and the server action that records the result,
// so the browser can't save a file kind, type or location we didn't allow.

export type UploadKind = "twin-clip" | "logo" | "headshot";

export const UPLOAD_RULES: Record<UploadKind, { contentTypes: string[]; maxBytes: number; label: string }> = {
  "twin-clip": {
    contentTypes: ["video/mp4", "video/quicktime", "video/webm"],
    maxBytes: 500 * 1024 * 1024, // 500 MB: a few minutes of 1080p/4K phone footage
    label: "training clip",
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
  return v === "twin-clip" || v === "logo" || v === "headshot";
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
