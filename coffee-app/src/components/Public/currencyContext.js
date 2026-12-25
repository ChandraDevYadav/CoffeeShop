import { createContext, useContext } from "react";

export const CurrencyContext = createContext("inr");
export const usePrice = () => {
  const currency = useContext(CurrencyContext);
  return (value, override) => new Intl.NumberFormat(undefined, {
    style: "currency", currency: override || currency, currencyDisplay: "code",
  }).format(value);
};
