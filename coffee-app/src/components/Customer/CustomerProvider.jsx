import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../../api/client";
import { CustomerContext } from "./customerContext";

const guestKey = "sip-favorite-coffees";
const compareKey = "sip-compare-coffees";
const readIds = key => {
  try { const ids = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(ids) ? [...new Set(ids.filter(id => typeof id === "string" && /^[a-f\d]{24}$/i.test(id)))] : [];
  } catch { return []; }
};
const saveIds = (key, ids) => { try { localStorage.setItem(key, JSON.stringify(ids)); } catch { /* Storage unavailable */ } };

export default function CustomerProvider({ children }) {
  const [session, setSession] = useState(() => sessionStorage.getItem("authToken") || "");
  const [favorites, setFavorites] = useState(() => readIds(guestKey));
  const [compare, setCompare] = useState(() => readIds(compareKey).slice(0, 4));
  const [overview, setOverview] = useState(null);
  const [notice, setNotice] = useState("");
  const busy = useRef(false);
  useEffect(() => {
    const sync = () => setSession(sessionStorage.getItem("authToken") || "");
    window.addEventListener("session-updated", sync);
    return () => window.removeEventListener("session-updated", sync);
  }, []);
  const refresh = useCallback(async () => {
    if (!session) return;
    try {
      const { data } = await api.get("/api/customer/overview");
      setOverview(data); setFavorites(data.favorites || []);
    } catch { /* Keep the last successful overview */ }
  }, [session]);
  useEffect(() => {
    let active = true;
    setOverview(null);
    if (!session) { setFavorites(readIds(guestKey)); return; }
    const load = async () => {
      const guest = readIds(guestKey);
      try {
        for (const id of guest) {
          try { await api.put(`/api/customer/favorites/${id}`); } catch (error) {
            if (error.response?.status !== 404) throw error;
          }
        }
        if (!active) return;
        saveIds(guestKey, []);
        await refresh();
      } catch { if (active) setNotice("Unable to sync favorites. Please try again."); }
    };
    load();
    const timer = window.setInterval(refresh, 60000);
    return () => { active = false; window.clearInterval(timer); };
  }, [session, refresh]);

  const toggleFavorite = async id => {
    if (busy.current) return;
    setNotice("");
    const exists = favorites.includes(id);
    if (!session) {
      const next = exists ? favorites.filter(value => value !== id) : [...favorites, id];
      setFavorites(next); saveIds(guestKey, next); return;
    }
    busy.current = true;
    try {
      const { data } = await api[exists ? "delete" : "put"](`/api/customer/favorites/${id}`);
      setFavorites(data.favorites);
    } catch (error) { setNotice(error.response?.data?.message || "Unable to update favorites."); }
    finally { busy.current = false; }
  };
  const toggleCompare = id => {
    if (!compare.includes(id) && compare.length >= 4) { setNotice("Compare up to four coffees at a time."); return; }
    setNotice("");
    const next = compare.includes(id) ? compare.filter(value => value !== id) : [...compare, id];
    setCompare(next); saveIds(compareKey, next);
  };
  const markRead = async () => {
    try { await api.patch("/api/customer/notifications/read"); await refresh(); }
    catch { setNotice("Unable to mark notifications read."); }
  };
  const clearCompare = () => { setCompare([]); saveIds(compareKey, []); };
  return <CustomerContext.Provider value={{ signedIn: !!session, favorites, toggleFavorite, compare, toggleCompare, clearCompare,
    overview, refresh, markRead, notice, dismissNotice: () => setNotice("") }}>
    {children}
    {notice && <div className="customer-notice" role="status">{notice}<button type="button" aria-label="Dismiss message" onClick={() => setNotice("")}>×</button></div>}
  </CustomerContext.Provider>;
}
