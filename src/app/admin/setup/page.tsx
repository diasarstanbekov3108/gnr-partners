"use client";
import { useAdminLocale } from "../locale";
import { useEffect, useState, type FormEvent } from "react";

export default function SetupPage() {
  const { t } = useAdminLocale();
  const [available, setAvailable] = useState<boolean | null>(null), [password, setPassword] = useState(""), [confirm, setConfirm] = useState(""), [message, setMessage] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => { fetch("/api/admin/local-setup", { cache: "no-store" }).then(async r => setAvailable(r.ok && (await r.json()).available)).catch(() => setAvailable(false)); }, []);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (password !== confirm) { setMessage("Пароли не совпадают."); return; }
    setBusy(true); setMessage("");
    try { const response = await fetch("/api/admin/local-setup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) }); const result = await response.json(); if (!response.ok) throw new Error(result.error); setPassword(""); setConfirm(""); setAvailable(false); setMessage("Пароль сохранён. Теперь войдите в рабочую панель."); } catch (error) { setMessage(error instanceof Error ? error.message : "Не удалось сохранить пароль."); } finally { setBusy(false); }
  }
  return <main className="admin-shell"><section className="admin-login"><p className="eyebrow">GNR PARTNERS / НАСТРОЙКА</p><h1>{t("Создайте пароль")}</h1><p>{t("Для доступа разработчика: diasarstanbekov3108@gmail.com")}</p>{available && <form onSubmit={submit} style={{display:"grid",gap:12}}><label>{t("Пароль")}<input required type="password" minLength={12} maxLength={128} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} /></label><label>{t("Повторите пароль")}<input required type="password" minLength={12} maxLength={128} autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} /></label><button disabled={busy} className="button accent">{busy ? t("Сохраняем…") : t("Сохранить пароль")}</button></form>}{available === false && !message && <p>{t("Одноразовая настройка закрыта или недоступна.")}</p>}{message && <p role="status">{t(message)}</p>}<a href="/admin">{t("Перейти ко входу")}</a></section></main>;
}
