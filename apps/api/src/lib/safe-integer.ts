// Converte um agregado monetário/contagem (string/number vindo do driver —
// bigint/numeric do Postgres) para número inteiro seguro. Acima de
// MAX_SAFE_INTEGER a conversão perde precisão SILENCIOSAMENTE — lançamos em
// vez de devolver dinheiro errado.
export const toSafeInteger = (
  value: string | number,
  field: string,
): number => {
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed)) {
    throw new Error(
      `Agregado de ${field} excede a precisão inteira segura (${value})`,
    );
  }
  return parsed;
};
