import { RouteLoadingState } from "@/components/ui/route-state";

export default function Loading() {
  return (
    <RouteLoadingState
      title="Loading registration"
      description="Preparing the account registration form."
      variant="form"
    />
  );
}
