import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { flushSync } from "react-dom"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Executa uma troca de estado dentro da View Transitions API quando suportada
 * e sem preferência por movimento reduzido, garantindo transição fluida.
 */
export function executarTransicaoVisual(atualizar: () => void) {
  if (typeof document === "undefined") {
    atualizar()
    return
  }

  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => unknown
  }
  const reduzido = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches

  if (!reduzido && typeof doc.startViewTransition === "function") {
    doc.startViewTransition(() => {
      flushSync(atualizar)
    })
    return
  }

  atualizar()
}
