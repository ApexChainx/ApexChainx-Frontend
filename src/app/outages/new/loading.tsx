import { RouteLoadingState } from "@/components/ui/route-state";

export default function Loading() {
  return (
    <RouteLoadingState
      title="Loading outage form"
      description="Preparing the fields needed to report a new outage."
      variant="form"
    />
  );
}
