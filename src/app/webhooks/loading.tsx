import { RouteLoadingState } from "@/components/ui/route-state";

export default function Loading() {
  return (
    <RouteLoadingState
      title="Loading webhooks"
      description="Fetching configured endpoints and delivery history."
      variant="table"
    />
  );
}
