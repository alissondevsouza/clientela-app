import { Cardo, Poppins } from "next/font/google";

// Fontes do catálogo (referência: Cardo nos títulos, Poppins no corpo). Módulo
// compartilhado porque o Portal dos sheets monta em document.body, fora do
// wrapper: cada popup reaplica estas classes para definir as variáveis.
const cardo = Cardo({
  subsets: ["latin"],
  weight: ["400", "700"],
  style: ["normal", "italic"],
  variable: "--font-cardo",
  display: "swap",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

export const catalogFontVariables = `${cardo.variable} ${poppins.variable}`;
