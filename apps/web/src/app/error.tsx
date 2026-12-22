"use client";

import { Button } from "@/components/ui/button";

const ERROR_TITLE = "Não foi possível carregar a página";
const ERROR_DESCRIPTION =
  "Ocorreu um problema ao buscar os dados. Verifique sua conexão e tente novamente.";
const RETRY_LABEL = "Tentar novamente";

type RootErrorProps = {
  // `error` faz parte da assinatura do error boundary; não é exibido.
  error: Error & { digest?: string };
  unstable_retry: () => void;
};

// Captura o que os `error.tsx` de segmento não alcançam, como o layout de um
// grupo de rotas (ex.: guard do CRM com a API fora do ar).
export default function RootError({ unstable_retry }: RootErrorProps) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <div className="flex w-full max-w-sm flex-col items-center gap-4 rounded-xl border border-dashed border-border px-6 py-12 text-center">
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
    </main>
  );
}
