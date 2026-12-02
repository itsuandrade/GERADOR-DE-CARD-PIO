"use client";

import { useState } from "react";
import { Botao, classeCampo } from "@/components/ui";

/** Campo de texto + botão "adicionar" (Enter também adiciona). */
export function NovoTexto({ placeholder, onAdicionar }: { placeholder: string; onAdicionar: (texto: string) => void }) {
  const [texto, setTexto] = useState("");
  function adicionar() {
    const t = texto.trim();
    if (!t) return;
    onAdicionar(t);
    setTexto("");
  }
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        adicionar();
      }}
    >
      <input className={classeCampo} placeholder={placeholder} value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={80} />
      <Botao type="submit" disabled={!texto.trim()}>
        Adicionar
      </Botao>
    </form>
  );
}
