"use client";

import * as React from "react";
import Image from "next/image";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from "lucide-react";

import { Section } from "@/components/landing/section";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { NoticiaAgencia } from "@/lib/noticias-agencia";
import { useLocale, useT } from "@/lib/i18n";

const IMAGEM_FALLBACK = "/crianca-shawadawa.jpg";
const INTERVALO_AUTO_MS = 2500;

function formatarData(iso: string, locale: "pt" | "en"): string {
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return iso.slice(0, 10);
  return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(data);
}

function FotoNoticia({
  src,
  alt,
  className,
}: {
  src: string | null;
  alt: string;
  className?: string;
}) {
  const [falhou, setFalhou] = React.useState(false);
  const url = !falhou && src ? src : IMAGEM_FALLBACK;

  return (
    <Image
      src={url}
      alt={alt}
      fill
      unoptimized
      className={className}
      onError={() => setFalhou(true)}
    />
  );
}

export function Noticias({ noticias }: { noticias: NoticiaAgencia[] }) {
  const { locale } = useLocale();
  const t = useT();

  const trilhoRef = React.useRef<HTMLDivElement>(null);
  const [pausado, setPausado] = React.useState(false);
  const [podeVoltar, setPodeVoltar] = React.useState(false);
  const [podeAvancar, setPodeAvancar] = React.useState(noticias.length > 1);
  const [progressoPct, setProgressoPct] = React.useState(20);

  const sincronizarEstadoScroll = React.useCallback(() => {
    const el = trilhoRef.current;
    if (!el) return;

    const maxScroll = Math.max(el.scrollWidth - el.clientWidth, 0);
    setPodeVoltar(el.scrollLeft > 4);
    setPodeAvancar(maxScroll > 4 && el.scrollLeft < maxScroll - 4);

    if (maxScroll <= 4) {
      setProgressoPct(100);
    } else {
      const razaoVisivel = Math.min(el.clientWidth / el.scrollWidth, 1);
      const deslocamento = el.scrollLeft / maxScroll;
      const pct = (razaoVisivel + (1 - razaoVisivel) * deslocamento) * 100;
      setProgressoPct(Math.round(Math.min(Math.max(pct, 12), 100)));
    }
  }, []);

  React.useEffect(() => {
    const id = requestAnimationFrame(sincronizarEstadoScroll);
    window.addEventListener("resize", sincronizarEstadoScroll);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("resize", sincronizarEstadoScroll);
    };
  }, [noticias.length, sincronizarEstadoScroll]);

  const navegar = React.useCallback((direcao: -1 | 1) => {
    const el = trilhoRef.current;
    if (!el) return;

    const primeiroFilho = el.firstElementChild as HTMLElement | null;
    const larguraCard = primeiroFilho ? primeiroFilho.offsetWidth + 20 : 360;
    const cardsPorTela = Math.max(
      1,
      Math.floor((el.clientWidth + 20) / larguraCard),
    );
    el.scrollBy({
      left: direcao * larguraCard * cardsPorTela,
      behavior: "smooth",
    });
  }, []);

  React.useEffect(() => {
    if (pausado || noticias.length <= 1) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const timer = window.setInterval(() => {
      const el = trilhoRef.current;
      if (!el) return;

      const maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll <= 4) return;

      if (el.scrollLeft >= maxScroll - 8) {
        el.scrollTo({ left: 0, behavior: "smooth" });
        return;
      }

      const primeiroFilho = el.firstElementChild as HTMLElement | null;
      const passo = primeiroFilho ? primeiroFilho.offsetWidth + 20 : 360;
      el.scrollBy({ left: passo, behavior: "smooth" });
    }, INTERVALO_AUTO_MS);

    return () => window.clearInterval(timer);
  }, [pausado, noticias.length]);

  if (noticias.length === 0) return null;

  return (
    <Section
      id="noticias"
      titulo={t.landing.noticias.titulo}
      subtitulo={t.landing.noticias.subtitulo}
    >
      <div
        onMouseEnter={() => setPausado(true)}
        onMouseLeave={() => setPausado(false)}
        onFocusCapture={() => setPausado(true)}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) {
            setPausado(false);
          }
        }}
      >
        <div className="-mt-5 mb-3 flex items-center justify-end gap-2 md:-mt-10 md:mb-4">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => navegar(-1)}
            disabled={!podeVoltar}
            aria-label={t.landing.noticias.anterior}
            className="size-8 rounded-full border-primary/35 bg-background"
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => navegar(1)}
            disabled={!podeAvancar}
            aria-label={t.landing.noticias.proxima}
            className="size-8 rounded-full border-primary/35 bg-background"
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>

        <div
          ref={trilhoRef}
          onScroll={sincronizarEstadoScroll}
          className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {noticias.map((item) => (
            <Card
              key={item.id}
              className="flex w-[86%] shrink-0 snap-start flex-col overflow-hidden border border-primary/40 bg-background py-0 ring-0 transition-colors hover:border-primary/70 sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)]"
            >
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex h-full flex-col"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-foreground/10 bg-muted">
                  <FotoNoticia
                    src={item.imagemUrl}
                    alt={item.imagemAlt}
                    className="object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                  />
                </div>

                <div className="flex flex-1 flex-col gap-2.5 p-4 md:p-5">
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Calendar className="size-3.5" />
                    {formatarData(item.publicadoEm, locale)}
                  </span>

                  <h3 className="line-clamp-3 font-heading text-base font-semibold leading-snug tracking-tight text-foreground transition-colors group-hover:text-primary">
                    {item.titulo}
                  </h3>

                  <p className="line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                    {item.resumo}
                  </p>

                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-foreground/10 pt-3 text-xs font-medium text-primary">
                    <span>{t.landing.noticias.lerMateria}</span>
                    <ExternalLink className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </div>
              </a>
            </Card>
          ))}
        </div>

        <div
          aria-hidden
          className="mt-4 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-primary/15"
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out"
            style={{ width: `${progressoPct}%` }}
          />
        </div>
      </div>
    </Section>
  );
}
