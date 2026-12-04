import { Fragment } from "react";
import { GIFT_CATALOG_CONTENT } from "@/content/gift-catalog";

const { footer } = GIFT_CATALOG_CONTENT;

export function CatalogFooter() {
  return (
    <footer className="px-4 pb-10 text-center text-[11.5px]">
      {footer.lines.map((line, index) => (
        <Fragment key={line}>
          {index > 0 ? <br /> : null}
          {line}
        </Fragment>
      ))}
    </footer>
  );
}
