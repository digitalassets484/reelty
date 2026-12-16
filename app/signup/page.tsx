import { AuthScreen } from "@/components/AuthScreen";

const PLANS = ["starter", "growth", "pro"];

export default function SignupPage({ searchParams }: { searchParams: { plan?: string } }) {
  const plan = PLANS.includes(String(searchParams.plan ?? "").toLowerCase()) ? String(searchParams.plan).toLowerCase() : undefined;
  return <AuthScreen mode="signup" plan={plan} />;
}
