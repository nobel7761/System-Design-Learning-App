"use client";

import { useState } from "react";
import { z } from "zod";
import type { ColumnDef } from "@tanstack/react-table";
import useAPI from "@/hooks/api/useAPI";
import { AppShell } from "@/components/layout/AppShell";
import { DataTable } from "@/components/shared/table";
import {
  RHFZodForm,
  FormSortableChecklist,
  FormSubmitButton,
} from "@/components/shared/form";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Progress,
} from "@/components/shared/shadcn";
import Loader from "@/components/shared/Loader";
import type {
  AdminUserRow,
  Dashboard,
  LeaderboardEntry,
  Track,
} from "@/lib/api/types";

const TRACK_OPTIONS: { label: string; value: Track }[] = [
  { label: "System Design", value: "system-design" },
  { label: "Docker", value: "docker" },
  { label: "AI Mastery", value: "ai-mastery" },
  { label: "DSA — NeetCode 150", value: "dsa" },
  { label: "AWS & DevOps", value: "devops" },
];

const accessSchema = z.object({
  trackOrder: z.array(z.object({ value: z.string(), checked: z.boolean() })),
});

function AccessEditDialog({
  user,
  onClose,
  onSaved,
}: {
  user: AdminUserRow;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { callApi } = useAPI<AdminUserRow, { allowedTracks: Track[] }>({
    url: `/users/${user.id}`,
    method: "PATCH",
    lazy: true,
  });

  // Granted tracks first, in the order the superadmin last arranged them —
  // any not-yet-granted tracks follow, unchecked, in the default order.
  const orderedValues = [
    ...user.allowedTracks,
    ...TRACK_OPTIONS.map((t) => t.value).filter(
      (v) => !user.allowedTracks.includes(v),
    ),
  ];
  const defaultValues = {
    trackOrder: orderedValues.map((value) => ({
      value,
      checked: user.allowedTracks.includes(value),
    })),
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{user.name} — course access</DialogTitle>
        </DialogHeader>
        <RHFZodForm
          schema={accessSchema}
          defaultValues={defaultValues}
          onSubmit={async (values) => {
            const allowedTracks = values.trackOrder
              .filter((i) => i.checked)
              .map((i) => i.value as Track);
            await callApi({ allowedTracks });
            onSaved();
            onClose();
          }}
          className="space-y-3"
        >
          {() => (
            <>
              <FormSortableChecklist
                name="trackOrder"
                label="Allowed courses"
                hint="✅ চেক করলে access পাবে · ⠿ ধরে টেনে সিরিয়াল বদলাও — এই order-এই user তার dashboard-এ course গুলো দেখবে"
                options={TRACK_OPTIONS}
              />
              <DialogFooter>
                <FormSubmitButton idleLabel="Save" loadingLabel="Saving..." />
              </DialogFooter>
            </>
          )}
        </RHFZodForm>
      </DialogContent>
    </Dialog>
  );
}

function UserStatsDialog({
  user,
  onClose,
}: {
  user: AdminUserRow;
  onClose: () => void;
}) {
  const { data, loading } = useAPI<Dashboard>({
    url: `/progress/dashboard/${user.id}`,
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{user.name} — progress</DialogTitle>
        </DialogHeader>
        {loading || !data ? (
          <div className="flex justify-center py-8">
            <Loader />
          </div>
        ) : (
          <div className="space-y-3">
            {(Object.keys(data.tracks) as Track[]).map((track) => {
              const summary = data.tracks[track];
              return (
                <div
                  key={track}
                  className="rounded-lg border border-slate-200 p-3"
                >
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="font-medium capitalize">{track}</span>
                    {summary.accessible ? (
                      <Badge>{summary.percent}%</Badge>
                    ) : (
                      <Badge variant="secondary">No access</Badge>
                    )}
                  </div>
                  <Progress value={summary.percent} className="h-1.5" />
                  <p className="mt-1 text-xs text-slate-500">
                    {summary.done}/{summary.total} lessons · {summary.xpEarned}{" "}
                    XP · streak {summary.streak.current}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

const RANK_MEDAL = ["🥇", "🥈", "🥉"];

function LeaderboardSection() {
  const { data, loading } = useAPI<LeaderboardEntry[]>({
    url: "/progress/leaderboard",
  });

  const columns: ColumnDef<LeaderboardEntry, any>[] = [
    {
      id: "rank",
      header: "Rank",
      cell: ({ row }) => (
        <span className="font-semibold">
          {RANK_MEDAL[row.index] ?? `#${row.index + 1}`}
        </span>
      ),
    },
    { accessorKey: "name", header: "Name" },
    { accessorKey: "email", header: "Email", meta: { type: "email" } },
    {
      id: "level",
      header: "Level",
      cell: ({ row }) => (
        <Badge variant="outline">
          Lv {row.original.level} · {row.original.title}
        </Badge>
      ),
    },
    { accessorKey: "totalXp", header: "Total XP" },
    {
      id: "progress",
      header: "Progress",
      cell: ({ row }) => (
        <div className="w-36">
          <Progress value={row.original.percent} className="h-1.5" />
          <p className="mt-1 text-[10px] text-slate-500">
            {row.original.doneLessons}/{row.original.totalLessons} lessons (
            {row.original.percent}%)
          </p>
        </div>
      ),
    },
    { accessorKey: "totalSessions", header: "Sessions" },
  ];

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>🏆 Leaderboard</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-slate-500">
            সব learner-কে total XP অনুযায়ী rank করা হয়েছে।
          </p>
        </CardContent>
      </Card>
      <DataTable
        tableId="admin-leaderboard"
        columns={columns}
        data={data ?? []}
        loading={loading}
        emptyMessage="এখনো কোনো progress data নেই"
        enableBulkDelete={false}
        syncStateToUrl={false}
      />
    </>
  );
}

export function AdminScreen() {
  const {
    data: users,
    loading,
    refetch,
  } = useAPI<AdminUserRow[]>({ url: "/users" });
  const [editingUser, setEditingUser] = useState<AdminUserRow | null>(null);
  const [viewingUser, setViewingUser] = useState<AdminUserRow | null>(null);

  const columns: ColumnDef<AdminUserRow, any>[] = [
    { accessorKey: "name", header: "Name" },
    { accessorKey: "email", header: "Email", meta: { type: "email" } },
    {
      accessorKey: "role",
      header: "Role",
      cell: ({ row }) => (
        <Badge
          variant={row.original.role === "superadmin" ? "default" : "secondary"}
        >
          {row.original.role}
        </Badge>
      ),
    },
    {
      id: "background",
      header: "Background",
      cell: ({ row }) =>
        row.original.background
          ? `${row.original.yearsOfExperience ?? "?"} yrs — ${row.original.background}`
          : "—",
    },
    {
      id: "allowedTracks",
      header: "Course access",
      cell: ({ row }) => (
        <div className="flex flex-wrap gap-1">
          {row.original.allowedTracks.length === 0 ? (
            <Badge variant="secondary">None</Badge>
          ) : (
            row.original.allowedTracks.map((t) => (
              <Badge key={t} variant="outline">
                {t}
              </Badge>
            ))
          )}
        </div>
      ),
    },
    {
      accessorKey: "createdAt",
      header: "Joined",
      cell: ({ row }) =>
        row.original.createdAt
          ? new Date(row.original.createdAt).toLocaleDateString()
          : "—",
    },
  ];

  return (
    <AppShell>
      <div className="space-y-6">
        <LeaderboardSection />

        <Card>
          <CardHeader>
            <CardTitle>Superadmin — Users</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-500">
              প্রতিটা user কোন course access পাবে তা এখান থেকেই control করো (✏️
              icon), আর 👁️ icon দিয়ে তার progress stats দেখো।
            </p>
          </CardContent>
        </Card>

        <DataTable
          tableId="admin-users"
          columns={columns}
          data={users ?? []}
          loading={loading}
          emptyMessage="কোনো user নেই"
          rowActions={{
            show: { view: true, edit: true },
            onView: (row) => setViewingUser(row),
            onEdit: (row) => setEditingUser(row),
          }}
        />

        {editingUser && (
          <AccessEditDialog
            key={editingUser.id}
            user={editingUser}
            onClose={() => setEditingUser(null)}
            onSaved={refetch}
          />
        )}
        {viewingUser && (
          <UserStatsDialog
            key={viewingUser.id}
            user={viewingUser}
            onClose={() => setViewingUser(null)}
          />
        )}
      </div>
    </AppShell>
  );
}
