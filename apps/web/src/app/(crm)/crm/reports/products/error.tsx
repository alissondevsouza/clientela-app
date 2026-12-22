"use client";

import { Button } from "@/components/ui/button";

const ERROR_TITLE = "Não foi possível carregar o relatório de produtos";
const ERROR_DESCRIPTION =
  "Ocorreu um problema ao buscar os dados. Verifique sua conexão e tente novamente.";
const RETRY_LABEL = "Tentar novamente";

type ProductsReportErrorProps = {
  // `error` faz parte da assinatura do error boundary; não é exibido.
  error: Error & { digest?: string };
  unstable_retry: () => void;
};

// `unstable_retry` busca os dados de novo no servidor; `reset()` só
// re-renderizaria o payload que já falhou.
export default function ProductsReportError({
  unstable_retry,
}: ProductsReportErrorProps) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-border px-6 py-12 text-center">
      <div className="flex flex-col gap-1">
        <p className="font-medium">{ERROR_TITLE}</p>
        <p className="text-sm text-muted-foreground">{ERROR_DESCRIPTION}</p>
      </div>
      <Button
        type="button"
        onClick={() => unstable_retry()}
        className="h-11 md:h-8"
      >
        {RETRY_LABEL}
      </Button>
    </div>
  );
}
