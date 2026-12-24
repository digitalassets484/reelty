"use client";

import { sampleImage } from "@/lib/sample-images";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Topbar } from "@/components/dashboard/Topbar";
import { useDashboard } from "@/components/DashboardProvider";
import { savePicture } from "@/app/content-actions";
import { ImageIcon, Loader2, Download, ArrowLeft, Wand2, Check, Sparkles } from "lucide-react";
import type { AccountView } from "@/lib/data";

type Template = {
  id: string;
  name: string;
  accent: string; // gradient
  fields: { key: string; label: string; placeholder: string }[];
  badge?: string;
};

const TEMPLATES: Template[] = [
  {
    id: "just-listed",
    name: "Just Listed",
    accent: "from-brand to-brand-dark",
    fields: [
      { key: "address", label: "Address", placeholder: "123 Maple Ave SW" },
      { key: "price", label: "Price", placeholder: "$749,000" },
      { key: "specs", label: "Specs", placeholder: "4 Bed · 3 Bath · 2,100 sqft" },
    ],
  },
  {
    id: "open-house",
    name: "Open House",
    accent: "from-emerald-500 to-teal-600",
    fields: [
      { key: "address", label: "Address", placeholder: "88 Riverstone Cres" },
      { key: "date", label: "Date & time", placeholder: "Sun, Oct 19 · 1–3 PM" },
    ],
  },
  {
    id: "just-sold",
    name: "Just Sold",
    accent: "from-amber-500 to-orange-600",
    fields: [
      { key: "address", label: "Address", placeholder: "22 Aspen Ridge" },
      { key: "note", label: "Note", placeholder: "Sold over asking in 6 days" },
    ],
  },
  {
    id: "quote",
    name: "Tip / Quote",
    accent: "from-indigo-500 to-purple-600",
    fields: [{ key: "quote", label: "Text", placeholder: "Get pre-approved before you shop." }],
  },
  {
    id: "marketing",
    name: "Marketing Piece",
    badge: "New",
    accent: "from-slate-800 to-brand",
    fields: [
      { key: "tag", label: "Label", placeholder: "Thinking of selling?" },
      { key: "headline", label: "Headline", placeholder: "Find out what your home is worth today" },
      { key: "sub", label: "Supporting line", placeholder: "Free, no-pressure home evaluation in 24 hours" },
      { key: "cta", label: "Call to action", placeholder: "DM me “VALUE”" },
    ],
  },
  {
    id: "holiday",
    name: "Holiday",
    badge: "New",
    accent: "from-red-700 to-red-900",
    fields: [
      { key: "holiday", label: "Holiday", placeholder: "Happy Thanksgiving" },
      { key: "message", label: "Message", placeholder: "Grateful for every client who trusted me with home this year." },
    ],
  },
  {
    id: "gallery",
    name: "Picture Gallery",
    badge: "New",
    accent: "from-black to-zinc-800",
    fields: [],
  },
];

// Mortgage brokers: no listing cards or listing galleries, and their own example wording.
const BROKER_EXAMPLES: Record<string, Record<string, string>> = {
  quote: { quote: "Compare your options before you sign." },
  marketing: { tag: "Mortgage question?", headline: "Talk it through before you sign", sub: "A plain answer, no pressure", cta: "DM me “MORTGAGE”" },
  holiday: { message: "Grateful for every client who trusted me with their mortgage this year." },
};
const BROKER_TEMPLATES: Template[] = TEMPLATES.filter((t) => BROKER_EXAMPLES[t.id]).map((t) => ({
  ...t,
  fields: t.fields.map((f) => ({ ...f, placeholder: BROKER_EXAMPLES[t.id][f.key] ?? f.placeholder })),
}));

// Every post carries the agent: face, name, brokerage, handle, brand color.
function agentParams(agent: AccountView): Record<string, string> {
  const broker = agent.audience === "broker";
  return {
    logo: agent.brand.logoLabel,
    agent: (broker && agent.licensedName) || agent.name,
    brokerage: broker ? [agent.brokerage, agent.licence].filter(Boolean).join(" · ") : agent.brokerage,
    handle: agent.handle,
    face: agent.headshotUrl ?? "",
    primary: agent.brand.primary,
  };
}

const MARKETING_STYLES = [
  { id: "bold", label: "Bold" },
  { id: "clean", label: "Clean" },
  { id: "photo", label: "Photo" },
] as const;

function buildCardUrl(tpl: Template, fields: Record<string, string>, agent: AccountView, style = "bold"): string {
  const v = (k: string) => fields[k] || tpl.fields.find((f) => f.key === k)?.placeholder || "";
  const map: Record<string, { tag: string; l1: string; l2: string; l3: string }> = {
    "just-listed": { tag: "Just Listed", l1: v("address"), l2: v("price"), l3: v("specs") },
    "open-house": { tag: "Open House", l1: v("address"), l2: "", l3: v("date") },
    "just-sold": { tag: "Just Sold", l1: v("address"), l2: "", l3: v("note") },
    quote: { tag: "Tip", l1: v("quote"), l2: "", l3: "" },
    marketing: { tag: v("tag"), l1: v("headline"), l2: v("sub"), l3: v("cta") },
    holiday: { tag: "", l1: v("holiday"), l2: "", l3: v("message") },
  };
  const m = map[tpl.id] ?? { tag: tpl.name, l1: "", l2: "", l3: "" };
  const q = new URLSearchParams({
    template: tpl.id,
    tag: m.tag,
    ...agentParams(agent),
    l1: m.l1,
    l2: m.l2,
    l3: m.l3,
    photo: fields.photo ?? "",
    style,
  });
  return `/api/card?${q.toString()}`;
}

export default function PicturePostsPage() {
  const { agent } = useDashboard();
  const [mode, setMode] = useState<"templates" | "ai">("templates");

  return (
    <>
      <Topbar title="Picture posts" subtitle="On-brand graphics — no credits, no design skills." />
      <div className="mx-auto w-full max-w-5xl p-6">
        <div className="mb-6 inline-flex rounded-xl bg-ink/[0.04] p-1 ring-1 ring-ink/10">
          {(["templates", "ai"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                mode === m ? "bg-white text-ink shadow-card" : "text-ink/55 hover:text-ink"
              }`}
            >
              {m === "templates" ? "Templates" : "✨ AI image"}
            </button>
          ))}
        </div>

        {mode === "templates" ? <TemplatesMode agent={agent} /> : <AiMode />}
      </div>
    </>
  );
}

function TemplatesMode({ agent }: { agent: AccountView }) {
  const router = useRouter();
  const [tpl, setTpl] = useState<Template | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [cardUrl, setCardUrl] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [style, setStyle] = useState<string>("bold");
  const [error, setError] = useState("");

  function reset() {
    setFields({});
    setCardUrl(null);
    setSaved(false);
    setStyle("bold");
    setError("");
  }

  async function generate() {
    if (!tpl) return;
    setLoading(true);
    setSaved(false);
    const urls =
      tpl.id === "marketing"
        ? MARKETING_STYLES.map((m) => buildCardUrl(tpl, fields, agent, m.id))
        : [buildCardUrl(tpl, fields, agent)];
    // Warm the renders so the <img>s show instantly.
    await Promise.all(urls.map((u) => fetch(u).catch(() => {})));
    setCardUrl(urls[0]);
    setLoading(false);
  }

  async function save() {
    if (!tpl || !cardUrl) return;
    const imageUrl = tpl.id === "marketing" ? buildCardUrl(tpl, fields, agent, style) : cardUrl;
    const title = `${tpl.name}${fields.address ? ` — ${fields.address}` : fields.headline ? ` — ${fields.headline}` : ""}`;
    const caption = Object.entries(fields)
      .filter(([k, v]) => k !== "photo" && v)
      .map(([, v]) => v)
      .join(" · ");
    const r = await savePicture({ title, caption, thumb: tpl.accent, imageUrl, typeLabel: tpl.name });
    if (r.error) return setError(r.error);
    setError("");
    setSaved(true);
    router.refresh();
  }

  if (!tpl) {
    return (
      <>
        <p className="text-sm text-ink/55">Pick a template. You fill the blanks, we render it on-brand — free.</p>
        <FaceNotice agent={agent} />
        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {(agent.audience === "broker" ? BROKER_TEMPLATES : TEMPLATES).map((t) => (
            <button
              key={t.id}
              onClick={() => {
                setTpl(t);
                reset();
              }}
              className="card group overflow-hidden p-0 text-left transition hover:shadow-glow"
            >
              <div className={`relative flex aspect-square items-center justify-center overflow-hidden bg-gradient-to-br ${t.accent} text-white`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={sampleImage(t.id, "picture", agent)} alt={`${t.name} sample`} loading="lazy" className="absolute inset-0 h-full w-full object-cover object-top transition group-hover:scale-[1.03]" />
                <span className="chip absolute bottom-3 left-3 bg-black/60 !px-2 !py-0.5 text-[10px] text-white">Sample</span>
                {t.badge && <span className="chip absolute right-3 top-3 bg-brand text-[11px] text-white">{t.badge}</span>}
              </div>
              <div className="p-4 font-semibold text-ink">{t.name}</div>
            </button>
          ))}
        </div>
      </>
    );
  }

  if (tpl.id === "gallery") {
    return (
      <GalleryBuilder
        agent={agent}
        onBack={() => {
          setTpl(null);
          reset();
        }}
      />
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* form */}
      <div className="card p-7">
        <button
          onClick={() => {
            setTpl(null);
            reset();
          }}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink/55 hover:text-ink"
        >
          <ArrowLeft size={16} /> All templates
        </button>
        <h2 className="mt-3 text-lg font-bold text-ink">{tpl.name}</h2>
        <div className="mt-5 space-y-4">
          {tpl.fields.map((f) => (
            <div key={f.key}>
              <label className="label">{f.label}</label>
              <input
                className="input"
                placeholder={f.placeholder}
                value={fields[f.key] ?? ""}
                onChange={(e) => {
                  setFields({ ...fields, [f.key]: e.target.value });
                  setCardUrl(null);
                  setSaved(false);
                }}
              />
            </div>
          ))}
          {tpl.id !== "holiday" && (
            <div>
              <label className="label">Photo link (optional)</label>
              <input
                className="input"
                placeholder={agent.audience === "broker" ? "https://… (a lifestyle photo)" : "https://… (a listing or lifestyle photo)"}
                value={fields.photo ?? ""}
                onChange={(e) => {
                  setFields({ ...fields, photo: e.target.value });
                  setCardUrl(null);
                  setSaved(false);
                }}
              />
            </div>
          )}
        </div>
        <button onClick={generate} disabled={loading} className="btn-primary mt-6 w-full">
          {loading ? <><Loader2 className="animate-spin" size={18} /> Rendering…</> : <><Wand2 size={18} /> Generate graphic</>}
        </button>
      </div>

      {/* preview */}
      <div className="card flex flex-col p-7">
        <h2 className="mb-4 font-bold text-ink">Preview</h2>
        {cardUrl && tpl.id === "marketing" ? (
          <div>
            <p className="mb-3 text-sm text-ink/55">Pick one of 3 designs.</p>
            <div className="grid grid-cols-3 gap-3">
              {MARKETING_STYLES.map((m) => (
                <button
                  key={m.id}
                  onClick={() => {
                    setStyle(m.id);
                    setSaved(false);
                  }}
                  className={`overflow-hidden rounded-xl text-left ring-2 transition ${style === m.id ? "ring-brand" : "ring-transparent hover:ring-ink/20"}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={buildCardUrl(tpl, fields, agent, m.id)} alt={m.label} className="aspect-square w-full" />
                  <div className="px-2 py-1.5 text-xs font-semibold text-ink">{m.label}</div>
                </button>
              ))}
            </div>
          </div>
        ) : cardUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cardUrl} alt="Rendered post" className="aspect-square w-full rounded-2xl ring-1 ring-ink/10" />
        ) : (
          <div className={`relative flex aspect-square w-full flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br ${tpl.accent} p-6 text-white`}>
            <div className="flex items-center justify-between">
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-white/20 text-sm font-bold">
                {agent.brand.logoLabel}
              </span>
              <span className="chip bg-white/20 text-xs text-white">{tpl.name.toUpperCase()}</span>
            </div>
            <div>
              {tpl.fields.map((f) => (
                <div
                  key={f.key}
                  className={f.key === "price" ? "text-3xl font-extrabold" : f.key === "quote" ? "text-2xl font-bold leading-snug" : "text-lg font-semibold"}
                >
                  {fields[f.key] || f.placeholder}
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2 text-xs font-medium text-white/80">
              {agent.headshotUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={agent.headshotUrl} alt="" className="h-8 w-8 rounded-full object-cover ring-2 ring-white" />
              ) : (
                <span className="grid h-8 w-8 place-items-center rounded-full bg-white/25 text-[11px] font-bold ring-2 ring-white">
                  {agent.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                </span>
              )}
              {agent.name}{agent.brokerage ? ` · ${agent.brokerage}` : ""}
            </div>
          </div>
        )}
        {cardUrl &&
          (saved ? (
            <div className="btn mt-4 w-full bg-emerald-600 text-white">
              <Check size={18} /> Saved to library
            </div>
          ) : (
            <button onClick={save} className="btn-dark mt-4 w-full">
              <Download size={18} /> Save to library
            </button>
          ))}
        {error && <p className="mt-3 text-sm text-rose-600">{error}</p>}
      </div>
    </div>
  );
}

function AiMode() {
  const router = useRouter();
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [image, setImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function generate() {
    if (!prompt.trim()) return;
    setLoading(true);
    setError(null);
    setImage(null);
    setSaved(false);
    try {
      const res = await fetch("/api/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      if (res.status === 503) {
        setError("Add your Gemini key (GEMINI_API_KEY) to enable AI images.");
      } else if (!res.ok) {
        setError("Couldn't generate that one — try a different prompt.");
      } else {
        const data = await res.json();
        setImage(data.imageUrl);
      }
    } catch {
      setError("Something went wrong generating the image.");
    }
    setLoading(false);
  }

  async function save() {
    if (!image) return;
    const r = await savePicture({
      title: prompt.slice(0, 60),
      caption: prompt,
      thumb: "from-indigo-600 to-purple-700",
      imageUrl: image,
    });
    if (r.error) return setError(r.error);
    setSaved(true);
    router.refresh();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card p-7">
        <div className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-white"><Sparkles size={18} /></span>
          <div>
            <h2 className="font-bold text-ink">AI image</h2>
            <p className="text-sm text-ink/55">Generate a background or lifestyle image from a prompt (Gemini, free tier).</p>
          </div>
        </div>
        <textarea
          className="input mt-5 min-h-[120px]"
          placeholder="e.g. A warm, modern Calgary living room at golden hour, cozy and inviting, no text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
        />
        <button onClick={generate} disabled={!prompt.trim() || loading} className="btn-primary mt-4 w-full">
          {loading ? <><Loader2 className="animate-spin" size={18} /> Generating…</> : <><Sparkles size={18} /> Generate image</>}
        </button>
        {error && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">{error}</p>}
        <p className="mt-4 text-xs text-ink/45">Tip: AI images are best for backgrounds and lifestyle shots — use Templates for exact prices and addresses.</p>
      </div>

      <div className="card flex flex-col p-7">
        <h2 className="mb-4 font-bold text-ink">Preview</h2>
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="AI generated" className="aspect-square w-full rounded-2xl object-cover ring-1 ring-ink/10" />
        ) : (
          <div className="flex aspect-square w-full items-center justify-center rounded-2xl bg-ink/[0.03] text-sm text-ink/40 ring-1 ring-ink/5">
            Your AI image will appear here
          </div>
        )}
        {image &&
          (saved ? (
            <div className="btn mt-4 w-full bg-emerald-600 text-white">
              <Check size={18} /> Saved to library
            </div>
          ) : (
            <button onClick={save} className="btn-dark mt-4 w-full">
              <Download size={18} /> Save to library
            </button>
          ))}
      </div>
    </div>
  );
}

function FaceNotice({ agent }: { agent: AccountView }) {
  if (agent.headshotUrl) return null;
  return (
    <div className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800 ring-1 ring-amber-200">
      Your face goes on every post. <a href="/dashboard/settings" className="font-semibold underline">Upload a headshot</a> so it
      replaces your initials.
    </div>
  );
}

// Swipeable listing carousel: cover + photo slides + contact slide (4:5).
function GalleryBuilder({ agent, onBack }: { agent: AccountView; onBack: () => void }) {
  const router = useRouter();
  const [f, setF] = useState<Record<string, string>>({});
  const [slides, setSlides] = useState<string[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const set = (k: string, v: string) => {
    setF({ ...f, [k]: v });
    setSlides(null);
    setSaved(false);
  };

  function slideUrl(template: string, extra: Record<string, string>) {
    return `/api/card?${new URLSearchParams({ template, ...agentParams(agent), ...extra }).toString()}`;
  }

  async function generate() {
    setLoading(true);
    setSaved(false);
    // Each line: photo URL, optionally followed by " | caption".
    const photos = (f.photos || "")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 8)
      .map((l) => {
        const [url, ...cap] = l.split("|");
        return { url: url.trim(), caption: cap.join("|").trim() };
      });
    const location = f.location || "";
    const urls = [
      slideUrl("gallery-cover", { l1: f.price || "", l2: location, l3: f.headline || "", photo: photos[0]?.url || "" }),
      ...photos.slice(1).map((ph) => slideUrl("gallery-slide", { l2: location, l3: ph.caption, photo: ph.url })),
      slideUrl("gallery-contact", { phone: f.phone || "", l3: f.tagline || "" }),
    ];
    await Promise.all(urls.map((u) => fetch(u).catch(() => {})));
    setSlides(urls);
    setLoading(false);
  }

  async function save() {
    if (!slides) return;
    await savePicture({
      title: `Picture Gallery${f.location ? ` — ${f.location}` : ""}`,
      caption: [f.headline, f.price, f.location].filter(Boolean).join(" · "),
      thumb: "from-black to-zinc-800",
      imageUrl: slides[0],
      slideUrls: slides,
      typeLabel: "Picture Gallery",
    });
    setSaved(true);
    router.refresh();
  }

  const field = (k: string, label: string, placeholder: string) => (
    <div>
      <label className="label">{label}</label>
      <input className="input" placeholder={placeholder} value={f[k] ?? ""} onChange={(e) => set(k, e.target.value)} />
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="card p-7">
        <button onClick={onBack} className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink/55 hover:text-ink">
          <ArrowLeft size={16} /> All templates
        </button>
        <h2 className="mt-3 text-lg font-bold text-ink">Picture Gallery</h2>
        <p className="mt-1 text-sm text-ink/55">
          A swipeable carousel: cover, up to 7 photo slides, and a contact slide with your face. Write captions for the buyer&apos;s
          lifestyle, not a feature list.
        </p>
        <FaceNotice agent={agent} />
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {field("price", "Price", "$10.75M")}
          {field("location", "Location", "Crescent Heights, Calgary")}
          {field("headline", "Cover headline", "The view you'll never get tired of")}
          {field("phone", "Phone (contact slide)", "403-555-0123")}
        </div>
        <div className="mt-4">
          <label className="label">Photos (one per line: photo link | caption)</label>
          <textarea
            className="input min-h-[140px] font-mono text-xs"
            placeholder={"https://…/front.jpg\nhttps://…/kitchen.jpg | The kitchen that makes Sunday brunch an event\nhttps://…/view.jpg | Wake up to the best view in the city"}
            value={f.photos ?? ""}
            onChange={(e) => set("photos", e.target.value)}
          />
          <p className="mt-1 text-xs text-ink/45">The first photo is the cover. Add a community photo or two to sell the neighbourhood.</p>
        </div>
        <div className="mt-4">{field("tagline", "Contact slide tagline (optional)", "Calgary new builds, done right")}</div>
        <button onClick={generate} disabled={loading} className="btn-primary mt-6 w-full">
          {loading ? <><Loader2 className="animate-spin" size={18} /> Rendering…</> : <><Wand2 size={18} /> Build carousel</>}
        </button>
      </div>

      {slides && (
        <div className="card p-7">
          <h2 className="mb-4 font-bold text-ink">Preview · {slides.length} slides</h2>
          <div className="flex snap-x gap-3 overflow-x-auto pb-2">
            {slides.map((u, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={u} alt={`Slide ${i + 1}`} className="aspect-[4/5] w-56 shrink-0 snap-start rounded-xl ring-1 ring-ink/10" />
            ))}
          </div>
          {saved ? (
            <div className="btn mt-4 w-full bg-emerald-600 text-white">
              <Check size={18} /> Saved to library
            </div>
          ) : (
            <button onClick={save} className="btn-dark mt-4 w-full">
              <Download size={18} /> Save to library
            </button>
          )}
        </div>
      )}
    </div>
  );
}
