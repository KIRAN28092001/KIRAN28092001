import Link from "next/link";
import { ChevronLeft } from "lucide-react";

/** The header band every screen starts with (`.ph`): title, one line about the screen, actions on the right. */
export function PageHeader({
  title,
  subtitle,
  actions,
  back,
}: {
  title: string;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <div className="ph">
      <div>
        {back && (
          <div className="eyebrow">
            <Link href={back.href} className="inline-flex items-center gap-1">
              <ChevronLeft className="i" aria-hidden /> {back.label}
            </Link>
          </div>
        )}
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="acts">{actions}</div>}
    </div>
  );
}

/** A whole page still loading: keeps the header band in place (with placeholder bars) so the
 *  page doesn't flash empty and then jump when the data arrives. */
export function PageLoading() {
  return (
    <>
      <div className="ph ph-wait" aria-hidden="true">
        <div>
          <span className="sk sk-h" />
          <span className="sk sk-p" />
        </div>
      </div>
      <div className="loading" role="status">
        <span className="spin" aria-label="Loading" />
      </div>
    </>
  );
}
