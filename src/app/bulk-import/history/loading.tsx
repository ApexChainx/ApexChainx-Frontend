import { RouteLoadingState } from "@/components/ui/route-state";

export default function Loading() {
  return (
    <RouteLoadingState
      title="Loading import history"
      description="Retrieving recent bulk import runs and their results."
      variant="table"
    />
  );
}
