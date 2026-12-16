import { LegalLinks } from "@/components/legal";
import { IS_SAMPLE_CONTENT } from "@/lib/env";

export function SampleNotice() {
  if (!IS_SAMPLE_CONTENT) return <div className="pt-6 pb-28 md:pb-8"><LegalLinks /></div>;
  return <p className="shell pt-8 pb-28 text-center text-xs text-silver/70 md:pb-8">Preview with fictional sample content. Names, numbers and documents are not real.</p>;
}
