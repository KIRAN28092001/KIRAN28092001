import Link from "next/link";
import "@fontsource-variable/fraunces/full.css";
import "@fontsource-variable/schibsted-grotesk";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource/ibm-plex-mono/600.css";
import "@/styles/mca/login.css";
import { LogoMark } from "@/components/shell/Logo";
import { LoginFilm } from "@/app/login/LoginFilm";

/** Shared frame for the account pages (register, forgot and reset password, accept invite):
 *  the same workshop floor and film as the sign-in page. */
export function AuthFrame({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <main className="signin">
      <section className="si-panel" aria-labelledby="si-title">
        <Link href="/login" className="si-brand si-in" aria-label="Tool Connected, back to sign in">
          <LogoMark className="si-mark" />
          <div>
            <b>Tool Connected</b>
            <span>Inventory and tracking</span>
          </div>
        </Link>
        <div className="si-body">
          <div className="si-in">
            <p className="si-eyebrow">Construction tool tracking</p>
            <h1 id="si-title" className="si-title">{title}</h1>
            <p className="si-lead">{subtitle}</p>
          </div>
          <div className="si-in si-legacy">{children}</div>
        </div>
        <div className="si-foot si-in">
          <span>Need help? Contact your administrator.</span>
          <span className="si-mono">Tool Connected</span>
        </div>
      </section>
      <LoginFilm />
    </main>
  );
}
