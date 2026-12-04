const NON_DIGITS = /\D/g;
const BR_COUNTRY_CODE = "55";
const BR_LANDLINE_DIGITS = 12;
const BR_MOBILE_DIGITS = 13;
const AREA_CODE_LENGTH = 2;
const LANDLINE_SPLIT = 4;
const MOBILE_SPLIT = 5;

export function phoneDigits(input: string): string {
  return input.replace(NON_DIGITS, "");
}

// Telefone exibido derivado dos mesmos dígitos do link wa.me (RF-18): número
// BR (55 + DDD + 8 ou 9 dígitos) vira `(DD) 99999-9999`; qualquer outro, `+dígitos`.
export function formatPhoneForDisplay(input: string): string {
  const digits = phoneDigits(input);
  if (digits.length === 0) {
    return "";
  }

  const isBrazilian =
    digits.startsWith(BR_COUNTRY_CODE) &&
    (digits.length === BR_LANDLINE_DIGITS ||
      digits.length === BR_MOBILE_DIGITS);
  if (!isBrazilian) {
    return `+${digits}`;
  }

  const national = digits.slice(BR_COUNTRY_CODE.length);
  const areaCode = national.slice(0, AREA_CODE_LENGTH);
  const subscriber = national.slice(AREA_CODE_LENGTH);
  const split =
    digits.length === BR_MOBILE_DIGITS ? MOBILE_SPLIT : LANDLINE_SPLIT;

  return `(${areaCode}) ${subscriber.slice(0, split)}-${subscriber.slice(split)}`;
}
