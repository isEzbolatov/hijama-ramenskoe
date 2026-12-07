"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { Dispatch, FormEvent, SetStateAction, useState } from "react";
import { ServiceThumb } from "@/components/booking/ServicePicker";
import { serviceInputSchema, serviceUpdateSchema } from "@/lib/validation";
import { adminFetchJson } from "./admin-api";
import type { AdminServiceItem } from "./admin-types";

interface ServiceDraft {
  title: string;
  durationMinutes: string;
  sortOrder: string;
  description: string;
}

const EMPTY_DRAFT: ServiceDraft = { title: "", durationMinutes: "60", sortOrder: "0", description: "" };

function ServiceFields({ form, setForm }: { form: ServiceDraft; setForm: Dispatch<SetStateAction<ServiceDraft>> }) {
  return (
    <>
      <input
        type="text"
        aria-label="Название направления"
        maxLength={100}
        placeholder="Название (например, Хиджама, Массаж или Фитобочка)"
        value={form.title}
        onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
        className="min-h-[42px] w-full rounded-2xl border border-[#26310E]/14 bg-[#F4F5EE] px-3.5 text-xs font-semibold text-[#1F2612] placeholder:text-[#555C44] focus:border-[#334014] focus:bg-white focus:outline-none"
      />
      <div className="grid grid-cols-2 gap-2.5">
        <label className="text-xs font-medium text-[#4E553D]">
          Длительность (мин, 10–240)
          <input
            type="number"
            min={10}
            max={240}
            value={form.durationMinutes}
            onChange={(e) => setForm((f) => ({ ...f, durationMinutes: e.target.value }))}
            className="mt-1 min-h-[40px] w-full rounded-2xl border border-[#26310E]/14 bg-[#F4F5EE] px-3 text-xs font-semibold text-[#1F2612] focus:border-[#334014] focus:bg-white focus:outline-none"
          />
        </label>
        <label className="text-xs font-medium text-[#4E553D]">
          Порядок в списке
          <input
            type="number"
            min={0}
            max={1000}
            value={form.sortOrder}
            onChange={(e) => setForm((f) => ({ ...f, sortOrder: e.target.value }))}
            className="mt-1 min-h-[40px] w-full rounded-2xl border border-[#26310E]/14 bg-[#F4F5EE] px-3 text-xs font-semibold text-[#1F2612] focus:border-[#334014] focus:bg-white focus:outline-none"
          />
        </label>
      </div>
      <textarea
        rows={2}
        aria-label="Описание направления"
        maxLength={300}
        placeholder="Краткое описание для клиента (необязательно)"
        value={form.description}
        onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
        className="w-full rounded-2xl border border-[#26310E]/14 bg-[#F4F5EE] px-3.5 py-2.5 text-xs text-[#1F2612] placeholder:text-[#555C44] focus:border-[#334014] focus:bg-white focus:outline-none"
      />
    </>
  );
}

export function ServicesTab() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [newForm, setNewForm] = useState<ServiceDraft>(EMPTY_DRAFT);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<ServiceDraft>(EMPTY_DRAFT);
  const [createError, setCreateError] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [pendingIds, setPendingIds] = useState<Record<string, boolean>>({});
  const onUnauth = () => router.push("/admin/login");

  const servicesQuery = useQuery({
    queryKey: ["admin-services"],
    queryFn: () => adminFetchJson<{ services: AdminServiceItem[] }>("/api/admin/services", undefined, onUnauth)
  });

  const createMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      adminFetchJson<AdminServiceItem>("/api/admin/services", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }, onUnauth),
    onSuccess: () => {
      setCreateError(null);
      setNewForm(EMPTY_DRAFT);
      queryClient.invalidateQueries({ queryKey: ["admin-services"] });
    },
    onError: (err: Error) => setCreateError(err.message)
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Record<string, unknown> }) =>
      adminFetchJson<AdminServiceItem>(`/api/admin/services/${encodeURIComponent(id)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }, onUnauth),
    onMutate: ({ id }) => {
      setListError(null);
      setPendingIds((prev) => ({ ...prev, [id]: true }));
    },
    onSuccess: (_data, vars) => {
      if (editingId === vars.id) setEditingId(null);
      queryClient.invalidateQueries({ queryKey: ["admin-services"] });
    },
    onError: (err: Error) => setListError(err.message),
    onSettled: (_d, _e, vars) => {
      setPendingIds((prev) => {
        const next = { ...prev };
        delete next[vars.id];
        return next;
      });
    }
  });

  function handleCreate(e: FormEvent) {
    e.preventDefault();
    setCreateError(null);
    const parsed = serviceInputSchema.safeParse({
      title: newForm.title,
      description: newForm.description,
      durationMinutes: Number(newForm.durationMinutes),
      sortOrder: Number(newForm.sortOrder),
      isActive: true
    });
    if (!parsed.success) return setCreateError(parsed.error.issues[0]?.message ?? "Проверьте поля процедуры");
    createMutation.mutate(parsed.data);
  }

  function startEdit(s: AdminServiceItem) {
    setListError(null);
    setEditingId(s.id);
    setEditForm({ title: s.title, durationMinutes: String(s.durationMinutes), sortOrder: String(s.sortOrder), description: s.description });
  }

  function handleSaveEdit(id: string) {
    setListError(null);
    const parsed = serviceUpdateSchema.safeParse({
      title: editForm.title,
      description: editForm.description,
      durationMinutes: Number(editForm.durationMinutes),
      sortOrder: Number(editForm.sortOrder)
    });
    if (!parsed.success) return setListError(parsed.error.issues[0]?.message ?? "Проверьте поля процедуры");
    updateMutation.mutate({ id, payload: parsed.data });
  }

  const services = servicesQuery.data?.services ?? [];

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[1.15fr_0.85fr]">
      <section className="space-y-2.5">
        {listError && <p role="alert" className="rounded-2xl border border-[#F0C8C1] bg-[#FCEEEC] px-4 py-2.5 text-xs font-semibold text-[#8E291C]">{listError}</p>}
        {servicesQuery.isLoading && <div className="h-28 animate-pulse rounded-[24px] bg-white/80" />}
        {servicesQuery.isError && <p className="text-xs font-semibold text-[#8E291C]">{servicesQuery.error.message}</p>}
        {services.map((s) => {
          const isPending = Boolean(pendingIds[s.id]);
          return (
            <article key={s.id} className="space-y-3 rounded-[24px] border border-[#26310E]/10 bg-white p-4 shadow-[0_12px_26px_-20px_rgba(31,38,18,0.18)]">
              {editingId === s.id ? (
                <div className="space-y-2.5">
                  <ServiceFields form={editForm} setForm={setEditForm} />
                  <div className="flex gap-2">
                    <button type="button" disabled={isPending} onClick={() => handleSaveEdit(s.id)} className="min-h-[40px] cursor-pointer rounded-full bg-[#334014] px-4 text-xs font-semibold text-white disabled:opacity-50">Сохранить</button>
                    <button type="button" onClick={() => setEditingId(null)} className="min-h-[40px] cursor-pointer rounded-full border border-[#26310E]/12 bg-[#F4F5EE] px-4 text-xs font-semibold text-[#1F2612]">Отмена</button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <ServiceThumb title={s.title} className="h-12 w-12 rounded-[14px]" />
                      <div className="min-w-0">
                        <h3 className="truncate text-[15px] font-semibold text-[#1F2612]">{s.title}</h3>
                        <p className="mt-0.5 text-xs font-medium text-[#4E553D] tabular-nums">{s.durationMinutes} мин · порядок {s.sortOrder}</p>
                      </div>
                    </div>
                    <span className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${s.isActive ? "border-[#CFE0A8] bg-[#EAF1D6] text-[#2E3E10]" : "border-[#26310E]/12 bg-[#EAECE0] text-[#474E37]"}`}>
                      {s.isActive ? "Активна" : "Скрыта"}
                    </span>
                  </div>
                  {s.description && <p className="text-xs leading-relaxed text-[#4E553D]">{s.description}</p>}
                  <div className="flex gap-2">
                    <button type="button" disabled={isPending} onClick={() => startEdit(s)} className="min-h-[38px] cursor-pointer rounded-full border border-[#26310E]/12 bg-[#F4F5EE] px-4 text-xs font-semibold text-[#1F2612] transition hover:bg-[#EAECE0] disabled:opacity-50">Редактировать</button>
                    <button type="button" disabled={isPending} onClick={() => updateMutation.mutate({ id: s.id, payload: { isActive: !s.isActive } })} className="min-h-[38px] cursor-pointer rounded-full border border-[#26310E]/12 bg-white px-4 text-xs font-semibold text-[#36401E] transition hover:bg-[#F4F5EE] disabled:opacity-50">{s.isActive ? "Скрыть" : "Показать"}</button>
                  </div>
                </>
              )}
            </article>
          );
        })}
      </section>

      <form onSubmit={handleCreate} className="space-y-3 rounded-[26px] border border-[#26310E]/10 bg-white p-5 shadow-[0_14px_30px_-22px_rgba(31,38,18,0.18)]">
        <h2 className="text-[15px] font-semibold text-[#1F2612]">Добавить направление</h2>
        <ServiceFields form={newForm} setForm={setNewForm} />
        {createError && <p role="alert" className="text-xs font-semibold text-[#8E291C]">{createError}</p>}
        <button
          type="submit"
          disabled={createMutation.isPending}
          className="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#334014] px-5 text-xs font-semibold text-white transition hover:bg-[#26310E] disabled:opacity-50"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          {createMutation.isPending ? "Добавление..." : "Добавить направление"}
        </button>
      </form>
    </div>
  );
}
