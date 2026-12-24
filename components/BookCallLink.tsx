import { Phone } from "lucide-react";
import { BOOK_CALL_URL } from "@/lib/brand";

/** Secondary "talk to us first" link. Renders nothing until a calendar link is set. */
export function BookCallLink({
  className = "btn-ghost",
  label = "Book a call",
  icon = true,
}: {
  className?: string;
  label?: string;
  icon?: boolean;
}) {
  if (!BOOK_CALL_URL) return null;
  return (
    <a href={BOOK_CALL_URL} target="_blank" rel="noopener noreferrer" className={className}>
      {icon && <Phone size={16} />} {label}
    </a>
  );
}
