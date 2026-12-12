import { ImageResponse } from "next/og";

export const runtime = "edge";

// Free, in-house branded picture-post renderer (no Placid, no external API).
// Every card carries the agent: their face (headshot, or initials until one is
// uploaded), name, brokerage and handle.
//
// Square 1080x1080: just-listed, open-house, just-sold, quote, marketing, holiday
// Portrait 1080x1350 (4:5): gallery-cover, gallery-slide, gallery-contact

const GRAD: Record<string, [string, string]> = {
  "just-listed": ["#2F6BFF", "#1E4FD6"],
  "open-house": ["#10b981", "#0d9488"],
  "just-sold": ["#f59e0b", "#ea580c"],
  quote: ["#6366f1", "#9333ea"],
  holiday: ["#b91c1c", "#7f1d1d"],
};

const BLUE = "#2F6BFF";

type P = {
  template: string;
  tag: string;
  logo: string;
  agent: string;
  brokerage: string;
  handle: string;
  phone: string;
  face: string;
  l1: string;
  l2: string;
  l3: string;
  photo: string;
  style: string;
  primary: string;
};

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const g = (k: string, d = "") => sp.get(k) || d;
  const p: P = {
    template: g("template", "just-listed"),
    tag: g("tag"),
    logo: g("logo", "PE"),
    agent: g("agent"),
    brokerage: g("brokerage"),
    handle: g("handle"),
    phone: g("phone"),
    face: safeUrl(g("face")),
    l1: g("l1"),
    l2: g("l2"),
    l3: g("l3"),
    photo: safeUrl(g("photo")),
    style: g("style", "bold"),
    primary: /^#[0-9a-fA-F]{6}$/.test(g("primary")) ? g("primary") : BLUE,
  };

  if (p.template.startsWith("gallery-")) {
    const body =
      p.template === "gallery-cover" ? <GalleryCover p={p} /> : p.template === "gallery-contact" ? <GalleryContact p={p} /> : <GallerySlide p={p} />;
    return new ImageResponse(body, { width: 1080, height: 1350 });
  }
  if (p.template === "marketing") {
    return new ImageResponse(<Marketing p={p} />, { width: 1080, height: 1080 });
  }
  return new ImageResponse(<Square p={p} />, { width: 1080, height: 1080 });
}

// Only http(s) images; anything else is ignored.
function safeUrl(u: string) {
  return /^https?:\/\//.test(u) ? u : "";
}

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]!.toUpperCase())
      .join("") || "★"
  );
}

function Face({ p, size, ring = "white" }: { p: P; size: number; ring?: string }) {
  return p.face ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={p.face}
      width={size}
      height={size}
      style={{ width: size, height: size, borderRadius: size, objectFit: "cover", border: `5px solid ${ring}` }}
    />
  ) : (
    <div
      style={{
        display: "flex",
        width: size,
        height: size,
        borderRadius: size,
        backgroundColor: "rgba(255,255,255,0.25)",
        border: `5px solid ${ring}`,
        alignItems: "center",
        justifyContent: "center",
        fontSize: size * 0.38,
        fontWeight: 800,
        color: "white",
      }}
    >
      {initials(p.agent)}
    </div>
  );
}

// The agent's face + details, at the bottom of every square card.
function AgentStrip({ p, dark = false }: { p: P; dark?: boolean }) {
  const sub = [p.brokerage, p.handle].filter(Boolean).join(" · ");
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
      <Face p={p} size={124} ring={dark ? p.primary : "white"} />
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", fontSize: 40, fontWeight: 800 }}>{p.agent}</div>
        {sub ? <div style={{ display: "flex", fontSize: 28, fontWeight: 500, opacity: 0.8, marginTop: 4 }}>{sub}</div> : null}
      </div>
    </div>
  );
}

function Pill({ text, bg = "rgba(255,255,255,0.22)", color = "white" }: { text: string; bg?: string; color?: string }) {
  return (
    <div
      style={{
        display: "flex",
        padding: "14px 30px",
        borderRadius: 999,
        backgroundColor: bg,
        color,
        fontSize: 28,
        fontWeight: 700,
        letterSpacing: 2,
      }}
    >
      {text.toUpperCase()}
    </div>
  );
}

function LogoBox({ p }: { p: P }) {
  return (
    <div
      style={{
        display: "flex",
        width: 88,
        height: 88,
        borderRadius: 22,
        backgroundColor: "rgba(255,255,255,0.22)",
        alignItems: "center",
        justifyContent: "center",
        fontSize: 42,
        fontWeight: 800,
      }}
    >
      {p.logo}
    </div>
  );
}

function Square({ p }: { p: P }) {
  const [from, to] = GRAD[p.template] || GRAD["just-listed"];
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        color: "white",
        fontFamily: "sans-serif",
        ...(p.photo
          ? { backgroundImage: `url(${p.photo})`, backgroundSize: "cover", backgroundPosition: "center" }
          : { backgroundImage: `linear-gradient(135deg, ${from}, ${to})` }),
      }}
    >
      {p.photo ? <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(11,17,32,0.45)" }} /> : null}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <LogoBox p={p} />
        {p.tag ? <Pill text={p.tag} /> : null}
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        {p.l1 ? <div style={{ display: "flex", fontSize: 66, fontWeight: 800, lineHeight: 1.05 }}>{p.l1}</div> : null}
        {p.l2 ? <div style={{ display: "flex", fontSize: 96, fontWeight: 900, marginTop: 10 }}>{p.l2}</div> : null}
        {p.l3 ? <div style={{ display: "flex", fontSize: 38, fontWeight: 500, marginTop: 18, opacity: 0.92 }}>{p.l3}</div> : null}
      </div>
      <AgentStrip p={p} />
    </div>
  );
}

// Marketing piece: 3 designs (bold / clean / photo) offered side by side.
function Marketing({ p }: { p: P }) {
  const clean = p.style === "clean";
  const photo = p.style === "photo" && p.photo;
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        fontFamily: "sans-serif",
        color: clean ? "#0B1120" : "white",
        ...(photo
          ? { backgroundImage: `url(${p.photo})`, backgroundSize: "cover", backgroundPosition: "center" }
          : clean
            ? { backgroundColor: "#ffffff" }
            : p.style === "photo"
              ? { backgroundColor: "#0B1120" }
              : { backgroundImage: `linear-gradient(150deg, ${p.primary}, #0B1120)` }),
      }}
    >
      {photo ? (
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundImage: "linear-gradient(180deg, rgba(11,17,32,0.15), rgba(11,17,32,0.85))",
          }}
        />
      ) : null}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        {clean ? <div style={{ display: "flex", width: 120, height: 14, borderRadius: 7, backgroundColor: p.primary }} /> : <LogoBox p={p} />}
        {p.tag ? <Pill text={p.tag} bg={clean ? p.primary : "rgba(255,255,255,0.22)"} /> : null}
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        {p.l1 ? (
          <div style={{ display: "flex", fontSize: clean ? 78 : 88, fontWeight: 900, lineHeight: 1.02, letterSpacing: -1 }}>{p.l1}</div>
        ) : null}
        {p.l2 ? <div style={{ display: "flex", fontSize: 38, fontWeight: 500, marginTop: 22, opacity: 0.85 }}>{p.l2}</div> : null}
        {p.l3 ? (
          <div style={{ display: "flex", marginTop: 34 }}>
            <Pill text={p.l3} bg={clean ? "#0B1120" : "white"} color={clean ? "white" : "#0B1120"} />
          </div>
        ) : null}
      </div>
      <AgentStrip p={p} dark={clean} />
    </div>
  );
}

// ── Picture gallery (4:5, white-on-black, blue accents) ──

function Location({ text }: { text: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
      <div style={{ display: "flex", width: 90, height: 3, backgroundColor: "white", opacity: 0.7 }} />
      <div style={{ display: "flex", fontSize: 32, fontWeight: 700, letterSpacing: 4 }}>{text.toUpperCase()}</div>
      <div style={{ display: "flex", width: 90, height: 3, backgroundColor: "white", opacity: 0.7 }} />
    </div>
  );
}

function GalleryCover({ p }: { p: P }) {
  // l1 = price, l2 = location, l3 = headline
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", backgroundColor: "#000", color: "white", fontFamily: "sans-serif", padding: 60 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, padding: "10px 28px 10px 10px", borderRadius: 999, border: `3px solid ${p.primary}` }}>
          <Face p={p} size={64} ring={p.primary} />
          <div style={{ display: "flex", fontSize: 28, fontWeight: 700 }}>{p.handle || p.agent}</div>
        </div>
        {p.l1 ? <div style={{ display: "flex", fontSize: 92, fontWeight: 900, color: "white" }}>{p.l1}</div> : null}
      </div>
      <div style={{ display: "flex", marginTop: 36, width: 960, height: 760, borderRadius: 28, overflow: "hidden", backgroundColor: "#111" }}>
        {p.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.photo} width={960} height={760} style={{ width: 960, height: 760, objectFit: "cover" }} />
        ) : null}
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 34 }}>
        {p.l2 ? <Location text={p.l2} /> : null}
        {p.l3 ? <div style={{ display: "flex", fontSize: 46, fontWeight: 800, marginTop: 16, textAlign: "center" }}>{p.l3}</div> : null}
        <div style={{ display: "flex", fontSize: 26, fontWeight: 700, marginTop: 18, color: p.primary, letterSpacing: 3 }}>SLIDE FOR MORE INFO ››</div>
      </div>
    </div>
  );
}

function GallerySlide({ p }: { p: P }) {
  // l2 = location, l3 = caption
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-end",
        alignItems: "center",
        color: "white",
        fontFamily: "sans-serif",
        padding: 70,
        backgroundColor: "#000",
        ...(p.photo ? { backgroundImage: `url(${p.photo})`, backgroundSize: "cover", backgroundPosition: "center" } : {}),
      }}
    >
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 620, backgroundImage: "linear-gradient(180deg, rgba(0,0,0,0), rgba(0,0,0,0.85))" }} />
      {p.l2 ? <Location text={p.l2} /> : null}
      {p.l3 ? <div style={{ display: "flex", fontSize: 50, fontWeight: 800, marginTop: 20, textAlign: "center", lineHeight: 1.15 }}>{p.l3}</div> : null}
    </div>
  );
}

function GalleryContact({ p }: { p: P }) {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", backgroundColor: "#000", color: "white", fontFamily: "sans-serif" }}>
      {/* headshot hero, bleeding off the bottom-right */}
      <div style={{ position: "absolute", right: -60, bottom: 0, display: "flex" }}>
        {p.face ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.face} width={720} height={900} style={{ width: 720, height: 900, objectFit: "cover", borderTopLeftRadius: 360 }} />
        ) : (
          <div style={{ display: "flex", width: 720, height: 900, borderTopLeftRadius: 360, backgroundColor: "#111", alignItems: "center", justifyContent: "center", fontSize: 240, fontWeight: 900, color: p.primary }}>
            {initials(p.agent)}
          </div>
        )}
      </div>
      <div style={{ display: "flex", flexDirection: "column", padding: 70, width: 640 }}>
        <div style={{ display: "flex", width: 160, height: 14, borderRadius: 7, backgroundColor: p.primary }} />
        <div style={{ display: "flex", fontSize: 76, fontWeight: 900, lineHeight: 1.02, marginTop: 40 }}>BOOK A PRIVATE SHOWING</div>
        <div style={{ display: "flex", fontSize: 48, fontWeight: 800, marginTop: 60 }}>{p.agent}</div>
        {p.brokerage ? <div style={{ display: "flex", fontSize: 32, opacity: 0.75, marginTop: 8 }}>{p.brokerage}</div> : null}
        {p.phone ? (
          <div style={{ display: "flex", marginTop: 40, padding: "18px 30px", borderRadius: 16, backgroundColor: p.primary, fontSize: 38, fontWeight: 800 }}>
            {p.phone}
          </div>
        ) : null}
        {p.handle ? <div style={{ display: "flex", fontSize: 32, fontWeight: 700, marginTop: 28, color: p.primary }}>{p.handle}</div> : null}
        {p.l3 ? <div style={{ display: "flex", fontSize: 28, opacity: 0.7, marginTop: 18 }}>{p.l3}</div> : null}
      </div>
    </div>
  );
}
