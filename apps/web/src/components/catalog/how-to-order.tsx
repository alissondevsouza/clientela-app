import { GIFT_CATALOG_CONTENT } from "@/content/gift-catalog";
import { formatPhoneForDisplay } from "@/lib/catalog/phone-display";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { CATALOG_CTA_CLASS, CATALOG_FOCUS_RING } from "./styles";

const { howToOrder } = GIFT_CATALOG_CONTENT;
const { contact } = howToOrder;

type HowToOrderProps = {
  whatsappPhone: string;
};

// Telefone exibido e link vêm dos mesmos dígitos de WHATSAPP_PHONE (RF-18).
export function HowToOrder({ whatsappPhone }: HowToOrderProps) {
  const whatsappUrl = buildWhatsAppUrl({
    phone: whatsappPhone,
    message: contact.whatsappMessage,
  });

  return (
    <section className="mx-auto max-w-[860px] px-4 py-[34px]">
      {/* Na referência este h2 está fora de `.sec`: tamanho padrão do navegador (1.5em). */}
      <h2 className="text-center font-catalog-serif text-[24px] font-bold text-catalog-olive">
        {howToOrder.title}
      </h2>
      <div className="text-center font-catalog-serif text-[17px] italic text-catalog-rose">
        {howToOrder.subtitle}
      </div>
      <div className="mt-4 mb-[22px] grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-[14px]">
        {howToOrder.steps.map((step, index) => (
          <div
            key={step.title}
            className="rounded-[16px] border-[1.5px] border-catalog-gold bg-white p-4"
          >
            <b className="mb-2 inline-grid size-[30px] place-items-center rounded-full bg-catalog-olive text-white">
              {index + 1}
            </b>
            <h3 className="font-catalog-serif text-[20px] font-bold text-catalog-olive">
              {step.title}
            </h3>
            <p className="mt-1 text-[13px]">{step.text}</p>
          </div>
        ))}
      </div>
      <div className="rounded-[20px] border-[3px] border-catalog-gold bg-catalog-olive p-[22px] text-center text-white">
        <h3 className="font-catalog-serif text-[26px] font-bold text-white">
          {contact.title}
        </h3>
        <p className="my-[6px]">
          {contact.whatsappLabel} {formatPhoneForDisplay(whatsappPhone)}
          <br />
          {contact.instagramLabel}{" "}
          <a
            href={contact.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`text-catalog-cream underline ${CATALOG_FOCUS_RING}`}
          >
            {contact.instagramHandle}
          </a>
        </p>
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={CATALOG_CTA_CLASS}
        >
          {contact.ctaLabel}
        </a>
      </div>
    </section>
  );
}
