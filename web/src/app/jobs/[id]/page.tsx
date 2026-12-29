import { Suspense } from "react";
import { JobClient } from "./JobClient";

async function JobFromParams({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <JobClient id={id} />;
}

export default function JobPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={null}>
      <JobFromParams params={params} />
    </Suspense>
  );
}
