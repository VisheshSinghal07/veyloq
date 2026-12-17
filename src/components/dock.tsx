import { Mail, MessageCircle, Phone, Share2 } from "lucide-react";
import { mailHref, telHref, whatsappHref } from "@/lib/links";
import { AppNudge } from "./app-nudge";
import { ShareButton, type ShareTarget } from "./share";

type Props = { phone?: string; whatsapp?: string; email?: string; targets: ShareTarget[] };

/** Thumb-reach contact bar on phones. */
export function Dock({ phone, whatsapp, email, targets }: Props) {
  return (
    <>
    <AppNudge />
    <nav className="dock" aria-label="Quick actions">
      {phone && (<a href={telHref(phone)}><Phone size={18} />Call</a>)}
      {whatsapp && (<a href={whatsappHref(whatsapp)} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} />WhatsApp</a>)}
      {email && (<a href={mailHref(email)}><Mail size={18} />Email</a>)}
      <ShareButton targets={targets} className=""><Share2 size={18} />Share</ShareButton>
    </nav>
    </>
  );
}
