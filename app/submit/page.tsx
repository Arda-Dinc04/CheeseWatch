import { SubmissionForm } from "@/components/submit/SubmissionForm";
import { getCheeses, getNearbyStores } from "@/lib/data";

export default async function SubmitPage() {
  const cheeses = await getCheeses();
  const stores = await getNearbyStores(42.3640, -71.1040, 50);

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="display text-3xl font-extrabold">Submit a price</h1>
        <p className="text-sm text-ink/70 mt-1">
          Saw cheddar at $9/lb at your local store? Log it. The community keeps the index honest.
        </p>
      </div>
      <SubmissionForm cheeses={cheeses} stores={stores} />
      <div className="text-xs text-ink/50">
        Note: in the deployed version, submissions require sign-in via Supabase magic-link.
        The dev build accepts anonymous submissions when Supabase isn't configured.
      </div>
    </div>
  );
}
