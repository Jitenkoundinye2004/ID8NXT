import { Suspense } from "react";
import { Dashboard, Loading } from "@/components/dashboard";

export default function Home() {
  return (
    <Suspense fallback={<Loading />}>
      <Dashboard />
    </Suspense>
  );
}
