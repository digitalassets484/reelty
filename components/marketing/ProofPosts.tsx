import Image from "next/image";

export type ProofPost = {
  code: string;
  kind: "reel" | "p";
  stat: string;
  unit: string;
  type: string;
  acct: string;
};

// Real posts our team made (Peter's @newbuildguy and @celestina.realtor). Counts read on Instagram, Dec 16 2026.
// Never invent or round up these numbers; refresh them from Instagram when updating.
export const PROOF_POSTS: ProofPost[] = [
  { code: "DeHbTKjzb3P", kind: "reel", stat: "444K", unit: "views", type: "Data reel", acct: "newbuildguy" },
  { code: "DgcnL1QRDHI", kind: "reel", stat: "163K", unit: "views", type: "Local data", acct: "newbuildguy" },
  { code: "DeZ2_o8TjRe", kind: "reel", stat: "22.7K", unit: "views", type: "Market update", acct: "newbuildguy" },
  { code: "DfcdU0rxKdR", kind: "reel", stat: "8,230", unit: "views", type: "Home tour", acct: "celestina.realtor" },
  { code: "DgaDOSqzAJs", kind: "p", stat: "2,172", unit: "likes · 332 comments", type: "Breaking news", acct: "newbuildguy" },
  { code: "DZcskJpT16L", kind: "reel", stat: "1,704", unit: "views", type: "Local news video", acct: "newbuildguy" },
];

export function ProofPosts({ posts }: { posts: ProofPost[] }) {
  return (
    <div className={`-mx-5 mt-12 flex snap-x scroll-pl-5 gap-4 overflow-x-auto px-5 pb-2 sm:-mx-6 sm:scroll-pl-6 sm:px-6 lg:mx-0 lg:grid ${posts.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-6"} lg:overflow-visible lg:px-0`}>
      {posts.map((p) => (
        <a
          key={p.code}
          href={`https://www.instagram.com/${p.kind}/${p.code}/`}
          target="_blank"
          rel="noopener noreferrer"
          className="group w-[44vw] max-w-[200px] shrink-0 snap-start lg:w-auto lg:max-w-none"
        >
          <div className="relative aspect-[9/16] overflow-hidden rounded-2xl bg-ink shadow-sm ring-1 ring-ink/10 transition group-hover:-translate-y-1 group-hover:shadow-lg">
            <Image
              src={`/proof/${p.code}.jpg`}
              alt={`${p.type} post by @${p.acct}`}
              fill
              sizes="(min-width: 1024px) 180px, 44vw"
              className={p.kind === "p" ? "object-contain" : "object-cover object-top"}
            />
          </div>
          <div className="mt-3 text-center">
            <div className="text-2xl font-black tracking-tight text-ink">{p.stat}</div>
            <div className="text-xs font-semibold uppercase tracking-wide text-ink/60">{p.unit}</div>
            <div className="mt-2 inline-block rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">{p.type}</div>
            <div className="mt-1 text-xs text-ink/50">@{p.acct}</div>
          </div>
        </a>
      ))}
    </div>
  );
}
