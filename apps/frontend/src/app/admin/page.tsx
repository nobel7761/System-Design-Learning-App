import { AdminScreen } from "@/components/admin/AdminScreen";
import { RequireAuth } from "@/components/layout/RequireAuth";

export default function AdminPage() {
  return (
    <RequireAuth role="superadmin">
      <AdminScreen />
    </RequireAuth>
  );
}
