"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getSessionAgentId } from "@/lib/auth";
import { isOwnBlobUrl, isUploadKind, type UploadKind } from "@/lib/uploads";

export async function updateProfile(formData: FormData) {
  const agentId = await getSessionAgentId();
  if (!agentId) return;
  const name = String(formData.get("name") ?? "").trim();
  await prisma.agent.update({
    where: { id: agentId },
    data: {
      name: name || undefined,
      brokerage: String(formData.get("brokerage") ?? "").trim(),
      niche: String(formData.get("niche") ?? "").trim() || "New builds",
    },
  });
  revalidatePath("/dashboard", "layout");
}

export async function toggleSocial(platform: string) {
  const agentId = await getSessionAgentId();
  if (!agentId) return;
  const s = await prisma.socialAccount.findFirst({ where: { agentId, platform } });
  if (s) {
    await prisma.socialAccount.update({ where: { id: s.id }, data: { connected: !s.connected } });
  }
  revalidatePath("/dashboard", "layout");
}

export async function setApprove(value: boolean) {
  const agentId = await getSessionAgentId();
  if (!agentId) return;
  await prisma.agent.update({ where: { id: agentId }, data: { approveBeforePosting: value } });
  revalidatePath("/dashboard", "layout");
}

/**
 * Records a finished upload. `url` is the Vercel Blob URL, or null in demo mode
 * (no BLOB_READ_WRITE_TOKEN), where nothing is stored but the flow still works.
 * A new training clip moves the twin to "training": the team (or, later, the
 * HeyGen API) builds the twin from it and flips the status to "ready".
 */
export async function saveUpload(kind: UploadKind, url: string | null): Promise<{ ok: boolean; error?: string }> {
  const agentId = await getSessionAgentId();
  if (!agentId) return { ok: false, error: "Please log in again." };
  if (!isUploadKind(kind)) return { ok: false, error: "Unknown upload." };

  if (url !== null) {
    if (!process.env.BLOB_READ_WRITE_TOKEN || !isOwnBlobUrl(url, agentId, kind)) {
      return { ok: false, error: "That upload couldn't be verified." };
    }
  } else if (process.env.BLOB_READ_WRITE_TOKEN) {
    return { ok: false, error: "Upload missing." };
  }

  const data =
    kind === "twin-clip"
      ? { twinClipUrl: url, twinStatus: "training" }
      : kind === "consent-clip"
        ? { consentClipUrl: url }
        : kind === "voice-sample"
          ? { voiceSampleUrl: url }
          : kind === "headshot"
            ? { headshotUrl: url }
            : { logoUrl: url };
  await prisma.agent.update({ where: { id: agentId }, data });
  revalidatePath("/dashboard", "layout");
  revalidatePath("/onboarding");
  revalidatePath(`/admin/clients/${agentId}`);
  return { ok: true };
}
