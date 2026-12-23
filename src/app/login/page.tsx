import type { Metadata } from "next";
import "@fontsource-variable/fraunces/full.css";
import "@fontsource-variable/schibsted-grotesk";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource/ibm-plex-mono/600.css";
import "@/styles/mca/login.css";
import { createClient } from "@/lib/supabase/server";
import { LoginForm } from "./LoginForm";
import { LoginFilm } from "./LoginFilm";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  let supportEmail = "tool-support@example.com";
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("app_settings").select("value").eq("key", "support_email").maybeSingle();
    if (data?.value) supportEmail = String(data.value);
  } catch {}

  const notice =
    params.error === "pending"
      ? "Your registration is waiting for administrator approval. You'll get an e-mail when it's approved."
      : params.error === "rejected"
        ? "Your registration was not approved. Contact your administrator if you think this is a mistake."
        : params.error === "inactive"
      ? "Your account is deactivated. Contact your administrator."
      : params.error === "link"
        ? "That link is invalid or has expired. Request a new one."
        : params.error === "profile"
          ? "Your account has no profile yet. Contact your administrator."
          : params.expired
            ? "Your session ended when the browser was closed. Please sign in again."
            : params.signedout
              ? "You have been signed out."
              : params.reset
                ? "Password updated. Sign in with your new password."
                : null;

  return (
    <main className="signin">
      <LoginForm next={params.next} notice={notice} supportEmail={supportEmail} />
      <LoginFilm />
    </main>
  );
}
