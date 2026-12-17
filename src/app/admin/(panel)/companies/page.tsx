import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { Field } from "@/components/admin/fields";
import { AdminForm } from "@/components/admin/form";
import { Mark } from "@/components/mark";
import { createCompany } from "@/lib/admin/actions";
import { requireMember } from "@/lib/admin/auth";
import { assetUrl, initials } from "@/lib/mapping";

export default async function Companies() {
  const { supabase, accountId } = await requireMember();
  const { data } = await supabase
    .from("businesses").select("id, company_name, slug, status, show_on_master_profile, logo_path, industry")
    .eq("account_id", accountId).order("sort_order").order("created_at");

  return (
    <>
      <h1 className="page-title">Companies</h1>
      <ul className="panel divide-y divide-white/8">
        {data?.map((c) => (
          <li key={c.id}>
            <Link href={`/admin/companies/${c.id}`} className="flex items-center gap-3 p-5 hover:bg-white/4">
              <Mark monogram={initials(c.company_name)} name={c.company_name} logoUrl={assetUrl(c.logo_path)} size={52} />
              <span className="min-w-0 flex-1 break-words">
                <span className="block font-semibold">{c.company_name}</span>
                <span className="block text-xs text-silver">{c.industry ? `${c.industry} · ` : ""}/{c.slug}{!c.show_on_master_profile && " · hidden from main profile"}</span>
                <span className={`badge badge-${c.status} mt-2 inline-block sm:hidden`}>{c.status}</span>
              </span>
              <span className={`badge badge-${c.status} hidden sm:inline-block`}>{c.status}</span>
              <ChevronRight size={18} aria-hidden className="flex-none text-gold" />
            </Link>
          </li>
        ))}
        {!data?.length && <li className="p-5 text-sm text-silver">No companies yet. Add the first one below.</li>}
      </ul>

      <section className="panel grid gap-5 p-5 md:p-7">
        <h2 className="block-title">Add a company</h2>
        <AdminForm action={createCompany} submit="Add company">
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Company name" name="company_name" required maxLength={80} wide hint="It starts as a private draft with its own number as the web address." />
          </div>
        </AdminForm>
      </section>
    </>
  );
}
