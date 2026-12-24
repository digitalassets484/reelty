"use client";

import { useRef, useState } from "react";
import { upload } from "@vercel/blob/client";
import { saveUpload } from "@/app/settings-actions";
import { UPLOAD_RULES, uploadPrefix, type UploadKind } from "@/lib/uploads";
import { Upload } from "lucide-react";

type Props = {
  kind: UploadKind;
  agentId: string;
  storageEnabled: boolean;
  buttonLabel: string;
  className?: string;
  /** Called after a successful save, e.g. to refresh the page's file status. */
  onDone?: () => void;
};

function safeName(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/^-+|-+$/g, "") || "file";
}

// Uploads go straight from the browser to Vercel Blob (see /api/upload).
// Without BLOB_READ_WRITE_TOKEN it runs in demo mode: checks the file, stores nothing.
export function FileUpload({ kind, agentId, storageEnabled, buttonLabel, className, onDone }: Props) {
  const rules = UPLOAD_RULES[kind];
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  async function onFile(file: File) {
    setMessage(null);
    if (!rules.contentTypes.includes(file.type)) {
      setMessage({ tone: "error", text: `That file type isn't supported for your ${rules.label}.` });
      return;
    }
    if (file.size > rules.maxBytes) {
      setMessage({ tone: "error", text: `That file is too big. The limit is ${Math.round(rules.maxBytes / 1024 / 1024)} MB.` });
      return;
    }

    setProgress(0);
    try {
      let url: string | null = null;
      if (storageEnabled) {
        const blob = await upload(uploadPrefix(agentId, kind) + safeName(file.name), file, {
          access: "public",
          handleUploadUrl: "/api/upload",
          clientPayload: kind,
          contentType: file.type,
          multipart: file.size > 50 * 1024 * 1024,
          onUploadProgress: (e) => setProgress(Math.round(e.percentage)),
        });
        url = blob.url;
      }
      const res = await saveUpload(kind, url);
      if (!res.ok) throw new Error(res.error);
      setMessage({
        tone: "ok",
        text: storageEnabled
          ? `Your ${rules.label} is uploaded.`
          : `Demo mode: storage isn't connected yet, so your ${rules.label} wasn't saved.`,
      });
      onDone?.();
    } catch (e) {
      setMessage({ tone: "error", text: (e as Error).message || "Upload failed. Please try again." });
    } finally {
      setProgress(null);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className={className}>
      <input
        ref={input}
        type="file"
        accept={rules.contentTypes.join(",")}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
        }}
      />
      <button
        type="button"
        disabled={progress !== null}
        onClick={() => input.current?.click()}
        className="btn-primary !py-2 text-sm disabled:opacity-60"
      >
        <Upload size={15} />
        {progress !== null ? `Uploading… ${progress}%` : buttonLabel}
      </button>
      {message && (
        <p className={`mt-2 text-xs ${message.tone === "ok" ? "text-emerald-600" : "text-red-600"}`}>{message.text}</p>
      )}
    </div>
  );
}
