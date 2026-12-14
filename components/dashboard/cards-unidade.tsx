"use client";

import * as React from "react";
import { ChevronDown, X } from "lucide-react";

import {
  TextoDigitado,
  useProgressoDigitacao,
} from "@/components/dashboard/texto-digitado";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useFormat, useLocale, useT } from "@/lib/i18n";
import {
  SERIES_COLORS,
  corSecretaria,
  getRotulosEstagio,
  nomeUnidade,
} from "@/lib/estagios";
import type { AgregadoUnidade } from "@/data/base-ocad";
import type { Estagio } from "@/lib/types";
import { cn, executarTransicaoVisual } from "@/lib/utils";

const ESTAGIOS_UNIDADE = [
  "ocadInicial",
  "ocadAtualizado",
  "ocadEmpenhado",
  "ocadLiquidado",
  "ocadPago",
  "ocadDisponivel",
] as const satisfies readonly Estagio[];

function nomeTransicaoCard(chave: string): string {
  return `card-unidade-${chave.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
}

function CardUnidadeTopo({
  dados,
  cor,
  nome,
  pctExec,
  aberto,
  onToggle,
}: {
  dados: AgregadoUnidade;
  cor: string;
  nome: string;
  pctExec: number | null;
  aberto: boolean;
  onToggle: () => void;
}) {
  const t = useT();
  const { formatPercent } = useFormat();

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={aberto}
      aria-label={
        aberto
          ? t.painel.mostrarNome(dados.rotulo)
          : t.painel.mostrarValores(dados.rotulo)
      }
      className="flex w-full cursor-pointer flex-col text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
    >
      <div
        className="flex w-full items-baseline justify-between gap-2 border-b border-foreground/10 px-4 py-2.5"
        style={{
          backgroundColor: `color-mix(in oklab, ${cor} 72%, var(--card))`,
        }}
      >
        <CardTitle className="min-w-0 truncate text-[13px] font-semibold tracking-tight text-foreground">
          {dados.rotulo}
        </CardTitle>
        <span
          title={t.painel.executadoAteAgora}
          className="flex shrink-0 items-center gap-1.5 text-xs font-semibold text-foreground tabular-nums"
        >
          {pctExec === null ? "—" : formatPercent(pctExec)}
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
          {nome}
        </p>
      </CardHeader>
    </button>
  );
}

function CardUnidadeCompacto({
  dados,
  onAbrir,
}: {
  dados: AgregadoUnidade;
  onAbrir: (chave: string) => void;
}) {
  const cor = corSecretaria(dados.secretaria);
  const nome = nomeUnidade(dados.unidade, dados.secretaria);
  const pctExec =
    dados.ocadAtualizado > 0
      ? dados.ocadLiquidado / dados.ocadAtualizado
      : null;

  return (
    <Card
      className="gap-0 py-0 ring-1 ring-foreground/10 transition-colors hover:ring-foreground/25"
      style={{
        backgroundColor: `color-mix(in oklab, ${cor} 26%, var(--card))`,
        viewTransitionName: nomeTransicaoCard(dados.chave),
      }}
    >
      <CardUnidadeTopo
        dados={dados}
        cor={cor}
        nome={nome}
        pctExec={pctExec}
        aberto={false}
        onToggle={() => onAbrir(dados.chave)}
      />
    </Card>
  );
}

function CardUnidadeFoco({
  dados,
  onFechar,
}: {
  dados: AgregadoUnidade;
  onFechar: () => void;
}) {
  const t = useT();
  const { locale } = useLocale();
  const { formatMoeda, formatPercent } = useFormat();
  const rotulosEstagio = getRotulosEstagio(locale);
  const tempo = useProgressoDigitacao(dados.chave);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFechar();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onFechar]);

  const cor = corSecretaria(dados.secretaria);
  const nome = nomeUnidade(dados.unidade, dados.secretaria);
  const pctExec =
    dados.ocadAtualizado > 0
      ? dados.ocadLiquidado / dados.ocadAtualizado
      : null;
  const larguraBarra =
    pctExec !== null ? Math.min(Math.max(pctExec * 100, 0), 100) : 0;

  return (
    <Card
      className="w-full gap-0 py-0 ring-1 ring-foreground/15"
      style={{
        backgroundColor: `color-mix(in oklab, ${cor} 26%, var(--card))`,
        viewTransitionName: nomeTransicaoCard(dados.chave),
      }}
    >
      <CardUnidadeTopo
        dados={dados}
        cor={cor}
        nome={nome}
        pctExec={pctExec}
        aberto
        onToggle={onFechar}
      />

      <CardContent className="grid grid-cols-1 gap-5 border-t border-foreground/10 px-4 py-4 text-xs lg:grid-cols-[minmax(260px,0.85fr)_1.4fr]">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            {ESTAGIOS_UNIDADE.map((estagio, idx) => (
              <div
                key={estagio}
                className={cn(
                  "flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5",
                  estagio === "ocadDisponivel" &&
                    "mt-0.5 border-t border-foreground/10 pt-1.5",
                )}
              >
                <TextoDigitado
                  texto={rotulosEstagio[estagio]}
                  tempo={tempo}
                  inicioMs={30 + idx * 40}
                  duracaoMs={170}
                  className="text-muted-foreground"
                />
                <TextoDigitado
                  texto={formatMoeda(dados[estagio])}
                  tempo={tempo}
                  inicioMs={50 + idx * 40}
                  duracaoMs={180}
                  className={cn(
                    "ml-auto shrink-0 whitespace-nowrap text-foreground tabular-nums",
                    estagio === "ocadLiquidado"
                      ? "font-semibold"
                      : "font-medium",
                  )}
                />
              </div>
            ))}
          </div>

          <div
            aria-hidden
            className="h-1.5 w-full overflow-hidden rounded-full bg-foreground/10"
          >
            <div
              className="h-full rounded-full transition-[width] delay-100 duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
              style={{
                width: tempo > 0 ? `${larguraBarra}%` : "0%",
                backgroundColor: SERIES_COLORS.ocadLiquidado,
              }}
            />
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-foreground/10 pt-3 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-[11px] font-medium text-muted-foreground">
            <TextoDigitado
              texto={t.painel.acoesListaTitulo}
              tempo={tempo}
              inicioMs={180}
              duracaoMs={140}
            />
            <TextoDigitado
              texto={t.painel.acoes(dados.acoes)}
              tempo={tempo}
              inicioMs={200}
              duracaoMs={150}
              className="ml-auto shrink-0 whitespace-nowrap tabular-nums"
            />
          </div>

          {dados.listaAcoes.length > 0 && (
            <ul className="flex max-h-72 flex-col divide-y divide-foreground/10 overflow-y-auto pr-2">
              {dados.listaAcoes.map((acao, idx) => {
                const pctAcao =
                  acao.ocadAtualizado > 0
                    ? acao.ocadLiquidado / acao.ocadAtualizado
                    : null;
                const idxEscalonado = Math.min(idx, 5);
                const inicioItem = 240 + idxEscalonado * 50;
                const tituloAcao = `${acao.codigo} ${acao.nome}`;
                const valoresAcao = `${formatMoeda(acao.ocadLiquidado)} / ${formatMoeda(acao.ocadAtualizado)}`;
                const pctTexto =
                  pctAcao === null ? "—" : formatPercent(pctAcao);

                return (
                  <li key={acao.id} className="py-2 first:pt-0 last:pb-0">
                    <p className="text-xs leading-snug text-foreground">
                      <TextoDigitado
                        texto={tituloAcao}
                        tempo={tempo}
                        inicioMs={inicioItem}
                        duracaoMs={240}
                      />
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground tabular-nums">
                      <TextoDigitado
                        texto={valoresAcao}
                        tempo={tempo}
                        inicioMs={inicioItem + 40}
                        duracaoMs={200}
                      />
                      <TextoDigitado
                        texto={pctTexto}
                        tempo={tempo}
                        inicioMs={inicioItem + 70}
                        duracaoMs={140}
                        className="ml-auto shrink-0 whitespace-nowrap font-medium text-foreground/80"
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </CardContent>

      <div className="flex items-center justify-end border-t border-foreground/10 px-4 py-2.5">
        <button
          type="button"
          onClick={onFechar}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-foreground/15 bg-background/70 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <X className="size-3.5" />
          <span>{t.painel.fecharUnidade}</span>
        </button>
      </div>
    </Card>
  );
}

/**
 * Um card por unidade orçamentária, no mesmo recorte que o BI usa nos filtros —
 * um órgão aparece em mais de um card quando executa por fundos distintos.
 * Exibe apenas unidade, percentual e nome completo na grade, e ao clicar abre
 * o card selecionado em foco (largura total) com todos os estágios e ações.
 */
export function CardsUnidade({ data }: { data: AgregadoUnidade[] }) {
  const t = useT();
  const [unidadeAbertaChave, setUnidadeAbertaChave] = React.useState<
    string | null
  >(null);

  const unidadeAberta = React.useMemo(
    () =>
      unidadeAbertaChave
        ? (data.find((d) => d.chave === unidadeAbertaChave) ?? null)
        : null,
    [data, unidadeAbertaChave],
  );

  const abrirUnidade = React.useCallback((chave: string) => {
    executarTransicaoVisual(() => setUnidadeAbertaChave(chave));
  }, []);

  const fecharUnidade = React.useCallback(() => {
    executarTransicaoVisual(() => setUnidadeAbertaChave(null));
  }, []);

  if (data.length === 0) {
    return (
      <p className="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
        {t.painel.nenhumaUnidade}
      </p>
    );
  }

  if (unidadeAberta) {
    return (
      <CardUnidadeFoco
        key={unidadeAberta.chave}
        dados={unidadeAberta}
        onFechar={fecharUnidade}
      />
    );
  }

  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] items-start gap-3.5">
      {data.map((d) => (
        <CardUnidadeCompacto key={d.chave} dados={d} onAbrir={abrirUnidade} />
      ))}
    </div>
  );
}
