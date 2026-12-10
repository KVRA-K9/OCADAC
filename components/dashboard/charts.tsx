"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";


import type {
  AgregadoFuncao,
  AgregadoOrgao,
  ContagemAcoesSecretaria,
  PontoComparacao,
  PontoSerie,
} from "@/data/base-ocad";
import type {
  CategoriaEconomica,
  OrcamentoItem,
  ValoresOrcamentarios,
} from "@/lib/types";
import { CADEIA_EXECUCAO } from "@/lib/types";
import { useFormat, useLocale, useT } from "@/lib/i18n";
import {
  CORES_EIXO,
  SERIES_COLORS,
  getRotulosEstagio,
  siglaOrgao,
} from "@/lib/estagios";

interface TooltipPayload {
  name?: string;
  value?: number;
  color?: string;
  dataKey?: string | number;
  payload?: Record<string, unknown>;
}

function ChartTooltip({
  active,
  payload,
  label,
  format,
}: {
  active?: boolean;
  payload?: TooltipPayload[];
  label?: string | number;
  format?: (value: number) => string;
}) {
  const { formatMoeda } = useFormat();
  const formatador = format ?? formatMoeda;

  if (!active || !payload || payload.length === 0) return null;

  const nomeCompleto =
    payload[0]?.payload?.orgao ? String(payload[0].payload.orgao) : undefined;

  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md ring-1 ring-foreground/10">
      {nomeCompleto ? (
        <p className="mb-1 max-w-[280px] font-medium text-foreground">{nomeCompleto}</p>
      ) : label !== undefined ? (
        <p className="mb-1 font-medium text-foreground">{String(label)}</p>
      ) : null}
      <div className="flex flex-col gap-0.5">
        {payload.map((entry, i) => (
          <div key={i} className="flex items-center gap-2">
            <span
              className="size-2.5 rounded-sm"
              style={{ background: entry.color }}
            />
            <span className="text-muted-foreground">{entry.name}:</span>
            <span className="font-medium text-foreground tabular-nums">
              {formatador(Number(entry.value ?? 0))}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}


/* ------------------------- Cadeia de execução ----------------------------- */

/**
 * Do orçamento inicial ao pago. Os percentuais são sempre sobre o orçamento
 * atualizado — que é a dotação vigente contra a qual a execução se mede — e o
 * rótulo diz isso, para não repetir o erro de comparar estágios com bases
 * diferentes sem avisar.
 */
export function CadeiaExecucaoChart({ totais }: { totais: ValoresOrcamentarios }) {
  const t = useT();
  const { locale } = useLocale();
  const { formatMoedaCompacta } = useFormat();
  const rotulosEstagio = getRotulosEstagio(locale);
  const base = totais.ocadAtualizado;
  const dados = CADEIA_EXECUCAO.map((key) => ({
    estagio: rotulosEstagio[key],
    valor: totais[key],
    rotulo:
      base > 0 && key === "ocadAtualizado"
        ? t.painel.cadeiaExecucaoReferencia
        : base > 0 ? `${((totais[key] / base) * 100).toFixed(1)}%` : "—",
    cor: SERIES_COLORS[key],
  }));

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart
        data={dados}
        layout="vertical"
        margin={{ top: 8, right: 108, left: 8, bottom: 0 }}
        barCategoryGap="24%"
      >
        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--border)" />
        <XAxis
          type="number"
          tickFormatter={formatMoedaCompacta}
          tickLine={false}
          axisLine={false}
          fontSize={12}
          stroke="var(--muted-foreground)"
        />
        <YAxis
          type="category"
          dataKey="estagio"
          tickLine={false}
          axisLine={false}
          fontSize={12}
          stroke="var(--muted-foreground)"
          width={140}
        />
        <Tooltip
          content={<ChartTooltip />}
          cursor={{ fill: "var(--muted)", opacity: 0.4 }}
        />
        <Bar
          dataKey="valor"
          name={t.evolucao.valor}
          radius={[0, 4, 4, 0]}
          maxBarSize={38}
          isAnimationActive
          animationDuration={900}
        >
          <LabelList
            dataKey="rotulo"
            position="right"
            fontSize={11}
            fill="var(--muted-foreground)"
          />
          {dados.map((d, i) => (
            <Cell key={i} fill={d.cor} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/* ------------------------------ Donut por função --------------------------- */

interface FatiaFuncao {
  funcao: string;
  cor: string;
  ocadInicial: number;
}

export function BudgetPieChart({ data }: { data: AgregadoFuncao[] }) {
  const t = useT();
  const ordenado = [...data].sort((a, b) => b.ocadInicial - a.ocadInicial);
  const topo = ordenado.slice(0, 5);
  const outras = ordenado.slice(5);
  const fatias: FatiaFuncao[] = topo.map((d) => ({
    funcao: t.common.eixoRotulo(d.funcao),
    cor: CORES_EIXO[d.funcao] ?? "var(--muted-foreground)",
    ocadInicial: d.ocadInicial,
  }));
  if (outras.length > 0) {
    fatias.push({
      funcao: t.evolucao.outras,
      cor: CORES_EIXO["Outras"] ?? "var(--muted-foreground)",
      ocadInicial: outras.reduce((acc, d) => acc + d.ocadInicial, 0),
    });
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Tooltip content={<ChartTooltip />} />
        <Pie
          data={fatias}
          dataKey="ocadInicial"
          nameKey="funcao"
          innerRadius="55%"
          outerRadius="80%"
          paddingAngle={2}
          stroke="var(--background)"
          strokeWidth={2}
          isAnimationActive
          animationDuration={900}
          animationEasing="ease-out"
        >
          {fatias.map((d, i) => (
            <Cell key={i} fill={d.cor} />
          ))}
        </Pie>
        <Legend
          iconType="circle"
          formatter={(value) => (
            <span className="text-xs text-muted-foreground">{value}</span>
          )}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

/* --------------------------- Linha - série histórica ----------------------- */

export function BudgetLineChart({ data }: { data: PontoSerie[] }) {
  const { locale } = useLocale();
  const { formatMoedaCompacta } = useFormat();
  const rotulosEstagio = getRotulosEstagio(locale);
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
        <XAxis
          dataKey="ano"
          tickLine={false}
          axisLine={false}
          fontSize={12}
          stroke="var(--muted-foreground)"
        />
        <YAxis
          tickFormatter={formatMoedaCompacta}
          tickLine={false}
          axisLine={false}
          fontSize={12}
          stroke="var(--muted-foreground)"
          width={72}
        />
        <Tooltip content={<ChartTooltip />} />
        <Legend
          formatter={(value) => <span className="text-xs text-muted-foreground">{value}</span>}
        />
        {CADEIA_EXECUCAO.map((key) => (
          <Line
            key={key}
            type="monotone"
            dataKey={key}
            name={rotulosEstagio[key]}
            stroke={SERIES_COLORS[key]}
            strokeWidth={2}
            dot={{ r: 3, fill: SERIES_COLORS[key] }}
            activeDot={{ r: 5 }}
            isAnimationActive
            animationDuration={900}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

/* --------------------- Barras empilhadas - comparação ---------------------- */

export function BudgetStackedBar({ data }: { data: PontoComparacao[] }) {
  const t = useT();
  const { formatMoedaCompacta } = useFormat();
  const dados = data.map((d) => {
    const funcao = t.common.eixoRotulo(d.funcao);
    return {
      ...d,
      funcaoCurta: funcao.length > 22 ? funcao.slice(0, 20) + "…" : funcao,
    };
  });
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart
        data={dados}
        layout="vertical"
        margin={{ top: 8, right: 16, left: 8, bottom: 0 }}
      >
        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--border)" />
        <XAxis
          type="number"
          tickFormatter={formatMoedaCompacta}
          tickLine={false}
          axisLine={false}
          fontSize={12}
          stroke="var(--muted-foreground)"
        />
        <YAxis
          type="category"
          dataKey="funcaoCurta"
          tickLine={false}
          axisLine={false}
          fontSize={11}
          stroke="var(--muted-foreground)"
          width={140}
        />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--muted)", opacity: 0.4 }} />
        <Legend
          formatter={(value) => <span className="text-xs text-muted-foreground">{value}</span>}
        />
        <Bar dataKey="Exclusivo" name={t.common.categoriaRotulo("Exclusivo")} stackId="a" fill="#e3d49c" maxBarSize={28} isAnimationActive animationDuration={900} />
        <Bar dataKey="Não Exclusivo" name={t.common.categoriaRotulo("Não Exclusivo")} stackId="a" fill="#766862" radius={[0, 4, 4, 0]} maxBarSize={28} isAnimationActive animationDuration={900} animationBegin={150} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/* --------- Histogramas — execução por eixo x classificação (faixas de valor liquidado) -------- */

const EIXO_ORDEM = ["Educação", "Saúde", "Assistência Social"];

const HIST_BINS = [
  { max: 10_000 },
  { max: 100_000 },
  { max: 1_000_000 },
  { max: 10_000_000 },
  { max: 100_000_000 },
  { max: Infinity },
] as const;

function binIndex(valor: number): number {
  for (let i = 0; i < HIST_BINS.length; i++) {
    if (valor < HIST_BINS[i].max) return i;
  }
  return HIST_BINS.length - 1;
}

interface BinDado {
  bin: string;
  intervalo: string;
  Exclusivo: number;
  "Não Exclusivo": number;
  ExclusivoValor: number;
  "Não Exclusivo Valor": number;
}

function histogramaEixo(itens: OrcamentoItem[], faixas: string[]): BinDado[] {
  const bins: BinDado[] = HIST_BINS.map((_b, i) => ({
    bin: faixas[i],
    intervalo: faixas[i],
    Exclusivo: 0,
    "Não Exclusivo": 0,
    ExclusivoValor: 0,
    "Não Exclusivo Valor": 0,
  }));
  itens.forEach((i) => {
    const idx = binIndex(i.valores.ocadLiquidado);
    if (i.categoriaEconomica === "Exclusivo") {
      bins[idx].Exclusivo++;
      bins[idx].ExclusivoValor += i.valores.ocadLiquidado;
    } else {
      bins[idx]["Não Exclusivo"]++;
      bins[idx]["Não Exclusivo Valor"] += i.valores.ocadLiquidado;
    }
  });
  return bins;
}

function HistogramaTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayload[];
  label?: string | number;
}) {
  const t = useT();
  const { formatMoeda } = useFormat();
  if (!active || !payload || payload.length === 0) return null;
  const p = (payload[0]?.payload ?? {}) as Record<string, number>;
  const total = p.Exclusivo + p["Não Exclusivo"];
  const totalExec =
    p.ExclusivoValor + p["Não Exclusivo Valor"];
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md ring-1 ring-foreground/10">
      {label !== undefined && (
        <p className="mb-1 font-medium text-foreground">
          {t.evolucao.faixa(String(label))}
        </p>
      )}
      <div className="flex flex-col gap-0.5">
        <div className="flex items-center gap-2">
          <span
            className="size-2.5 rounded-sm"
            style={{ background: "var(--chart-1)" }}
          />
          <span className="text-muted-foreground">
            {t.common.categoriaRotulo("Exclusivo")}:
          </span>
          <span className="font-medium text-foreground tabular-nums">
            {t.evolucao.acoes(p.Exclusivo)}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span
            className="size-2.5 rounded-sm"
            style={{ background: "var(--chart-3)" }}
          />
          <span className="text-muted-foreground">
            {t.common.categoriaRotulo("Não Exclusivo")}:
          </span>
          <span className="font-medium text-foreground tabular-nums">
            {t.evolucao.acoes(p["Não Exclusivo"])}
          </span>
        </div>
        <div className="mt-1 border-t pt-1 text-muted-foreground">
          {t.evolucao.totalNaFaixa}{" "}
          <span className="font-medium text-foreground tabular-nums">
            {total}
          </span>{" "}
          {t.evolucao.acoesLabel}
          {totalExec > 0 && (
            <>
              {" · "}
              {t.evolucao.liquidadoRotulo}{" "}
              <span className="font-medium text-foreground tabular-nums">
                {formatMoeda(totalExec)}
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

type SelecionadoHistograma = {
  binIndex: number;
  x: number;
  y: number;
} | null;

const CLASSIFICACAO_HIST_COLORS: Record<CategoriaEconomica, string> = {
  Exclusivo: "#e3d49c",
  "Não Exclusivo": "#766862",
};

function HistogramaEixo({
  itens,
  eixo,
}: {
  itens: OrcamentoItem[];
  eixo: string;
}) {
  const t = useT();
  const { formatMoeda, formatPercent } = useFormat();
  const containerRef = React.useRef<HTMLDivElement>(null);
  const balloonRef = React.useRef<HTMLDivElement>(null);
  const [selecionado, setSelecionado] = React.useState<SelecionadoHistograma>(null);
  const corEixo = CORES_EIXO[eixo] ?? "var(--primary)";

  const faixas = t.evolucao.faixas;
  const dados = React.useMemo(
    () => histogramaEixo(itens, faixas),
    [itens, faixas],
  );

  React.useEffect(() => {
    if (!selecionado) return;
    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current?.contains(target) ||
        balloonRef.current?.contains(target)
      ) {
        return;
      }
      setSelecionado(null);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelecionado(null);
    };
    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [selecionado]);

  const handleClick = (
    binIdx: number,
    e: React.MouseEvent<SVGGraphicsElement>,
  ) => {
    e.stopPropagation();
    setSelecionado({ binIndex: binIdx, x: e.clientX, y: e.clientY });
  };

  const detalhe = selecionado
    ? itens
        .filter(
          (i) => binIndex(i.valores.ocadLiquidado) === selecionado.binIndex,
        )
        .map((i) => ({
          id: i.id,
          acao: i.acao,
          liquidado: i.valores.ocadLiquidado,
          categoriaEconomica: i.categoriaEconomica,
          orgao: i.orgao,
          orgaoCurto: siglaOrgao(i.orgao),
        }))
        .sort((a, b) => b.liquidado - a.liquidado)
    : [];
  const totalLiquidadoFaixa = detalhe.reduce((acc, d) => acc + d.liquidado, 0);
  const exclusivosCount = detalhe.filter(
    (d) => d.categoriaEconomica === "Exclusivo",
  ).length;
  const naoExclusivosCount = detalhe.length - exclusivosCount;

  const BALLOON_W = 440;
  const BALLOON_H = 480;
  const MARGIN = 12;

  const pos = selecionado
    ? (() => {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const largura = Math.min(BALLOON_W, vw - MARGIN * 2);
        let left = selecionado.x - largura / 2;
        const placeBelow = selecionado.y - BALLOON_H - MARGIN < 0;
        let top = placeBelow
          ? selecionado.y + MARGIN
          : selecionado.y - BALLOON_H - MARGIN;
        if (left < MARGIN) left = MARGIN;
        if (left + largura > vw - MARGIN) left = vw - largura - MARGIN;
        if (top + BALLOON_H > vh - MARGIN) top = vh - BALLOON_H - MARGIN;
        if (top < MARGIN) top = MARGIN;
        return { left, top, largura };
      })()
    : null;

  const faixaLabel = selecionado ? faixas[selecionado.binIndex] : "";

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full"
      onClick={() => setSelecionado(null)}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={dados}
          margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
          barCategoryGap="16%"
          className="cursor-pointer"
          onClick={(state, e) => {
            if (!state || state.activeTooltipIndex == null) return;
            handleClick(
              Number(state.activeTooltipIndex),
              e as unknown as React.MouseEvent<SVGGraphicsElement>,
            );
          }}
        >
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey="bin"
            tickLine={false}
            axisLine={false}
            fontSize={10}
            stroke="var(--muted-foreground)"
            interval={0}
            angle={-25}
            textAnchor="end"
            height={48}
          />
          <YAxis
            type="number"
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            fontSize={11}
            stroke="var(--muted-foreground)"
            width={36}
          />
          <Tooltip
            content={<HistogramaTooltip />}
            cursor={{ fill: "var(--muted)", opacity: 0.4 }}
          />
          <Bar
            dataKey="Exclusivo"
            name={t.common.categoriaRotulo("Exclusivo")}
            stackId="a"
            maxBarSize={24}
            background={{ fill: "transparent" }}
            isAnimationActive
            animationDuration={700}
          >
            {dados.map((d, i) => (
              <Cell
                key={`exc-${d.bin}`}
                fill={CLASSIFICACAO_HIST_COLORS.Exclusivo}
                opacity={selecionado && selecionado.binIndex !== i ? 0.35 : 1}
              />
            ))}
          </Bar>
          <Bar
            dataKey="Não Exclusivo"
            name={t.common.categoriaRotulo("Não Exclusivo")}
            stackId="a"
            radius={[4, 4, 0, 0]}
            maxBarSize={24}
            background={{ fill: "transparent" }}
            isAnimationActive
            animationDuration={700}
            animationBegin={100}
          >
            {dados.map((d, i) => (
              <Cell
                key={`nao-${d.bin}`}
                fill={CLASSIFICACAO_HIST_COLORS["Não Exclusivo"]}
                opacity={selecionado && selecionado.binIndex !== i ? 0.35 : 1}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      {selecionado &&
        pos &&
        createPortal(
          <div
            ref={balloonRef}
            role="dialog"
            aria-label={t.evolucao.acoesFaixaAria(
              faixaLabel,
              t.common.eixoRotulo(eixo),
            )}
            className="animate-in fade-in-0 zoom-in-95 fixed z-50 flex max-h-[min(480px,calc(100vh-1.5rem))] flex-col overflow-hidden rounded-xl border bg-popover/95 text-xs shadow-xl ring-1 ring-foreground/10 backdrop-blur-sm duration-150"
            style={{
              left: pos.left,
              top: pos.top,
              width: pos.largura,
              borderTop: `3px solid ${corEixo}`,
            }}
          >
            <div
              className="flex items-center justify-between gap-2 border-b border-foreground/10 px-3.5 py-2.5"
              style={{
                backgroundColor: `color-mix(in oklab, ${corEixo} 22%, var(--popover))`,
              }}
            >
              <div className="flex min-w-0 items-center gap-2">
                <span className="truncate text-sm font-semibold text-foreground">
                  {t.common.eixoRotulo(eixo)}
                </span>
                <span className="shrink-0 rounded-full bg-background/80 px-2 py-0.5 text-[11px] font-medium text-foreground ring-1 ring-foreground/10 tabular-nums">
                  {faixaLabel}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelecionado(null)}
                className="shrink-0 cursor-pointer rounded-md p-1 text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground"
                aria-label={t.evolucao.fechar}
              >
                <X className="size-3.5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/35 px-3.5 py-2 text-[11px]">
              <div className="flex items-center gap-3 text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="size-2.5 rounded-sm"
                    style={{ background: CLASSIFICACAO_HIST_COLORS.Exclusivo }}
                  />
                  <span>{t.common.categoriaRotulo("Exclusivo")}</span>
                  <span className="font-semibold text-foreground tabular-nums">
                    ({exclusivosCount})
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="size-2.5 rounded-sm"
                    style={{
                      background: CLASSIFICACAO_HIST_COLORS["Não Exclusivo"],
                    }}
                  />
                  <span>{t.common.categoriaRotulo("Não Exclusivo")}</span>
                  <span className="font-semibold text-foreground tabular-nums">
                    ({naoExclusivosCount})
                  </span>
                </span>
              </div>
              <span className="font-semibold text-foreground tabular-nums">
                {formatMoeda(totalLiquidadoFaixa)}
              </span>
            </div>

            <div className="flex flex-col divide-y divide-border/50 overflow-y-auto">
              {detalhe.length === 0 ? (
                <p className="px-3.5 py-6 text-center text-muted-foreground">
                  {t.evolucao.semAcoesFaixa}
                </p>
              ) : (
                detalhe.map((d) => {
                  const pctFaixa =
                    totalLiquidadoFaixa > 0
                      ? d.liquidado / totalLiquidadoFaixa
                      : null;
                  return (
                    <div
                      key={d.id}
                      className="flex items-start justify-between gap-3 px-3.5 py-2.5 transition-colors hover:bg-muted/40"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-xs font-medium leading-snug text-foreground break-words">
                          {d.acao}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                          <span className="rounded bg-muted px-1.5 py-0.5 font-medium text-foreground/80">
                            {d.orgaoCurto}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded bg-muted/60 px-1.5 py-0.5 text-muted-foreground">
                            <span
                              className="size-1.5 rounded-full"
                              style={{
                                background:
                                  CLASSIFICACAO_HIST_COLORS[
                                    d.categoriaEconomica
                                  ],
                              }}
                            />
                            {t.common.categoriaRotulo(d.categoriaEconomica)}
                          </span>
                        </div>
                      </div>
                      <div className="shrink-0 text-right tabular-nums">
                        <p className="text-xs font-semibold text-foreground">
                          {formatMoeda(d.liquidado)}
                        </p>
                        {pctFaixa !== null && (
                          <p className="text-[10px] text-muted-foreground">
                            {formatPercent(pctFaixa)}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-between border-t bg-muted/30 px-3.5 py-2 text-[11px] text-muted-foreground">
              <span>
                <span className="font-semibold text-foreground tabular-nums">
                  {detalhe.length}
                </span>{" "}
                {t.evolucao.acoesLabel}
              </span>
              <span>
                {t.evolucao.totalLiquidado}{" "}
                <span className="font-semibold text-foreground tabular-nums">
                  {formatMoeda(totalLiquidadoFaixa)}
                </span>
              </span>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

export function ExecucaoClassificacaoBar({
  data,
}: {
  data: OrcamentoItem[];
}) {
  const t = useT();
  const porEixo = React.useMemo(() => {
    const grupos: Record<string, OrcamentoItem[]> = {};
    EIXO_ORDEM.forEach((eixo) => {
      grupos[eixo] = data.filter((i) => i.funcao === eixo);
    });
    return EIXO_ORDEM.filter((eixo) => grupos[eixo].length > 0).map(
      (eixo) => ({ eixo, itens: grupos[eixo] }),
    );
  }, [data]);

  return (
    <div className="grid gap-4 sm:grid-cols-1 lg:grid-cols-3">
      {porEixo.map(({ eixo, itens }) => (
        <div key={eixo} className="flex flex-col gap-2">
          <p className="text-center text-sm font-medium text-foreground">
            {t.common.eixoRotulo(eixo)}
          </p>
          <div className="h-[260px] w-full">
            <HistogramaEixo itens={itens} eixo={eixo} />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ----------- Barras agrupadas - ações por secretaria/classificação --------- */

export function AcoesClassificacaoBar({
  data,
}: {
  data: ContagemAcoesSecretaria[];
}) {
  const t = useT();
  const dados = data.map((d) => ({
    ...d,
    orgaoCurto: siglaOrgao(d.orgao),
  }));
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart
        data={dados}
        margin={{ top: 8, right: 16, left: 8, bottom: 0 }}
      >
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
        <XAxis
          dataKey="orgaoCurto"
          tickLine={false}
          axisLine={false}
          angle={-35}
          textAnchor="end"
          interval={0}
          height={56}
          fontSize={10}
          stroke="var(--muted-foreground)"
        />
        <YAxis
          type="number"
          allowDecimals={false}
          tickLine={false}
          axisLine={false}
          width={32}
          fontSize={12}
          stroke="var(--muted-foreground)"
        />
        <Tooltip
          content={<ChartTooltip format={(v) => t.evolucao.acoes(v)} />}
          cursor={{ fill: "var(--muted)", opacity: 0.4 }}
        />
        <Legend
          formatter={(value) => <span className="text-xs text-muted-foreground">{value}</span>}
        />
        <Bar dataKey="Exclusivo" name={t.common.categoriaRotulo("Exclusivo")} fill="#e3d49c" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive animationDuration={900} />
        <Bar dataKey="Não Exclusivo" name={t.common.categoriaRotulo("Não Exclusivo")} fill="#766862" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive animationDuration={900} animationBegin={150} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/* ----------- Rosca - ações por classificação (Exclusivo vs Não Exclusivo) ----- */

const CLASSIFICACAO_DONUT_COLORS: Record<string, string> = {
  Exclusivo: "#e3d49c",
  "Não Exclusivo": "#766862",
};

export function AcoesClassificacaoDonut({
  data,
}: {
  data: ContagemAcoesSecretaria[];
}) {
  const t = useT();
  const containerRef = React.useRef<HTMLDivElement>(null);
  const balloonRef = React.useRef<HTMLDivElement>(null);
  const [selecionada, setSelecionada] = React.useState<{
    classificacao: string;
    x: number;
    y: number;
  } | null>(null);

  React.useEffect(() => {
    if (!selecionada) return;
    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current?.contains(target) ||
        balloonRef.current?.contains(target)
      ) {
        return;
      }
      setSelecionada(null);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelecionada(null);
    };
    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [selecionada]);

  const totalExclusivo = data.reduce((acc, d) => acc + d.Exclusivo, 0);
  const totalNaoExclusivo = data.reduce((acc, d) => acc + d["Não Exclusivo"], 0);
  const fatias = [
    {
      classificacao: "Exclusivo",
      rotulo: t.common.categoriaRotulo("Exclusivo"),
      count: totalExclusivo,
    },
    {
      classificacao: "Não Exclusivo",
      rotulo: t.common.categoriaRotulo("Não Exclusivo"),
      count: totalNaoExclusivo,
    },
  ].filter((d) => d.count > 0);

  const handleClick = (
    payload: { classificacao?: string; name?: string },
    _index: number,
    e: React.MouseEvent<SVGGraphicsElement>,
  ) => {
    e.stopPropagation();
    const classificacao =
      payload?.classificacao ??
      fatias.find((f) => f.rotulo === payload?.name)?.classificacao ??
      "";
    setSelecionada({
      classificacao,
      x: e.clientX,
      y: e.clientY,
    });
  };

  const detalhe = selecionada
    ? data
        .map((d) => ({
          sigla: siglaOrgao(d.orgao),
          orgao: d.orgao,
          count:
            selecionada.classificacao === "Exclusivo"
              ? d.Exclusivo
              : d["Não Exclusivo"],
        }))
        .filter((d) => d.count > 0)
        .sort((a, b) => b.count - a.count)
    : [];
  const totalDetalhe = detalhe.reduce((acc, d) => acc + d.count, 0);

  const BALLOON_W = 256;
  const BALLOON_H = 260;
  const MARGIN = 8;

  const pos = selecionada
    ? (() => {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        let left = selecionada.x - BALLOON_W / 2;
        const placeBelow = selecionada.y - BALLOON_H - MARGIN < 0;
        let top = placeBelow
          ? selecionada.y + MARGIN
          : selecionada.y - BALLOON_H - MARGIN;
        if (left < MARGIN) left = MARGIN;
        if (left + BALLOON_W > vw - MARGIN) left = vw - BALLOON_W - MARGIN;
        if (top + BALLOON_H > vh - MARGIN) top = vh - BALLOON_H - MARGIN;
        if (top < MARGIN) top = MARGIN;
        return { left, top };
      })()
    : null;

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full"
      onClick={() => setSelecionada(null)}
    >
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Tooltip
            content={<ChartTooltip format={(v) => t.evolucao.acoes(v)} />}
          />
          <Pie
            data={fatias}
            dataKey="count"
            nameKey="rotulo"
            innerRadius="55%"
            outerRadius="80%"
            paddingAngle={2}
            stroke="var(--background)"
            strokeWidth={2}
            isAnimationActive
            animationDuration={900}
            onClick={handleClick}
          >
            {fatias.map((d, i) => (
              <Cell
                key={i}
                fill={CLASSIFICACAO_DONUT_COLORS[d.classificacao] ?? "var(--muted-foreground)"}
                style={{ cursor: "pointer" }}
              />
            ))}
          </Pie>
          <Legend
            iconType="circle"
            formatter={(value) => (
              <span className="text-xs text-muted-foreground">{value}</span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>

      {selecionada &&
        pos &&
        createPortal(
          <div
            ref={balloonRef}
            role="dialog"
            aria-label={t.evolucao.acoesSecretariaAria(
              t.common.categoriaRotulo(selecionada.classificacao),
            )}
            className="fixed z-50 flex w-64 max-h-[260px] flex-col rounded-lg border bg-popover p-3 text-xs shadow-md ring-1 ring-foreground/10"
            style={{ left: pos.left, top: pos.top }}
          >
            <div className="flex items-center gap-2 mb-2">
              <span
                className="size-2.5 rounded-sm"
                style={{
                  background:
                    CLASSIFICACAO_DONUT_COLORS[selecionada.classificacao] ??
                    "var(--muted-foreground)",
                }}
              />
              <span className="font-medium text-foreground">
                {t.common.categoriaRotulo(selecionada.classificacao)}
              </span>
              <span className="text-muted-foreground">
                · {t.evolucao.acoes(totalDetalhe)}
              </span>
              <button
                type="button"
                onClick={() => setSelecionada(null)}
                className="ml-auto rounded-sm p-0.5 text-muted-foreground hover:text-foreground"
                aria-label={t.evolucao.fechar}
              >
                <X className="size-3.5" />
              </button>
            </div>
            <div className="flex flex-col gap-1 overflow-y-auto pr-1">
              {detalhe.length === 0 ? (
                <p className="text-muted-foreground">
                  {t.evolucao.semAcoesCategoria}
                </p>
              ) : (
                detalhe.map((d) => (
                  <div
                    key={d.orgao}
                    className="flex items-baseline justify-between gap-2"
                  >
                    <div className="min-w-0 flex flex-col">
                      <span className="font-medium text-foreground truncate">
                        {d.sigla}
                      </span>
                      <span className="text-[10px] text-muted-foreground truncate">
                        {d.orgao}
                      </span>
                    </div>
                    <span className="font-medium text-foreground tabular-nums">
                      {d.count}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

/* --------- Top secretarias por valor liquidado (barras horizontais) ------- */

export function BudgetTopLiquidado({ data }: { data: AgregadoOrgao[] }) {
  const t = useT();
  const { formatMoedaCompacta } = useFormat();
  const dados = data.map((d) => ({
    ...d,
    orgaoCurto: siglaOrgao(d.orgao),
  }));
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart
        data={dados}
        layout="vertical"
        margin={{ top: 8, right: 16, left: 8, bottom: 0 }}
        barCategoryGap="22%"
      >
        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--border)" />
        <XAxis
          type="number"
          tickFormatter={formatMoedaCompacta}
          tickLine={false}
          axisLine={false}
          fontSize={12}
          stroke="var(--muted-foreground)"
        />
        <YAxis
          type="category"
          dataKey="orgaoCurto"
          tickLine={false}
          axisLine={false}
          fontSize={11}
          stroke="var(--muted-foreground)"
          width={120}
        />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--muted)", opacity: 0.4 }} />
        <Legend
          formatter={(value) => <span className="text-xs text-muted-foreground">{value}</span>}
        />
        <Bar
          dataKey="ocadLiquidado"
          name={t.evolucao.ocadLiquidado}
          fill={SERIES_COLORS.ocadLiquidado}
          radius={[0, 4, 4, 0]}
          maxBarSize={34}
          isAnimationActive
          animationDuration={900}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
