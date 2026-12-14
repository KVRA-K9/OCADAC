"use client";

import type { EstagioEvolucao } from "@/data/historico";
import { getRotulosEstagio } from "@/lib/estagios";
import { useLocale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const ESTAGIOS_EVOLUCAO: readonly {
  key: EstagioEvolucao;
  cor: string;
}[] = [
  { key: "ocadInicial", cor: "var(--chart-1)" },
  { key: "ocadAtualizado", cor: "var(--chart-2)" },
  { key: "ocadEmpenhado", cor: "var(--chart-4)" },
  { key: "ocadLiquidado", cor: "var(--chart-3)" },
  { key: "ocadPago", cor: "var(--chart-5)" },
] as const;

/** Botões em pílula para alternar entre os cinco estágios da despesa. */
export function SeletorEstagios({
  valor,
  onChange,
}: {
  valor: EstagioEvolucao;
  onChange: (estagio: EstagioEvolucao) => void;
}) {
  const { locale } = useLocale();
  const rotulos = getRotulosEstagio(locale);

  return (
    <div
      role="group"
      className="flex flex-wrap items-center gap-1.5"
    >
      {ESTAGIOS_EVOLUCAO.map((item) => {
        const ativo = item.key === valor;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onChange(item.key)}
            aria-pressed={ativo}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
              ativo
                ? "border-foreground/25 bg-foreground text-background shadow-xs"
                : "border-border bg-background/70 text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <span
              className="size-2 rounded-full"
              style={{ background: item.cor }}
            />
            <span>{rotulos[item.key]}</span>
          </button>
        );
      })}
    </div>
  );
}
