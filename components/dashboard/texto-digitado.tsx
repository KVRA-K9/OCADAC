"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export const DURACAO_DIGITACAO_MS = 850;

/**
 * Conduz o tempo decorrido (0 → `duracaoMs`) em um único loop `requestAnimationFrame`
 * sempre que `chave` muda, respeitando `prefers-reduced-motion: reduce`.
 */
export function useProgressoDigitacao(
  chave: string,
  duracaoMs: number = DURACAO_DIGITACAO_MS,
): number {
  const [tempo, setTempo] = React.useState(0);

  React.useEffect(() => {
    const reduzido = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let rafId = 0;
    let inicio: number | null = null;

    const passo = (agora: number) => {
      if (reduzido) {
        setTempo(duracaoMs);
        return;
      }
      if (inicio === null) inicio = agora;
      const decorrido = Math.min(agora - inicio, duracaoMs);
      setTempo(decorrido);
      if (decorrido < duracaoMs) {
        rafId = requestAnimationFrame(passo);
      }
    };

    rafId = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(rafId);
  }, [chave, duracaoMs]);

  return tempo;
}

/**
 * Texto com efeito de máquina de escrever que reserva a largura/altura final
 * de forma invisível para evitar saltos de layout durante a digitação.
 */
export function TextoDigitado({
  texto,
  tempo,
  inicioMs,
  duracaoMs,
  className,
}: {
  texto: string;
  tempo: number;
  inicioMs: number;
  duracaoMs: number;
  className?: string;
}) {
  const progresso = Math.min(Math.max((tempo - inicioMs) / duracaoMs, 0), 1);
  const visivel = texto.slice(0, Math.floor(progresso * texto.length));
  const digitando = progresso > 0 && progresso < 1;

  return (
    <span className={cn("relative block min-w-0", className)}>
      <span aria-hidden className="invisible">
        {texto}
      </span>
      <span className="absolute inset-0">
        {visivel}
        {digitando && (
          <span
            aria-hidden
            className="ml-px inline-block h-[0.9em] w-[1.5px] translate-y-[0.1em] bg-foreground/70"
          />
        )}
      </span>
    </span>
  );
}
