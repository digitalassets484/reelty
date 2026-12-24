import Image from "next/image";

// Building blocks shared by the public pages (realtors, mortgage brokers).

// Swipe row on phones and tablets, a 5-up grid on desktop.
export const SAMPLE_ROW =
  "-mx-5 flex snap-x scroll-pl-5 gap-4 overflow-x-auto px-5 pb-2 sm:-mx-6 sm:scroll-pl-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0";

export function SectionHead({ eyebrow, title, sub }: { eyebrow: string; title: string; sub?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <div className="text-xs font-bold uppercase tracking-widest text-brand">{eyebrow}</div>
      <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{title}</h2>
      {sub && <p className="mt-3 text-ink/55">{sub}</p>}
    </div>
  );
}

export function Feature({ icon: Icon, title, text }: { icon: React.ElementType; title: string; text: string }) {
  return (
    <div className="card p-6">
      <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand/10 text-brand">
        <Icon size={20} />
      </span>
      <h3 className="mt-4 font-bold text-ink">{title}</h3>
      <p className="mt-1.5 text-sm text-ink/60">{text}</p>
    </div>
  );
}


export function Phone({
  src,
  alt,
  w,
  h,
  className,
  video,
}: {
  src: string;
  alt: string;
  w: number;
  h: number;
  className: string;
  video?: boolean;
}) {
  return (
    <div className={`absolute overflow-hidden rounded-[1.6rem] bg-ink p-1.5 shadow-2xl ring-1 ring-ink/10 ${className}`}>
      <div className="relative overflow-hidden rounded-[1.25rem]">
        <Image src={src} alt={alt} width={w} height={h} className="h-auto w-full" priority />
        {video && <PlayBadge />}
      </div>
    </div>
  );
}

export function Sample({ src, label, w, h, video }: { src: string; label: string; w: number; h: number; video?: boolean }) {
  return (
    <figure className="group w-[44%] shrink-0 snap-start sm:w-[30%] lg:w-auto">
      <div className="relative overflow-hidden rounded-2xl bg-ink/5 ring-1 ring-ink/10">
        <Image
          src={src}
          alt={`${label} sample`}
          width={w}
          height={h}
          sizes="(min-width: 1024px) 20vw, (min-width: 640px) 33vw, 50vw"
          className="h-auto w-full transition duration-300 group-hover:scale-[1.03]"
        />
        {video && <PlayBadge />}
      </div>
      <figcaption className="mt-2 text-center text-xs font-semibold text-ink/60">{label}</figcaption>
    </figure>
  );
}

function PlayBadge() {
  return (
    <span className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-black/55 text-white backdrop-blur">
      <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M8 5v14l11-7z" />
      </svg>
    </span>
  );
}
