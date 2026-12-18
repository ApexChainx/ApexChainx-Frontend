import { RouteLoadingState } from "@/components/ui/route-state";

export default function BulkImportLoading() {
  return (
    <RouteLoadingState
      title="Loading bulk import"
      description="Preparing the upload form, preview area, and import progress."
    />
  );
}
