"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Boton flotante que activa "modo captura": oculta header, banner y footer
 * (todo lo marcado con [data-capture-hide]) para grabar clips limpios.
 */
export function CaptureModeToggle() {
  const [active, setActive] = useState(false);

  function toggle() {
    const next = !active;
    setActive(next);
    document.documentElement.classList.toggle("capture-mode", next);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className={cn(
        "fixed bottom-3 right-3 z-50 border border-border bg-background/80 px-2 py-1 font-data text-[10px] uppercase tracking-widest text-muted-foreground backdrop-blur transition-opacity hover:text-primary",
        active ? "opacity-20 hover:opacity-100" : "opacity-100"
      )}
    >
      {active ? "● salir de captura" : "modo captura"}
    </button>
  );
}
