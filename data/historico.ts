/**
 * Série de EXECUÇÃO por exercício, montada a partir das planilhas OCAD — a
 * mesma família de arquivos que alimenta o BI. Todos os exercícios trazem os
 * cinco estágios (inicial, atualizado, empenhado, liquidado e pago), e cada um
 * carrega o arquivo de origem.
 */

import dadosHistoricos from "@/data/orcamento-historico.json";
import metaHistorico from "@/data/orcamento-historico.meta.json";
import {
  metaBase,
  mesesDisponiveis,
  orcamentoData,
  totaisBase,
} from "@/data/base-ocad";
import { higienizarTextoSicaf, siglaOrgao } from "@/lib/estagios";

interface RegistroHistorico {
  ano: number;
  orgao: string;
  programa: string;
  acao: string;
  classificacao: string;
  ponderador: number;
  ocadInicial: number;
  ocadAtualizado: number;
  ocadEmpenhado: number;
  ocadLiquidado: number;
  ocadPago: number;
}

interface MetaHistorico {
  geradoEm: string;
  cortes: Record<string, { dataCorte: string; arquivoFonte: string }>;
}

export interface ValoresExecucaoAnual {
  ocadInicial: number;
  ocadAtualizado: number;
  ocadEmpenhado: number;
  ocadLiquidado: number;
  ocadPago: number;
}

export type EstagioEvolucao = keyof ValoresExecucaoAnual;

export interface PontoExecucao extends ValoresExecucaoAnual {
  ano: number;
  dataCorte: string;
  fonte: string;
}

export interface SerieOrgao {
  codigo: string;
  nome: string;
  sigla: string;
  porAno: Record<number, ValoresExecucaoAnual>;
}

export interface PontoMensalComparativo {
  mes: number;
  acumulado: Record<number, ValoresExecucaoAnual | null>;
  isolado: Record<number, ValoresExecucaoAnual | null>;
}

const registros = dadosHistoricos as RegistroHistorico[];
const meta = metaHistorico as MetaHistorico;


/** Exercícios vindos das planilhas OCAD — têm os cinco estágios. */
const dePlanilhas: PontoExecucao[] = (() => {
  const porAno = new Map<
    number,
    {
      ocadInicial: number;
      ocadAtualizado: number;
      ocadEmpenhado: number;
      ocadLiquidado: number;
      ocadPago: number;
    }
  >();

  for (const r of registros) {
    const acc = porAno.get(r.ano) ?? {
      ocadInicial: 0,
      ocadAtualizado: 0,
      ocadEmpenhado: 0,
      ocadLiquidado: 0,
      ocadPago: 0,
    };
    acc.ocadInicial += r.ocadInicial;
    acc.ocadAtualizado += r.ocadAtualizado;
    acc.ocadEmpenhado += r.ocadEmpenhado;
    acc.ocadLiquidado += r.ocadLiquidado;
    acc.ocadPago += r.ocadPago;
    porAno.set(r.ano, acc);
  }

  return [...porAno.entries()].map(([ano, v]) => ({
    ano,
    ...v,
    dataCorte: meta.cortes[String(ano)]?.dataCorte ?? "",
    fonte: meta.cortes[String(ano)]?.arquivoFonte ?? `Planilha OCAD ${ano}`,
  }));
})();

/** Exercício corrente, vindo da mesma base que abastece o resto do site. */
const doExercicioCorrente: PontoExecucao[] = metaBase.anos.map((ano) => ({
  ano,
  ocadInicial: totaisBase.ocadInicial,
  ocadAtualizado: totaisBase.ocadAtualizado,
  ocadEmpenhado: totaisBase.ocadEmpenhado,
  ocadLiquidado: totaisBase.ocadLiquidado,
  ocadPago: totaisBase.ocadPago,
  dataCorte: metaBase.dataArquivo,
  fonte: metaBase.arquivoFonte,
}));

/**
 * O exercício corrente vem da base do site; os anteriores, das planilhas
 * arquivadas. Um ano presente nos dois lugares fica com a base do site, que é a
 * mais recente — é o que mantém esta página e a Visão Geral coerentes.
 */
export const serieExecucao: PontoExecucao[] = (() => {
  const anosCorrentes = new Set(doExercicioCorrente.map((p) => p.ano));
  return [
    ...dePlanilhas.filter((p) => !anosCorrentes.has(p.ano)),
    ...doExercicioCorrente,
  ].sort((a, b) => a.ano - b.ano);
})();

const zerarValores = (): ValoresExecucaoAnual => ({
  ocadInicial: 0,
  ocadAtualizado: 0,
  ocadEmpenhado: 0,
  ocadLiquidado: 0,
  ocadPago: 0,
});

const somarValores = (
  acc: ValoresExecucaoAnual,
  v: ValoresExecucaoAnual,
) => {
  acc.ocadInicial += v.ocadInicial;
  acc.ocadAtualizado += v.ocadAtualizado;
  acc.ocadEmpenhado += v.ocadEmpenhado;
  acc.ocadLiquidado += v.ocadLiquidado;
  acc.ocadPago += v.ocadPago;
};

/**
 * Evolução anual por órgão (2025 × 2026), pareando pelo código de 3 dígitos
 * para manter correspondência exata mesmo quando há variações de grafia no SICAF.
 */
export const serieExecucaoPorOrgao: SerieOrgao[] = (() => {
  const anosCorrentes = new Set(metaBase.anos);
  const mapa = new Map<
    string,
    { nome: string; porAno: Map<number, ValoresExecucaoAnual> }
  >();

  const garantirOrgao = (codigo: string, nome: string) => {
    const atual = mapa.get(codigo);
    if (atual) return atual;
    const novo = { nome, porAno: new Map<number, ValoresExecucaoAnual>() };
    mapa.set(codigo, novo);
    return novo;
  };

  for (const r of registros) {
    if (anosCorrentes.has(r.ano)) continue;
    const match = r.orgao.match(/^Órgão:\s*(\d{3})\s+(.+)$/i);
    const codigo = match ? match[1] : r.orgao;
    const nome = higienizarTextoSicaf(match ? match[2] : r.orgao);
    const entrada = garantirOrgao(codigo, nome);
    const acc = entrada.porAno.get(r.ano) ?? zerarValores();
    somarValores(acc, r);
    entrada.porAno.set(r.ano, acc);
  }

  for (const item of orcamentoData) {
    const codigo = item.orgaoCodigo || item.orgao;
    const nome = higienizarTextoSicaf(item.orgao);
    const entrada = garantirOrgao(codigo, nome);
    entrada.nome = nome;
    const acc = entrada.porAno.get(item.ano) ?? zerarValores();
    somarValores(acc, item.valores);
    entrada.porAno.set(item.ano, acc);
  }

  const ultimoAno = serieExecucao[serieExecucao.length - 1]?.ano ?? 2026;
  return [...mapa.entries()]
    .map(([codigo, dados]) => ({
      codigo,
      nome: dados.nome,
      sigla: siglaOrgao(dados.nome),
      porAno: Object.fromEntries(dados.porAno.entries()),
    }))
    .sort(
      (a, b) =>
        (b.porAno[ultimoAno]?.ocadLiquidado ?? 0) -
        (a.porAno[ultimoAno]?.ocadLiquidado ?? 0),
    );
})();

/** Anos disponíveis para comparação mensal (ordenados crescentemente). */
export const anosMensais: number[] = [
  ...new Set(mesesDisponiveis.map((m) => m.ano)),
].sort((a, b) => a - b);

const cortesPorAnoMes = new Map(
  mesesDisponiveis.map((m) => [`${m.ano}-${m.mes}`, m]),
);

function montarSerieMensal(
  obterValores: (ano: number, mes: number) => ValoresExecucaoAnual | null,
): PontoMensalComparativo[] {
  const resultado: PontoMensalComparativo[] = [];
  for (let mes = 1; mes <= 12; mes += 1) {
    const acumulado: Record<number, ValoresExecucaoAnual | null> = {};
    const isolado: Record<number, ValoresExecucaoAnual | null> = {};

    for (const ano of anosMensais) {
      const atual = obterValores(ano, mes);
      acumulado[ano] = atual;

      if (!atual) {
        isolado[ano] = null;
      } else if (mes === 1) {
        isolado[ano] = { ...atual };
      } else {
        const anterior = obterValores(ano, mes - 1);
        isolado[ano] = anterior
          ? {
              ocadInicial: atual.ocadInicial - anterior.ocadInicial,
              ocadAtualizado: atual.ocadAtualizado - anterior.ocadAtualizado,
              ocadEmpenhado: atual.ocadEmpenhado - anterior.ocadEmpenhado,
              ocadLiquidado: atual.ocadLiquidado - anterior.ocadLiquidado,
              ocadPago: atual.ocadPago - anterior.ocadPago,
            }
          : null;
      }
    }

    resultado.push({ mes, acumulado, isolado });
  }
  return resultado;
}

/**
 * Série mensal comparativa (jan–dez) para os exercícios com cortes mensais
 * gravados em `data/base-ocad-meses.json`, com leitura acumulada e mensal isolada.
 */
export const serieMensalComparativa: PontoMensalComparativo[] = montarSerieMensal(
  (ano, mes) => {
    const corte = cortesPorAnoMes.get(`${ano}-${mes}`);
    if (!corte) return null;
    return {
      ocadInicial: corte.totais.ocadInicial,
      ocadAtualizado: corte.totais.ocadAtualizado,
      ocadEmpenhado: corte.totais.ocadEmpenhado,
      ocadLiquidado: corte.totais.ocadLiquidado,
      ocadPago: corte.totais.ocadPago,
    };
  },
);

/** Série mensal comparativa (jan–dez) individualizada para cada código de órgão. */
export const serieMensalPorOrgao: Record<string, PontoMensalComparativo[]> =
  Object.fromEntries(
    serieExecucaoPorOrgao.map((orgao) => [
      orgao.codigo,
      montarSerieMensal((ano, mes) => {
        const corte = cortesPorAnoMes.get(`${ano}-${mes}`);
        return corte?.porOrgao?.[orgao.codigo] ?? null;
      }),
    ]),
  );
