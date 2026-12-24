import { AuthScreen } from "@/components/AuthScreen";
import { PLANS } from "@/lib/mock-data";

export default function SignupPage({ searchParams }: { searchParams: { plan?: string } }) {
  const plan = PLANS.find((p) => p.id === String(searchParams.plan ?? "").toLowerCase())?.id;
  return <AuthScreen mode="signup" plan={plan} price={PLANS.find((p) => p.id === plan)?.price} />;
}
