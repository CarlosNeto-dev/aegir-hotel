"use client";

import StatusPage from "@/app/_shared/status-page/StatusPage/StatusPage";

type ErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

/*
 * Um erro ao desenhar uma página. O header, os painéis e o tema ficam (vêm
 * do layout); só o conteúdo vira este cartão. "Tentar de novo" redesenha a
 * página; o início é um <a> comum, que recarrega tudo, para sair do erro
 * mesmo quando o estado do cliente é a causa.
 */
export default function ErrorPage({ reset }: ErrorProps) {
  return (
    <StatusPage title="Algo deu errado" message="Não foi possível abrir esta página agora. Tente de novo em instantes.">
      <button type="button" onClick={reset}>
        Tentar de novo
      </button>
      <a href="/">Voltar ao início</a>
    </StatusPage>
  );
}
