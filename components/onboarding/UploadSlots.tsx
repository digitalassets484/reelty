"use client";

import { useRouter } from "next/navigation";
import { FileUpload } from "@/components/dashboard/FileUpload";
import { slotsFor } from "@/lib/onboarding";
import type { Audience } from "@/lib/audience";
import type { UploadKind } from "@/lib/uploads";
import { Check, FileVideo, Image as ImageIcon, Mic } from "lucide-react";

export type FileState = Record<UploadKind, string | null>;

// The client's files (headshot, logo, avatar footage or voice). Each file is
// saved the moment it finishes uploading, so they can do one now and the rest later.
export function UploadSlots({
  agentId,
  plan,
  audience,
  files,
  storageEnabled,
  preview = false,
}: {
  agentId: string;
  plan: string;
  audience?: Audience;
  files: FileState;
  storageEnabled: boolean;
  preview?: boolean;
}) {
  const router = useRouter();
  return (
    <div className="space-y-4">
      {slotsFor(plan, audience).map((s) => {
        const url = files[s.kind];
        const Icon = s.kind === "voice-sample" ? Mic : s.kind.endsWith("clip") ? FileVideo : ImageIcon;
        return (
          <div key={s.kind} className="rounded-xl bg-ink/[0.02] p-4 ring-1 ring-ink/5 sm:p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex min-w-0 flex-1 gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand/10 text-brand"><Icon size={19} /></span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                    {s.title}
                    {url ? (
                      <span className="chip bg-emerald-100 text-emerald-700"><Check size={12} /> Saved</span>
                    ) : s.required ? (
                      <span className="chip bg-ink/[0.05] text-ink/55">Needed</span>
                    ) : (
                      <span className="chip bg-ink/[0.04] text-ink/40">Optional for now</span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-ink/60">{s.why}</p>
                </div>
              </div>
              {preview ? (
                <span className="btn-ghost !py-2 text-sm opacity-60">Upload (preview)</span>
              ) : (
                <FileUpload kind={s.kind} agentId={agentId} storageEnabled={storageEnabled} buttonLabel={url ? "Replace" : "Upload"} onDone={() => router.refresh()} />
              )}
            </div>
            {(s.guide || s.script) && (
              <details className="mt-3 rounded-lg bg-white p-4 text-sm ring-1 ring-ink/5" open={!url && s.kind === "twin-clip"}>
                <summary className="cursor-pointer font-semibold text-ink/80">How to record it</summary>
                {s.guide && (
                  <ul className="mt-3 list-disc space-y-1.5 pl-5 text-ink/65">
                    {s.guide.map((g) => <li key={g}>{g}</li>)}
                  </ul>
                )}
                {s.script && <p className="mt-3 rounded-lg bg-brand/5 p-3 text-ink/75">{s.script}</p>}
              </details>
            )}
          </div>
        );
      })}
      {!storageEnabled && !preview && <p className="text-xs text-ink/45">Demo mode: file storage isn&apos;t connected, so uploads are checked but not kept.</p>}
    </div>
  );
}
