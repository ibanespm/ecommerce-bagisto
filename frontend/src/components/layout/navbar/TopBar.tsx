import { Mail, MapPin, Phone } from "lucide-react";
import { getHeaderMenu, isPlaceholderUrl } from "@/lib/header-menu";
import { SOCIALS, WhatsAppGlyph, socialKey } from "@components/common/icons/social-icon/BrandIcons";

/**
 * Barra superior editable desde el admin (Configuración > Temas > "Menú principal y contacto", columna 3).
 * Izquierda: contacto agrupado. Derecha: redes sociales con su ícono y color.
 */
function ContactIcon({ url }: { url: string }) {
  const u = (url ?? "").toLowerCase();
  if (u.startsWith("tel:")) return <Phone size={14} className="text-brand-cyan" aria-hidden />;
  if (u.startsWith("mailto:")) return <Mail size={14} className="text-brand-cyan" aria-hidden />;
  if (u.includes("wa.me") || u.includes("whatsapp")) return <WhatsAppGlyph size={15} className="text-[#25D366]" />;
  return <MapPin size={14} className="text-brand-cyan" aria-hidden />;
}

export default async function TopBar() {
  const { contact, social } = await getHeaderMenu();
  if (!contact.length && !social.length) return null;

  return (
    <div className="hidden bg-brand-dark text-xs text-white/90 min-[769px]:block">
      <div className="mx-auto flex w-full max-w-screen-2xl items-center justify-between gap-6 px-4 py-1.5 lg:px-6">
        <ul className="flex flex-wrap items-center divide-x divide-white/20">
          {contact.map((c, i) => (
            <li key={`${c.title}-${i}`} className="px-4 first:pl-0 last:pr-0">
              {isPlaceholderUrl(c.url) ? (
                <span className="inline-flex items-center gap-1.5">
                  <ContactIcon url={c.url ?? ""} />
                  {c.title}
                </span>
              ) : (
                <a
                  href={c.url}
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-brand-cyan"
                  {...(c.url.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                >
                  <ContactIcon url={c.url} />
                  {c.title}
                </a>
              )}
            </li>
          ))}
        </ul>

        {social.length > 0 && (
          <ul className="flex items-center gap-2">
            {social.map((s, i) => {
              const key = socialKey(s.title)!;
              const { Icon, bg, label } = SOCIALS[key];
              return (
                <li key={`${key}-${i}`}>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    title={label}
                    style={{ background: bg }}
                    className="flex size-7 items-center justify-center rounded-full text-white ring-1 ring-white/20 transition hover:-translate-y-0.5 hover:scale-110"
                  >
                    <Icon size={14} />
                  </a>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
