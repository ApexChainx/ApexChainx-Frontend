import { RouteLoadingState } from "@/components/ui/route-state";

export default function Loading() {
  return (
    <RouteLoadingState
      title="Loading retry queue"
      description="Retrieving failed payments from the last seven days."
      variant="table"
    />
  );
}
