"use client";
import { useAdminLocale } from "./locale";
import { useState } from "react";

type Item = { id?: string; title: string; city: string; district: string | null; status: string };
const names: Record<string, string> = { available: "Свободна", reserved: "Бронь", rented: "Сдана", archived: "Архив", prospect: "Новый объект", agreed: "Согласована", shoot_scheduled: "Съёмка назначена", preparing: "Подготовка", viewing: "Показ", sold: "Продана" };

export default function PropertyList<T extends Item>({ items, token, onEdit, onChanged }: { items: T[]; token: string; onEdit: (item: T) => void; onChanged: () => Promise<void> }) {
  const { t, locale } = useAdminLocale();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [pending, setPending] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const shown = items.filter(item => (filter === "all" ? item.status !== "archived" : item.status === filter) && `${item.title} ${item.district || ""} ${item.city}`.toLowerCase().includes(query.toLowerCase()));
  async function change(item: T) {
    if (!item.id) return;
    const restoring = item.status === "archived";
    const question = restoring ? (locale === "tr" ? `«${item.title}» müsait olarak geri yüklensin mi? Daire sitede yeniden görünür.` : locale === "en" ? `Restore “${item.title}” as available? It will appear on the website again.` : `Восстановить «${item.title}» со статусом «Свободна»? Объект снова появится на сайте.`) : (locale === "tr" ? `«${item.title}» arşive taşınsın mı? Daire siteden gizlenir ve daha sonra geri yüklenebilir.` : locale === "en" ? `Archive “${item.title}”? It will be hidden from the website and can be restored later.` : `Перенести «${item.title}» в архив? Объект исчезнет с сайта, но его можно будет восстановить.`);
    if (!window.confirm(question)) return;
    setPending(item.id); setNotice("");
    try {
      const response = await fetch("/api/admin/properties/status", { method: "PATCH", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ id: item.id, action: restoring ? "restore" : "archive" }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Не удалось изменить статус.");
      await onChanged();
      setNotice(restoring ? t("Квартира восстановлена со статусом «Свободна».") : t("Квартира перенесена в архив."));
    } catch (error) { setNotice(error instanceof Error ? error.message : t("Не удалось изменить статус.")); } finally { setPending(null); }
  }
  return <><div className="admin-filters"><input aria-label={t("Поиск квартир")} placeholder={t("Поиск по названию или району")} value={query} onChange={e => setQuery(e.target.value)} /><select aria-label={t("Фильтр по статусу")} value={filter} onChange={e => setFilter(e.target.value)}><option value="all">{t("Все активные")}</option><option value="available">{t("Свободна")}</option><option value="reserved">{t("Бронь")}</option><option value="rented">{t("Сдана")}</option><option value="archived">{t("Архив")}</option></select></div>{notice && <p role="status">{t(notice)}</p>}<div className="admin-properties">{shown.map(item => <article className="property-list-card" key={item.id}><button className="property-list-open" type="button" onClick={() => onEdit(item)}><b>{item.title}</b><small>{item.district || item.city}</small><span className={`status-badge status-${item.status}`}>{t(names[item.status] || item.status)}</span></button><button className="property-list-action" type="button" disabled={pending !== null} onClick={() => void change(item)}>{pending === item.id ? t("Сохраняем…") : item.status === "archived" ? t("Восстановить") : t("В архив")}</button></article>)}{!shown.length && <p>{filter === "archived" ? t("В архиве пока нет квартир.") : t("Квартиры не найдены.")}</p>}</div></>;
}
