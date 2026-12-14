"use client";

import * as React from "react";
import { ChevronDown, X } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ESTAGIOS_EVOLUCAO,
  SeletorEstagios,
} from "@/components/dashboard/seletor-estagio";
import {
  TextoDigitado,
  useProgressoDigitacao,
} from "@/components/dashboard/texto-digitado";
import {
  serieExecucao,
  serieExecucaoPorOrgao,
  type EstagioEvolucao,
  type SerieOrgao,
} from "@/data/historico";
import { SERIES_COLORS, corSecretaria, getRotulosEstagio } from "@/lib/estagios";
import { useFormat, useLocale, useT } from "@/lib/i18n";
import { cn, executarTransicaoVisual } from "@/lib/utils";

function nomeTransicaoOrgao(codigo: string): string {
  return `evolucao-orgao-${codigo.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
}

function CardOrgaoTopo({
  orgao,
  cor,
  varPct,
  aberto,
  onToggle,
}: {
  orgao: SerieOrgao;
  cor: string;
  varPct: number | null;
  aberto: boolean;
  onToggle: () => void;
}) {
  const t = useT();
  const { formatVariacao } = useFormat();

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={aberto}
      aria-label={
        aberto
          ? t.painel.mostrarNome(orgao.sigla)
          : t.painel.mostrarValores(orgao.sigla)
      }
      className="flex w-full cursor-pointer flex-col text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
    >
      <div
        className="flex w-full items-baseline justify-between gap-2 border-b border-foreground/10 px-4 py-2.5"
        style={{
          backgroundColor: `color-mix(in oklab, ${cor} 70%, var(--card))`,
        }}
      >
        <CardTitle className="min-w-0 truncate text-[13px] font-semibold tracking-tight text-foreground">
          {orgao.sigla}
        </CardTitle>
        <span className="flex shrink-0 items-center gap-1.5">
          <span
            className={cn(
              "rounded-full bg-background/85 px-2 py-0.5 text-[11px] font-semibold ring-1 ring-foreground/10 tabular-nums",
              varPct === null
                ? "text-muted-foreground"
                : varPct >= 0
                  ? "text-[#2f9e44]"
                  : "text-[#c92a2a]",
            )}
          >
            {varPct !== null ? formatVariacao(varPct) : "—"}
          </span>
          <ChevronDown
            className={cn(
              "size-3.5 text-foreground/75 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
              aberto && "rotate-180",
            )}
          />
        </span>
      </div>

      <CardHeader className="w-full gap-1 px-4 py-2.5">
        <p
          className={cn(
            "text-xs leading-snug text-muted-foreground",
            !aberto && "min-h-[2rem]",
          )}
        >
          {orgao.nome}
        </p>
      </CardHeader>
    </button>
  );
}

function CardOrgaoCompacto({
  orgao,
  estagio,
  anoAnterior,
  anoAtual,
  onAbrir,
}: {
  orgao: SerieOrgao;
  estagio: EstagioEvolucao;
  anoAnterior: number;
  anoAtual: number;
  onAbrir: (codigo: string) => void;
}) {
  const cor = corSecretaria(orgao.nome);
  const vAnt = orgao.porAno[anoAnterior]?.[estagio] ?? 0;
  const vAtu = orgao.porAno[anoAtual]?.[estagio] ?? 0;
  const varPct = vAnt > 0 ? (vAtu - vAnt) / vAnt : null;

  return (
    <Card
      className="gap-0 py-0 ring-1 ring-foreground/10 transition-colors hover:ring-foreground/25"
      style={{
        backgroundColor: `color-mix(in oklab, ${cor} 22%, var(--card))`,
        viewTransitionName: nomeTransicaoOrgao(orgao.codigo),
      }}
    >
      <CardOrgaoTopo
        orgao={orgao}
        cor={cor}
        varPct={varPct}
        aberto={false}
        onToggle={() => onAbrir(orgao.codigo)}
      />
    </Card>
  );
}

function CardOrgaoFoco({
  orgao,
  estagio,
  anoAnterior,
  anoAtual,
  onFechar,
}: {
  orgao: SerieOrgao;
  estagio: EstagioEvolucao;
  anoAnterior: number;
  anoAtual: number;
  onFechar: () => void;
}) {
  const t = useT();
  const { locale } = useLocale();
  const { formatMoeda, formatPercent, formatVariacao, formatVariacaoMoeda } =
    useFormat();
  const rotulosEstagio = getRotulosEstagio(locale);
  const tempo = useProgressoDigitacao(`${orgao.codigo}-${estagio}`);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFechar();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onFechar]);

  const cor = corSecretaria(orgao.nome);
  const dAnt = orgao.porAno[anoAnterior];
  const dAtu = orgao.porAno[anoAtual];
  const vAnt = dAnt ? dAnt[estagio] : 0;
  const vAtu = dAtu ? dAtu[estagio] : 0;
  const delta = vAtu - vAnt;
  const varPct = vAnt > 0 ? delta / vAnt : null;

  const pctExecAnt =
    dAnt && dAnt.ocadAtualizado > 0
      ? dAnt.ocadLiquidado / dAnt.ocadAtualizado
      : null;
  const pctExecAtu =
    dAtu && dAtu.ocadAtualizado > 0
      ? dAtu.ocadLiquidado / dAtu.ocadAtualizado
      : null;
  const larguraAnt =
    pctExecAnt !== null ? Math.min(Math.max(pctExecAnt * 100, 0), 100) : 0;
  const larguraAtu =
    pctExecAtu !== null ? Math.min(Math.max(pctExecAtu * 100, 0), 100) : 0;

  return (
    <Card
      className="w-full gap-0 py-0 ring-1 ring-foreground/15"
      style={{
        backgroundColor: `color-mix(in oklab, ${cor} 22%, var(--card))`,
        viewTransitionName: nomeTransicaoOrgao(orgao.codigo),
      }}
    >
      <CardOrgaoTopo
        orgao={orgao}
        cor={cor}
        varPct={varPct}
        aberto
        onToggle={onFechar}
      />

      <CardContent className="grid grid-cols-1 gap-5 border-t border-foreground/10 px-4 py-4 text-xs lg:grid-cols-[minmax(260px,0.85fr)_1.4fr]">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
              <TextoDigitado
                texto={`${rotulosEstagio[estagio]} (${anoAnterior})`}
                tempo={tempo}
                inicioMs={30}
                duracaoMs={180}
                className="text-muted-foreground"
              />
              <TextoDigitado
                texto={formatMoeda(vAnt)}
                tempo={tempo}
                inicioMs={50}
                duracaoMs={180}
                className="ml-auto shrink-0 whitespace-nowrap font-medium text-foreground tabular-nums"
              />
            </div>

            <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
              <TextoDigitado
                texto={`${rotulosEstagio[estagio]} (${anoAtual})`}
                tempo={tempo}
                inicioMs={75}
                duracaoMs={180}
                className="text-muted-foreground"
              />
              <TextoDigitado
                texto={formatMoeda(vAtu)}
                tempo={tempo}
                inicioMs={95}
                duracaoMs={180}
                className="ml-auto shrink-0 whitespace-nowrap font-semibold text-foreground tabular-nums"
              />
            </div>

            <div className="mt-0.5 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 border-t border-foreground/10 pt-1.5">
              <TextoDigitado
                texto={t.evolucao.variacaoColuna}
                tempo={tempo}
                inicioMs={120}
                duracaoMs={160}
                className="text-muted-foreground"
              />
              <TextoDigitado
                texto={`${formatVariacaoMoeda(delta)}${varPct !== null ? ` (${formatVariacao(varPct)})` : ""}`}
                tempo={tempo}
                inicioMs={140}
                duracaoMs={180}
                className={cn(
                  "ml-auto shrink-0 whitespace-nowrap font-semibold tabular-nums",
                  delta >= 0 ? "text-[#2f9e44]" : "text-[#e9776f]",
                )}
              />
            </div>
          </div>

          <div className="flex flex-col gap-2 border-t border-foreground/10 pt-2.5">
            {[
              { ano: anoAnterior, pct: pctExecAnt, largura: larguraAnt, corBarra: "var(--chart-3)" },
              { ano: anoAtual, pct: pctExecAtu, largura: larguraAtu, corBarra: SERIES_COLORS.ocadLiquidado },
            ].map((item, idx) => (
              <div key={item.ano} className="flex flex-col gap-1">
                <div className="flex items-baseline justify-between gap-2 text-[11px] text-muted-foreground tabular-nums">
                  <TextoDigitado
                    texto={t.evolucao.execucaoEmAno(
                      item.ano,
                      item.pct !== null ? formatPercent(item.pct) : "—",
                    )}
                    tempo={tempo}
                    inicioMs={170 + idx * 45}
                    duracaoMs={170}
                  />
                </div>
                <div
                  aria-hidden
                  className="h-1.5 w-full overflow-hidden rounded-full bg-foreground/10"
                >
                  <div
                    className="h-full rounded-full transition-[width] delay-100 duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                    style={{
                      width: tempo > 0 ? `${item.largura}%` : "0%",
                      backgroundColor: item.corBarra,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-foreground/10 pt-3 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
          <div className="flex flex-col divide-y divide-foreground/10">
            {ESTAGIOS_EVOLUCAO.map((item, idx) => {
              const va = dAnt ? dAnt[item.key] : 0;
              const vb = dAtu ? dAtu[item.key] : 0;
              const varEstagio = va > 0 ? (vb - va) / va : null;
              const inicioItem = 200 + idx * 50;

              return (
                <div
                  key={item.key}
                  className={cn(
                    "py-2 first:pt-0 last:pb-0",
                    item.key === estagio && "rounded-md bg-background/45 px-2",
                  )}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                    <span className="flex min-w-0 items-center gap-1.5 font-medium text-foreground">
                      <span
                        className="size-2 shrink-0 rounded-sm"
                        style={{ background: item.cor }}
                      />
                      <TextoDigitado
                        texto={rotulosEstagio[item.key]}
                        tempo={tempo}
                        inicioMs={inicioItem}
                        duracaoMs={180}
                      />
                    </span>
                    <TextoDigitado
                      texto={varEstagio !== null ? formatVariacao(varEstagio) : "—"}
                      tempo={tempo}
                      inicioMs={inicioItem + 40}
                      duracaoMs={140}
                      className={cn(
                        "ml-auto shrink-0 whitespace-nowrap font-semibold tabular-nums",
                        varEstagio === null
                          ? "text-muted-foreground"
                          : varEstagio >= 0
                            ? "text-[#2f9e44]"
                            : "text-[#e9776f]",
                      )}
                    />
                  </div>

                  <div className="mt-0.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 pl-3.5 text-[11px] text-muted-foreground tabular-nums">
                    <TextoDigitado
                      texto={`${anoAnterior}: ${formatMoeda(va)}`}
                      tempo={tempo}
                      inicioMs={inicioItem + 30}
                      duracaoMs={200}
                    />
                    <TextoDigitado
                      texto={`${anoAtual}: ${formatMoeda(vb)}`}
                      tempo={tempo}
                      inicioMs={inicioItem + 60}
                      duracaoMs={200}
                      className="ml-auto shrink-0 whitespace-nowrap font-medium text-foreground"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>

      <div className="flex items-center justify-end border-t border-foreground/10 px-4 py-2.5">
        <button
          type="button"
          onClick={onFechar}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-foreground/15 bg-background/70 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <X className="size-3.5" />
          <span>{t.evolucao.fechar}</span>
        </button>
      </div>
    </Card>
  );
}

/**
 * Seção comparativa da evolução anual por órgão (2025 × 2026) com seletor
 * explícito entre os cinco estágios da despesa e abertura em foco ao clique.
 */
export function EvolucaoOrgao() {
  const t = useT();

  const anoAnterior = serieExecucao[0]?.ano ?? 2025;
  const anoAtual = serieExecucao[serieExecucao.length - 1]?.ano ?? 2026;
  const [estagio, setEstagio] = React.useState<EstagioEvolucao>("ocadLiquidado");
  const [orgaoAbertoCodigo, setOrgaoAbertoCodigo] = React.useState<
    string | null
  >(null);

  const orgaosOrdenados = React.useMemo(
    () =>
      [...serieExecucaoPorOrgao].sort(
        (a, b) =>
          (b.porAno[anoAtual]?.[estagio] ?? 0) -
          (a.porAno[anoAtual]?.[estagio] ?? 0),
      ),
    [anoAtual, estagio],
  );

  const orgaoAberto = React.useMemo(
    () =>
      orgaoAbertoCodigo
        ? (orgaosOrdenados.find((o) => o.codigo === orgaoAbertoCodigo) ?? null)
        : null,
    [orgaoAbertoCodigo, orgaosOrdenados],
  );

  const trocarEstagio = React.useCallback((novoEstagio: EstagioEvolucao) => {
    executarTransicaoVisual(() => setEstagio(novoEstagio));
  }, []);

  const abrirOrgao = React.useCallback((codigo: string) => {
    executarTransicaoVisual(() => setOrgaoAbertoCodigo(codigo));
  }, []);

  const fecharOrgao = React.useCallback(() => {
    executarTransicaoVisual(() => setOrgaoAbertoCodigo(null));
  }, []);

  return (
    <section className="flex flex-col gap-4 border-t border-border/50 pt-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold tracking-tight">
          {t.evolucao.evolucaoOrgaoTitulo}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t.evolucao.evolucaoOrgaoDica}
        </p>
      </div>

      <SeletorEstagios valor={estagio} onChange={trocarEstagio} />

      {orgaoAberto ? (
        <CardOrgaoFoco
          key={orgaoAberto.codigo}
          orgao={orgaoAberto}
          estagio={estagio}
          anoAnterior={anoAnterior}
          anoAtual={anoAtual}
          onFechar={fecharOrgao}
        />
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] items-start gap-3.5">
          {orgaosOrdenados.map((orgao) => (
            <CardOrgaoCompacto
              key={orgao.codigo}
              orgao={orgao}
              estagio={estagio}
              anoAnterior={anoAnterior}
              anoAtual={anoAtual}
              onAbrir={abrirOrgao}
            />
          ))}
        </div>
      )}
    </section>
  );
}
