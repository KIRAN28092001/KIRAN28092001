import type { Metadata } from "next";
import { getProfile, isStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/ui/PageHeader";
import { TransferForm } from "./TransferForm";
import type { Row } from "@/lib/queries";

export const metadata: Metadata = { title: "New Transfer" };

export default async function NewTransferPage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const sp = await searchParams;
  const profile = await getProfile();
  const supabase = await createClient();
  const staff = isStaff(profile.role) || profile.role === "project_lead";
  let unitsQ = supabase.from("tool_units").select("id, unit_code, current_project_id, current_holder_id, parent:parent_tools(name), holder:profiles!tool_units_current_holder_id_fkey(full_name)").eq("status", "checked_out").order("unit_code");
  if (!staff) unitsQ = unitsQ.eq("current_holder_id", profile.id);
  // transfer_targets() lists every active project and its crew, so a tool can move to another project
  const [{ data: units }, { data: targets }] = await Promise.all([unitsQ, supabase.rpc("transfer_targets")]);
  return (
    <div className="[&>:not(.ph)]:mx-auto [&>:not(.ph)]:max-w-2xl">
      <PageHeader back={{ href: "/transfers", label: "Transfers" }} title="Transfer a tool" subtitle="Send a tool to someone on the same project or on another project. The receiver must scan or confirm before custody moves, and the Project Leads and Inventory are notified." />
      <TransferForm
        me={{ id: profile.id, name: profile.full_name }}
        units={(units ?? []) as Row[]}
        targets={(targets ?? []) as Row[]}
        initialCode={sp.code ?? ""}
        userId={profile.id}
      />
    </div>
  );
}
