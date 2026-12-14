"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ESTAGIOS_EVOLUCAO,
  SeletorEstagios,
} from "@/components/dashboard/seletor-estagio";
import {
  anosMensais,
  serieExecucaoPorOrgao,
  serieMensalComparativa,
  serieMensalPorOrgao,
  type EstagioEvolucao,
} from "@/data/historico";
import { corSecretaria, getRotulosEstagio } from "@/lib/estagios";
import { useFormat, useLocale, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type VisaoMensal = "comparativo" | number;

function formatarMes(mes: number, locale: string, estilo: "short" | "long"): string {
  const fmt = new Intl.DateTimeFormat(locale === "en" ? "en-US" : "pt-BR", {
    month: estilo,
    timeZone: "UTC",
  });
  const texto = fmt.format(new Date(Date.UTC(2026, mes - 1, 1))).replace(/\.$/, "");
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function rotuloOrgaoCurto(sigla: string, nome: string): string {
  const semSigla = nome.replace(/\s*-\s*[A-Z0-9]+$/i, "").trim();
  return semSigla && semSigla !== sigla ? `${sigla} · ${semSigla}` : sigla;
}

function TooltipMensal({
  active,
  payload,
  label,
  comparativo,
  anoAnterior,
  anoAtual,
}: {
  active?: boolean;
  payload?: {
    name?: string;
    value?: number;
    color?: string;
    dataKey?: string;
    payload?: { mesLongo?: string };
  }[];
  label?: string;
  comparativo: boolean;
  anoAnterior: number;
  anoAtual: number;
}) {
  const t = useT();
  const { formatMoeda, formatVariacao } = useFormat();

  if (!active || !payload || payload.length === 0) return null;

  const titulo = payload[0]?.payload?.mesLongo ?? label;
  const valAnt = payload.find((p) => p.dataKey === `y${anoAnterior}`)?.value;
  const valAtu = payload.find((p) => p.dataKey === `y${anoAtual}`)?.value;
  const mostrarVar =
    comparativo &&
    typeof valAnt === "number" &&
    typeof valAtu === "number" &&
    valAnt > 0;

  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md ring-1 ring-foreground/10">
      {titulo && <p className="mb-1.5 font-medium text-foreground">{titulo}</p>}
      <div className="flex flex-col gap-1">
        {payload.map((entry, i) => (
          <div key={i} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <span
                className="size-2.5 rounded-sm"
                style={{ background: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-medium text-foreground tabular-nums">
              {formatMoeda(Number(entry.value ?? 0))}
            </span>
          </div>
        ))}
        {mostrarVar && (
          <div className="mt-1 flex items-center justify-between gap-4 border-t border-border/60 pt-1">
            <span className="text-muted-foreground">
              {t.evolucao.variacaoColuna}
            </span>
            <span
              className={cn(
                "font-semibold tabular-nums",
                valAtu - valAnt >= 0 ? "text-[#2f9e44]" : "text-[#e9776f]",
              )}
            >
              {formatVariacao((valAtu - valAnt) / valAnt)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Seção enxuta de evolução mensal (2025 × 2026) com seletor de órgão,
 * alternância entre comparativo ou exercício individual, estágios e tabela
 * detalhada recolhível.
 */
export function EvolucaoMensal({
  orgaoSelecionado = "todos",
  onOrgaoChange,
}: {
  orgaoSelecionado?: string;
  onOrgaoChange?: (codigo: string) => void;
}) {
  const t = useT();
  const { locale } = useLocale();
  const { formatMoeda, formatMoedaCompacta, formatVariacao } = useFormat();
  const rotulosEstagio = getRotulosEstagio(locale);

  const anoAnterior = anosMensais[0] ?? 2025;
  const anoAtual = anosMensais[anosMensais.length - 1] ?? 2026;

  const [visao, setVisao] = React.useState<VisaoMensal>("comparativo");
  const [estagio, setEstagio] = React.useState<EstagioEvolucao>("ocadLiquidado");
  const [tabelaAberta, setTabelaAberta] = React.useState(false);

  const orgaoInfo = React.useMemo(
    () =>
      orgaoSelecionado !== "todos"
        ? (serieExecucaoPorOrgao.find((o) => o.codigo === orgaoSelecionado) ??
          null)
        : null,
    [orgaoSelecionado],
  );

  const serieBase = React.useMemo(
    () =>
      orgaoInfo
        ? (serieMensalPorOrgao[orgaoInfo.codigo] ?? serieMensalComparativa)
        : serieMensalComparativa,
    [orgaoInfo],
  );

  const dadosGrafico = React.useMemo(() => {
    return serieBase.map((ponto) => {
      const vAnt = ponto.acumulado[anoAnterior];
      const vAtu = ponto.acumulado[anoAtual];
      const selecionado = visao === "comparativo" ? null : ponto.acumulado[visao];

      const valAnt = vAnt ? vAnt[estagio] : null;
      const valAtu = vAtu ? vAtu[estagio] : null;
      const varPct =
        valAnt !== null && valAtu !== null && valAnt !== 0
          ? (valAtu - valAnt) / valAnt
          : null;

      return {
        mes: ponto.mes,
        mesCurto: formatarMes(ponto.mes, locale, "short"),
        mesLongo: formatarMes(ponto.mes, locale, "long"),
        [`y${anoAnterior}`]: valAnt,
        [`y${anoAtual}`]: valAtu,
        ocadInicial: selecionado?.ocadInicial ?? null,
        ocadAtualizado: selecionado?.ocadAtualizado ?? null,
        ocadEmpenhado: selecionado?.ocadEmpenhado ?? null,
        ocadLiquidado: selecionado?.ocadLiquidado ?? null,
        ocadPago: selecionado?.ocadPago ?? null,
        varPct,
      };
    });
  }, [anoAnterior, anoAtual, estagio, locale, serieBase, visao]);

  const botoesVisao: { id: VisaoMensal; label: string }[] = [
    { id: "comparativo", label: t.evolucao.modoComparativo },
    ...[...anosMensais].reverse().map((ano) => ({ id: ano, label: String(ano) })),
  ];

  return (
    <section id="evolucao-mensal" className="flex scroll-mt-4 flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold tracking-tight">
          {t.evolucao.evolucaoMensalTitulo}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t.evolucao.evolucaoMensalDica}
        </p>
      </div>

      <Card>
        <CardHeader className="gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {onOrgaoChange && (
              <Select value={orgaoSelecionado} onValueChange={onOrgaoChange}>
                <SelectTrigger
                  aria-label={t.evolucao.filtrarOrgaoLabel}
                  className="h-8 w-full min-w-0 text-xs sm:w-[300px]"
                >
                  <span className="flex min-w-0 items-center gap-2 truncate">
                    {orgaoInfo && (
                      <span
                        className="size-2 shrink-0 rounded-full"
                        style={{ background: corSecretaria(orgaoInfo.nome) }}
                      />
                    )}
                    <span className="truncate">
                      <SelectValue />
                    </span>
                  </span>
                </SelectTrigger>
                <SelectContent className="max-w-[calc(100vw-2rem)]">
                  <SelectItem value="todos">
                    {t.evolucao.todosOrgaos}
                  </SelectItem>
                  {serieExecucaoPorOrgao.map((o) => (
                    <SelectItem key={o.codigo} value={o.codigo}>
                      {rotuloOrgaoCurto(o.sigla, o.nome)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            <div className="inline-flex h-8 items-center rounded-lg border bg-muted/40 p-0.5 text-xs">
              {botoesVisao.map((b) => {
                const ativo = visao === b.id;
                return (
                  <button
                    key={String(b.id)}
                    type="button"
                    onClick={() => setVisao(b.id)}
                    className={cn(
                      "h-full cursor-pointer rounded-md px-2.5 font-medium transition-all duration-200 ease-out",
                      ativo
                        ? "bg-foreground text-background shadow-xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {b.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            aria-hidden={visao !== "comparativo"}
            className={cn(
              "grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
              visao === "comparativo"
                ? "grid-rows-[1fr] opacity-100"
                : "pointer-events-none grid-rows-[0fr] opacity-0",
            )}
          >
            <div className="overflow-hidden">
              <SeletorEstagios valor={estagio} onChange={setEstagio} />
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-3">
          <div
            key={`${visao}-${orgaoSelecionado}`}
            className="animate-swap-suave h-[320px] w-full"
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={dadosGrafico}
                margin={{ top: 8, right: 12, left: 4, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="var(--border)"
                />
                <XAxis
                  dataKey="mesCurto"
                  tickLine={false}
                  axisLine={false}
                  fontSize={12}
                  stroke="var(--muted-foreground)"
                />
                <YAxis
                  tickFormatter={(v) => formatMoedaCompacta(v)}
                  tickLine={false}
                  axisLine={false}
                  fontSize={12}
                  stroke="var(--muted-foreground)"
                  width={82}
                />
                <Tooltip
                  content={
                    <TooltipMensal
                      comparativo={visao === "comparativo"}
                      anoAnterior={anoAnterior}
                      anoAtual={anoAtual}
                    />
                  }
                />
                <Legend
                  formatter={(value) => (
                    <span className="text-xs text-muted-foreground">{value}</span>
                  )}
                />
                {visao === "comparativo" ? (
                  <>
                    <Line
                      type="monotone"
                      dataKey={`y${anoAnterior}`}
                      name={String(anoAnterior)}
                      stroke="var(--chart-3)"
                      strokeWidth={2}
                      strokeDasharray="5 4"
                      dot={{ r: 3 }}
                      activeDot={{ r: 5 }}
                      isAnimationActive
                      animationDuration={800}
                    />
                    <Line
                      type="monotone"
                      dataKey={`y${anoAtual}`}
                      name={String(anoAtual)}
                      stroke="var(--chart-5)"
                      strokeWidth={2.5}
                      dot={{ r: 3.5 }}
                      activeDot={{ r: 5.5 }}
                      isAnimationActive
                      animationDuration={800}
                    />
                  </>
                ) : (
                  ESTAGIOS_EVOLUCAO.map((s) => (
                    <Line
                      key={s.key}
                      type="monotone"
                      dataKey={s.key}
                      name={rotulosEstagio[s.key]}
                      stroke={s.cor}
                      strokeWidth={2.2}
                      dot={{ r: 2.5 }}
                      activeDot={{ r: 4.5 }}
                      isAnimationActive
                      animationDuration={800}
                    />
                  ))
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="flex justify-end border-t border-border/50 pt-2.5">
            <button
              type="button"
              onClick={() => setTabelaAberta((v) => !v)}
              aria-expanded={tabelaAberta}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <span>
                {tabelaAberta
                  ? t.evolucao.ocultarTabelaMensal
                  : t.evolucao.verTabelaMensal}
              </span>
              <ChevronDown
                className={cn(
                  "size-3.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  tabelaAberta && "rotate-180",
                )}
              />
            </button>
          </div>

          <div
            aria-hidden={!tabelaAberta}
            className={cn(
              "grid transition-[grid-template-rows,opacity,visibility] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
              tabelaAberta
                ? "visible grid-rows-[1fr] opacity-100"
                : "invisible grid-rows-[0fr] opacity-0",
            )}
          >
            <div className="overflow-hidden">
              <div
                key={`${orgaoSelecionado}-${estagio}`}
                className="animate-swap-suave overflow-x-auto rounded-lg border"
              >
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                      <TableHead>{t.evolucao.mesColuna}</TableHead>
                      <TableHead className="text-right tabular-nums">
                        {anoAnterior}
                      </TableHead>
                      <TableHead className="text-right tabular-nums">
                        {anoAtual}
                      </TableHead>
                      <TableHead className="text-right">
                        {t.evolucao.variacaoColuna}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {dadosGrafico.map((linha) => {
                      const valAnt = linha[`y${anoAnterior}`] as number | null;
                      const valAtu = linha[`y${anoAtual}`] as number | null;
                      return (
                        <TableRow key={linha.mes}>
                          <TableCell className="font-medium">
                            {linha.mesLongo}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {valAnt !== null ? formatMoeda(valAnt) : "—"}
                          </TableCell>
                          <TableCell className="text-right font-semibold tabular-nums">
                            {valAtu !== null ? formatMoeda(valAtu) : "—"}
                          </TableCell>
                          <TableCell
                            className={cn(
                              "text-right font-medium tabular-nums",
                              linha.varPct === null
                                ? "text-muted-foreground"
                                : linha.varPct >= 0
                                  ? "text-[#2f9e44]"
                                  : "text-[#e9776f]",
                            )}
                          >
                            {linha.varPct !== null
                              ? formatVariacao(linha.varPct)
                              : "—"}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
