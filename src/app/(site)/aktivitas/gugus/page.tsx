import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { activitiesPath, gugusList } from "@/content/site";
import { OrnamentLayer, type FloatSpec } from "@/components/Ornament";

const ORNAMENTS = [
  { name: "kembang", tone: "magenta", size: 42, x: "93%", y: "2%", rotate: 8, opacity: 0.64, hideSm: true },
  { name: "kitir", tone: "gold", size: 30, x: "49%", y: "2%", rotate: -10, opacity: 0.58, hideSm: true },
  { name: "bintang", tone: "forest", size: 26, x: "2%", y: "38%", rotate: 8, opacity: 0.34, hideSm: true },
  { name: "kawung", tone: "gold", size: 46, x: "96%", y: "78%", rotate: -10, opacity: 0.38, hideSm: true },
] satisfies readonly FloatSpec[];

export const metadata: Metadata = {
  title: "Gugus NFL Camp 2026 — Filosofi & Isu Strategis",
  description:
    "Mengenal lima gugus NFL Camp 2026: Mosalaki (Lingkungan), Tonaas (Sosial Budaya), Pangarsa (Pendidikan), Datuk (Teknologi), dan Damang (Ekonomi).",
  alternates: { canonical: "/aktivitas/gugus" },
};

export default function GugusPage() {
  return (
    <section className="section gugus-page" aria-labelledby="gugusTitle">
      <OrnamentLayer specs={ORNAMENTS} />
      <div className="section-container">
        <div className="gugus-page-header">
          <Link className="text-link gugus-back-link" href={activitiesPath}>
            <span aria-hidden="true">←</span> Kembali ke Aktivitas
          </Link>
          <h1 id="gugusTitle" className="h2">
            Gugus <em>NFL Camp 2026</em>
          </h1>
          <p className="gugus-page-intro">
            Lima nama gugus yang terinspirasi dari gelar kepemimpinan adat
            Nusantara, mencerminkan nilai luhur dan lima isu strategis NFL 2026.
          </p>
        </div>

        <div
          className="gugus-detail-grid"
          aria-label="Daftar lima gugus NFL Camp 2026"
        >
          {gugusList.map((g, i) => (
            <article
              className={`card gugus-detail-card tone-${g.tone}`}
              id={g.slug}
              key={g.slug}
            >
              <div className="gugus-detail-banner">
                <Image
                  src={g.banner}
                  alt={`Poster gugus ${g.name}`}
                  fill
                  sizes="(max-width: 760px) 92vw, 560px"
                />
                <span className="gugus-detail-no" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
              </div>
              <div className="gugus-detail-body">
                <div className="gugus-detail-top">
                  <h2>{g.name}</h2>
                  <span className="gugus-issue-pill">Isu {g.issue}</span>
                </div>
                <p>{g.description}</p>
                <p className="gugus-guides-label">Pemandu</p>
                <div className="gugus-guides" aria-label={`Pemandu ${g.name}`}>
                  {g.guides.map((guide) => (
                    <figure className="gugus-guide" key={guide.name}>
                      <div className="gugus-guide-frame">
                        <Image
                          className="gugus-guide-background"
                          src="/gugus/Background.svg"
                          alt=""
                          fill
                          sizes="(max-width: 760px) 42vw, (max-width: 1200px) 23vw, 220px"
                          unoptimized
                        />
                        <Image
                          className="gugus-guide-photo"
                          src={guide.photo}
                          alt={`Foto pemandu ${guide.name}`}
                          fill
                          sizes="(max-width: 760px) 42vw, (max-width: 1200px) 23vw, 220px"
                          unoptimized
                        />
                      </div>
                      <figcaption>{guide.name}</figcaption>
                    </figure>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
