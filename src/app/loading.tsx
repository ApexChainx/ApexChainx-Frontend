import { RouteLoadingState } from "@/components/ui/route-state";
/** ApexChain Network Operations Intelligence Platform */

export default function Loading() {
  return (
    <RouteLoadingState
      title="Loading workspace"
      description="Preparing the latest dashboard and workflow data for you."
      variant="cards"
    />
  );
}
