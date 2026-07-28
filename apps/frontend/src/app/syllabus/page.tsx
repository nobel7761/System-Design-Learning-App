import { Suspense } from "react";
import { SyllabusScreen } from "@/components/syllabus/SyllabusScreen";
import { RequireAuth } from "@/components/layout/RequireAuth";

export default function SyllabusPage() {
  return (
    <RequireAuth>
      <Suspense>
        <SyllabusScreen />
      </Suspense>
    </RequireAuth>
  );
}
