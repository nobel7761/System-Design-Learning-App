import { DashboardScreen } from "@/components/dashboard/DashboardScreen";
import { RequireAuth } from "@/components/layout/RequireAuth";

export default function Home() {
  return (
    <RequireAuth>
      <DashboardScreen />
    </RequireAuth>
  );
}
