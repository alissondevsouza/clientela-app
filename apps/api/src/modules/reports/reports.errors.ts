const rowCountFormatter = new Intl.NumberFormat("pt-BR");

// A exportação nunca sai truncada: acima do limite não há arquivo (RF-06).
export class ReportExportTooLargeError extends Error {
  constructor(
    readonly total: number,
    readonly max: number,
  ) {
    super(
      `A exportação teria ${rowCountFormatter.format(total)} linhas; o limite é ${rowCountFormatter.format(max)}. Reduza o período ou refine a busca.`,
    );
    this.name = "ReportExportTooLargeError";
  }
}
