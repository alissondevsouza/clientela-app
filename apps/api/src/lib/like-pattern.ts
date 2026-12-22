// Neutraliza os curingas do LIKE/ILIKE para que o termo digitado seja buscado
// literalmente. A barra invertida é o caractere de escape padrão do Postgres,
// então a query não precisa de cláusula ESCAPE.
export const escapeLikePattern = (term: string): string =>
  term.replace(/[\\%_]/g, (char) => `\\${char}`);
