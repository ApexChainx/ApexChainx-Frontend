import { RouteLoadingState } from "@/components/ui/route-state";

export default function Loading() {
  return (
    <RouteLoadingState
      title="Loading sign in"
      description="Preparing the authentication form."
      variant="form"
    />
  );
}
