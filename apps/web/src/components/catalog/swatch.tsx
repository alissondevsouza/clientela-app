import Image from "next/image";
import {
  SWATCH_IMAGE_SIZE,
  type Swatch as SwatchData,
} from "@/content/gift-catalog";
import { cn } from "@/lib/utils";

type SwatchProps = {
  swatch: SwatchData | null;
  sizes: string;
  className?: string;
};

// Círculo de amostra (imagem ou cor sólida). Decorativo: o nome da cor sempre
// aparece como texto ao lado, então `alt=""` / `aria-hidden`. Sem "use client":
// usado no guia (server) e nos componentes client.
export function Swatch({ swatch, sizes, className }: SwatchProps) {
  const base =
    "block shrink-0 overflow-hidden rounded-full border-2 border-catalog-gold bg-[#ccc]";

  if (swatch?.fill.kind === "image") {
    return (
      <span aria-hidden="true" className={cn(base, className)}>
        <Image
          src={swatch.fill.src}
          alt=""
          width={SWATCH_IMAGE_SIZE}
          height={SWATCH_IMAGE_SIZE}
          sizes={sizes}
          className="h-full w-full object-cover"
        />
      </span>
    );
  }

  const fill = swatch?.fill;
  const style =
    fill?.kind === "color"
      ? { backgroundColor: `rgb(${fill.rgb.join(", ")})` }
      : undefined;

  return (
    <span aria-hidden="true" style={style} className={cn(base, className)} />
  );
}
