import { RouteLoadingState } from "@/components/ui/route-state";

export default function Loading() {
  return (
    <RouteLoadingState
      title="Loading bulk import"
      description="Preparing the upload and validation workspace."
      variant="form"
    />
  );
}
