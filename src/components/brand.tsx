import { BookOpenText } from "lucide-react";
import Link from "next/link";

export function Brand({ inverse = false }: { inverse?: boolean }) {
  return (
    <Link className={`brand${inverse ? " brand-inverse" : ""}`} href="/" aria-label="Fluentio home">
      <span className="brand-mark" aria-hidden="true">
        <BookOpenText />
      </span>
      <span>Fluentio</span>
    </Link>
  );
}
