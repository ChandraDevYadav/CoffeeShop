import { useEffect, useState } from "react";
import { api } from "../../api/client";
import { CurrencyContext } from "./currencyContext";

export const CurrencyProvider = ({ children }) => {
  const [currency, setCurrency] = useState("inr");
  useEffect(() => {
    const controller = new AbortController();
    api.get("/api/payments/config", { signal: controller.signal }).then(({ data }) => setCurrency(data.currency))
      .catch(() => {});
    return () => controller.abort();
  }, []);
  return <CurrencyContext.Provider value={currency}>{children}</CurrencyContext.Provider>;
};
