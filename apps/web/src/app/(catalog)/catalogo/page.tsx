import type { Metadata } from "next";
import { CartProvider } from "@/components/catalog/cart-provider";
import { CatalogAbout } from "@/components/catalog/catalog-about";
import { CatalogFooter } from "@/components/catalog/catalog-footer";
import { CatalogHero } from "@/components/catalog/catalog-hero";
import { CatalogSection } from "@/components/catalog/catalog-section";
import { CatalogToast } from "@/components/catalog/catalog-toast";
import { CatalogTopBar } from "@/components/catalog/catalog-top-bar";
import { ColorGuide } from "@/components/catalog/color-guide";
import { HowToOrder } from "@/components/catalog/how-to-order";
import { GIFT_CATALOG_CONTENT } from "@/content/gift-catalog";
import { loadWebEnv } from "@/lib/env";

const CATALOG_PATH = "/catalogo";
const CATALOG_TITLE = "Catálogo Natal Rosa · Experiência Laís";
const CATALOG_DESCRIPTION =
  "Presentes Mary Kay escolhidos com carinho. Monte seu pedido e envie direto pelo WhatsApp.";

// `title.absolute`: sem o sufixo do template da landing. O objeto `openGraph`
// da página substitui o do layout raiz; a imagem vem do arquivo
// opengraph-image.jpg deste segmento (capa do catálogo).
export const metadata: Metadata = {
  title: { absolute: CATALOG_TITLE },
  description: CATALOG_DESCRIPTION,
  alternates: { canonical: CATALOG_PATH },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: GIFT_CATALOG_CONTENT.brand.name,
    title: CATALOG_TITLE,
    description: CATALOG_DESCRIPTION,
    url: CATALOG_PATH,
  },
  twitter: {
    card: "summary_large_image",
    title: CATALOG_TITLE,
    description: CATALOG_DESCRIPTION,
  },
};

export default function CatalogPage() {
  const { WHATSAPP_PHONE } = loadWebEnv();

  return (
    <CartProvider whatsappPhone={WHATSAPP_PHONE}>
      <CatalogTopBar />
      <main>
        <CatalogHero />
        <CatalogAbout />
        <CatalogSection />
        <ColorGuide />
        <HowToOrder whatsappPhone={WHATSAPP_PHONE} />
      </main>
      <CatalogFooter />
      <CatalogToast />
    </CartProvider>
  );
}
