"use client";

import Link from "next/link";
import { useState } from "react";
import BulkWatermarkModal from "@/components/admin/BulkWatermarkModal";
import type { WatermarkOptions } from "@/components/admin/WatermarkControls";
import {
  btn,
  btnPrimary,
  Card,
  ConfirmDialog,
  input,
  PageHeader,
  State,
  Table,
  useLoad,
} from "@/components/admin/ui";
import { api, removeSchoolImages, thumb, type AdminSchool } from "@/lib/admin-api";
import DataActionsBar from "@/components/ui/DataActionsBar";

type Res = {
  data: AdminSchool[];
  meta: { total: number; page: number; pages: number; limit: number };
  archivedCount?: number;
};
type Next = "approved" | "suspended";

export default function Schools() {
  const [tab, setTab] = useState<"active" | "archived">("active");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [action, setAction] = useState<{ school: AdminSchool; to: Next } | null>(
    null,
  );
  const [msg, setMsg] = useState<string | null>(null);

  // Multi-selection state for schools matching mockup 1
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [chosenAction, setChosenAction] = useState<string>("approve");
  const [showWatermarkModal, setShowWatermarkModal] = useState(false);

  // Default list = every school except archived. The Archived tab shows only archived ones (with Restore). Nothing is deleted.
  const effective = tab === "archived" ? "archived" : status;
  const qs = new URLSearchParams({
    page: String(page),
    ...(q && { q }),
    ...(effective && { status: effective }),
  }).toString();
  const { data, error, loading, reload } = useLoad(
    () => api<Res>(`/admin/schools?${qs}`),
    [qs],
  );

  const schools = data?.data ?? [];

  async function run() {
    if (!action) return;
    const { school, to } = action;
    setAction(null);
    setMsg(null);
    try {
      await api(`/admin/schools/${school.id}/status`, "PATCH", { status: to });
      reload();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed");
    }
  }

  async function archive(s: AdminSchool, restore: boolean) {
    setMsg(null);
    try {
      await api(
        `/super-admin/schools/${s.id}/${restore ? "restore" : "archive"}`,
        "POST",
        {},
      );
      reload();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed");
    }
  }

  async function remove(s: AdminSchool) {
    if (
      !confirm(
        `Delete ${s.name} and its photos for good? This cannot be undone. (Archive keeps everything.)`,
      )
    )
      return;
    try {
      await api(`/admin/schools/${s.id}`, "DELETE");
      reload();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed");
    }
  }

  async function removeImageForSchool(s: AdminSchool) {
    if (
      !confirm(
        `Remove the cover image and photos for "${s.name}"?`,
      )
    )
      return;
    setMsg(null);
    try {
      await removeSchoolImages(s.id, "all", s.image);
      setMsg(`Removed image(s) for "${s.name}".`);
      reload();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed to remove image");
    }
  }

  // Selection toggle
  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === schools.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(schools.map((s) => s.id)));
    }
  };

  const handleBulkAction = async () => {
    if (selectedIds.size === 0) {
      setMsg("Please select at least one school.");
      return;
    }
    setMsg(null);
    try {
      const ids = Array.from(selectedIds);
      if (chosenAction === "approve" || chosenAction === "suspended") {
        await Promise.all(
          ids.map((id) => api(`/admin/schools/${id}/status`, "PATCH", { status: chosenAction }))
        );
        setMsg(`Updated ${ids.length} school(s) to ${chosenAction}.`);
      } else if (chosenAction === "approve_unverified") {
        await Promise.all(
          ids.map((id) => api(`/admin/schools/${id}/status`, "PATCH", { status: "approved", verified: false }))
        );
        setMsg(`Published ${ids.length} school(s) as Live but Not Verified.`);
      } else if (chosenAction === "mark_verified") {
        await Promise.all(
          ids.map((id) => api(`/admin/schools/${id}/status`, "PATCH", { verified: true }))
        );
        setMsg(`Marked ${ids.length} school(s) as Verified.`);
      } else if (chosenAction === "mark_unverified") {
        await Promise.all(
          ids.map((id) => api(`/admin/schools/${id}/status`, "PATCH", { verified: false }))
        );
        setMsg(`Marked ${ids.length} school(s) as Not Verified.`);
      } else if (chosenAction === "archive") {
        await Promise.all(
          ids.map((id) => api(`/admin/schools/${id}`, "DELETE"))
        );
        setMsg(`Archived ${ids.length} school(s).`);
      } else if (chosenAction === "restore") {
        await Promise.all(
          ids.map((id) => api(`/admin/schools/${id}/restore`, "POST"))
        );
        setMsg(`Restored ${ids.length} school(s).`);
      } else if (chosenAction === "remove_images") {
        if (!confirm(`Remove cover images and photos from ${ids.length} selected school(s)?`)) {
          return;
        }
        await Promise.all(ids.map((id) => removeSchoolImages(id, "all")));
        setMsg(`Removed images from ${ids.length} school(s).`);
      } else if (chosenAction === "watermark") {
        setShowWatermarkModal(true);
        return;
      }
      setSelectedIds(new Set());
      reload();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Bulk action failed");
    }
  };

  const applyWatermarkToSchools = async (opts: WatermarkOptions) => {
    const res = await api<{ count: number }>(
      "/admin/photos/bulk-watermark",
      "POST",
      {
        schoolIds: Array.from(selectedIds),
        style: opts.style,
        text: opts.text,
        opacity: opts.opacity,
        size: opts.size,
        color: opts.color,
      },
    );
    setMsg(`Successfully watermarked ${res.count} photo(s) across selected schools.`);
    setSelectedIds(new Set());
  };

  const toggleVerify = async (s: AdminSchool) => {
    setMsg(null);
    try {
      await api(`/admin/schools/${s.id}/status`, "PATCH", { verified: !s.verified });
      setMsg(`Updated verification status for ${s.name} to ${!s.verified ? "Verified" : "Not Verified"}.`);
      reload();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed to toggle verification");
    }
  };

  const changeStatus = async (s: AdminSchool, newStatus: string) => {
    setMsg(null);
    try {
      await api(`/admin/schools/${s.id}/status`, "PATCH", { status: newStatus });
      setMsg(`Updated ${s.name} status to ${newStatus}.`);
      reload();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed to change status");
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Schools"
        subtitle="Manage all schools, campuses, and profile records. Archived schools are hidden from the website and can be restored."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <DataActionsBar rows={schools} filename="gurukul_schools" title="Gurukul Schools Directory" onRefresh={reload} sqlScope="schools" />
            <Link
              className={`${btn} bg-blue-50 text-blue-700 hover:bg-blue-100 border-blue-200 font-semibold`}
              href="/super-admin/import"
            >
              📥 Import from file
            </Link>
            <Link className={btnPrimary} href="/super-admin/schools/new">
              + New school
            </Link>
          </div>
        }
      />

      <Card>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {(["active", "archived"] as const).map((t) => (
            <button
              key={t}
              onClick={() => {
                setTab(t);
                setPage(1);
                setSelectedIds(new Set());
              }}
              className={`rounded-lg px-3.5 py-2 text-sm font-semibold ${
                tab === t
                  ? "bg-(--ad-primary) text-white"
                  : "border border-(--ad-line) text-(--ad-muted)"
              }`}
            >
              {t === "active"
                ? `All Schools${data?.meta.total !== undefined ? ` (${data.meta.total})` : ""}`
                : `Archived${
                    data?.archivedCount !== undefined
                      ? ` (${data.archivedCount})`
                      : ""
                  }`}
            </button>
          ))}
          <input
            className={`${input} ml-auto max-w-xs`}
            placeholder="Search name or city"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
          {tab === "active" && (
            <select
              className={`${input} w-auto font-medium text-xs sm:text-sm`}
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All statuses</option>
              <option value="approved">Live (All)</option>
              <option value="live_unverified">Live (Not Verified)</option>
              <option value="live_verified">Live (Verified)</option>
              <option value="pending">Waiting for approval</option>
              <option value="draft">Draft</option>
              <option value="info_requested">Info requested</option>
              <option value="rejected">Rejected</option>
              <option value="suspended">Suspended</option>
            </select>
          )}
        </div>

        {/* Action bar matching Mockup 1 */}
        {tab === "active" && schools.length > 0 && (
          <div className="mb-3 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-2.5 text-sm">
            <label className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={selectedIds.size > 0 && selectedIds.size === schools.length}
                onChange={toggleSelectAll}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>Select all</span>
            </label>
            <span className="text-slate-300">|</span>
            <span className="font-semibold text-slate-700">Action:</span>
            <select
              className={`${input} w-auto bg-white text-xs font-medium`}
              value={chosenAction}
              onChange={(e) => setChosenAction(e.target.value)}
            >
              <option value="approve">Approve selected schools (Publish live as Verified)</option>
              <option value="approve_unverified">Publish live (Not Verified)</option>
              <option value="mark_verified">Mark selected as Verified</option>
              <option value="mark_unverified">Mark selected as Not Verified</option>
              <option value="suspended">Suspend selected schools</option>
              <option value="archive">Archive selected schools</option>
              <option value="restore">Restore selected schools</option>
              <option value="remove_images">Remove image(s) from selected schools</option>
              <option value="watermark">Add watermark to photos (Open Watermark Tool)</option>
            </select>
            <button
              type="button"
              onClick={handleBulkAction}
              disabled={selectedIds.size === 0}
              className={`${btn} bg-sky-600 text-white hover:bg-sky-700 border-sky-600 font-semibold px-4 disabled:opacity-50`}
            >
              Apply Action
            </button>
            <span className="text-xs text-slate-500 font-medium">
              {selectedIds.size} of {schools.length} selected
            </span>
            <span className="text-slate-300">|</span>
            <Link
              href="/super-admin/watermark"
              className="text-xs font-semibold text-sky-700 hover:text-sky-900 underline ml-auto"
            >
              Open Dedicated Watermark Studio →
            </Link>
          </div>
        )}

        {msg && (
          <div className="mb-3 rounded-lg bg-blue-50 p-3 text-sm text-blue-800 border border-blue-200" role="alert">
            {msg}
          </div>
        )}

        <State
          loading={loading && !data}
          error={error}
          empty={schools.length === 0}
        >
          <Table
            head={[
              "Select",
              "Image",
              "School",
              "Location",
              "Type",
              "Verified",
              "Status",
              "Actions",
            ]}
          >
            {schools.map((s) => {
              const isSelected = selectedIds.has(s.id);
              return (
                <tr
                  key={s.id}
                  className={isSelected ? "bg-blue-50/40" : undefined}
                >
                  <td className="px-3 py-2 w-8">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelect(s.id)}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                  </td>
                  <td className="px-3 py-2 w-28">
                    {s.image ? (
                      <div className="flex items-center gap-2">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={thumb(s.image, 120)}
                          alt={s.name}
                          className="h-10 w-14 rounded-lg object-cover border border-slate-200 bg-slate-100 shrink-0"
                        />
                        <button
                          type="button"
                          title="Remove image from this school"
                          onClick={() => removeImageForSchool(s)}
                          className="rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 transition cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">No image</span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <a
                      className="font-medium text-brand hover:underline"
                      href={`/schools/${s.slug}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {s.name}
                    </a>
                  </td>
                  <td className="px-3 py-2">
                    {s.city}, {s.state}
                  </td>
                  <td className="px-3 py-2">{s.type}</td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      onClick={() => toggleVerify(s)}
                      title={`Click to switch to ${s.verified ? "Not Verified" : "Verified"}`}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                        s.verified
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-300 hover:bg-emerald-100"
                          : "bg-amber-50 text-amber-700 border border-amber-300 hover:bg-amber-100"
                      }`}
                    >
                      {s.verified ? "✓ Verified" : "⏳ Not Verified"}
                    </button>
                  </td>
                  <td className="px-3 py-2">
                    <select
                      value={s.status || "approved"}
                      onChange={(e) => changeStatus(s, e.target.value)}
                      title="Change school publication status"
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer border ${
                        s.status === "approved"
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                          : s.status === "suspended"
                          ? "bg-rose-50 text-rose-800 border-rose-200"
                          : "bg-slate-50 text-slate-700 border-slate-200"
                      }`}
                    >
                      <option value="approved">Live (Approved)</option>
                      <option value="pending">Pending</option>
                      <option value="draft">Draft</option>
                      <option value="info_requested">Info Requested</option>
                      <option value="rejected">Rejected</option>
                      <option value="suspended">Suspended</option>
                    </select>
                  </td>
                  <td className="flex flex-wrap gap-1 px-3 py-2">
                    {tab === "archived" ? (
                      <button className={btn} onClick={() => archive(s, true)}>
                        Restore
                      </button>
                    ) : (
                      <>
                        <Link
                          className={btn}
                          href={`/super-admin/schools/${s.id}`}
                        >
                          Edit
                        </Link>
                        {s.image && (
                          <button
                            type="button"
                            className={`${btn} border-rose-200 text-rose-700 hover:bg-rose-50`}
                            onClick={() => removeImageForSchool(s)}
                          >
                            Remove image
                          </button>
                        )}
                        {s.status !== "approved" && (
                          <button
                            className={btn}
                            onClick={() => setAction({ school: s, to: "approved" })}
                          >
                            Publish
                          </button>
                        )}
                        {s.status === "approved" && (
                          <button
                            className={btn}
                            onClick={() =>
                              setAction({ school: s, to: "suspended" })
                            }
                          >
                            Unpublish
                          </button>
                        )}
                        <button className={btn} onClick={() => archive(s, false)}>
                          Archive
                        </button>
                      </>
                    )}
                    {tab === "archived" && (
                      <button className={btn} onClick={() => remove(s)}>
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </Table>
          <div className="mt-3 flex items-center justify-between text-sm text-slate-600">
            <span>{data?.meta?.total ?? 0} schools</span>
            <span className="flex gap-2">
              <button
                className={btn}
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </button>
              <button
                className={btn}
                disabled={page >= (data?.meta?.pages ?? 1)}
                onClick={() => setPage(page + 1)}
              >
                Next
              </button>
            </span>
          </div>
        </State>
      </Card>

      <ConfirmDialog
        open={action !== null}
        title={
          action
            ? `Set ${action.school.name} to ${
                action.to === "approved" ? "live" : "suspended"
              }?`
            : ""
        }
        message="This changes whether the school profile is visible to the public."
        onCancel={() => setAction(null)}
        onConfirm={run}
      />

      {/* Screen 3 Bulk Watermark Modal */}
      <BulkWatermarkModal
        open={showWatermarkModal}
        count={selectedIds.size}
        itemLabel="school(s)"
        onCancel={() => setShowWatermarkModal(false)}
        onApply={applyWatermarkToSchools}
      />
    </div>
  );
}
