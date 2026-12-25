import { useEffect, useState } from "react";
import { api } from "../../api/client";

const classics = [
  { name: "Coffee Latte", description: "Espresso with silky steamed milk.", newPrice: 220, images: ["/img1.jpg"], types: ["Latte"] },
  { name: "Coffee Americano", description: "Rich espresso finished with hot water.", newPrice: 250, images: ["/img2.jpg"], types: ["Espresso"] },
  { name: "Macchiato", description: "Espresso topped with a little milk foam.", newPrice: 150, images: ["/img3.jpg"], types: ["Espresso"] },
  { name: "Coffee Mocha", description: "Espresso, chocolate and steamed milk.", newPrice: 200, images: ["/img4.jpg"], types: ["Chocolate"] },
  { name: "Cappuccino", description: "Espresso with steamed milk and a layer of foam.", newPrice: 250, images: ["/img5.jpg"], types: ["Espresso"] },
  { name: "Iced Coffee", description: "A refreshing chilled coffee.", newPrice: 120, images: ["/img6.jpg"], types: ["Iced"] },
  { name: "Chocolate Mocha", description: "Coffee with a rich chocolate finish.", newPrice: 220, images: ["/img7.jpg"], types: ["Chocolate"] },
  { name: "Vanilla Latte", description: "A smooth latte with vanilla.", newPrice: 210, images: ["/img8.jpg"], types: ["Latte"] },
];

export function useCoffeeCatalog() {
  const [coffees, setCoffees] = useState([]);
  const [status, setStatus] = useState("loading");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    api.get("/api/coffees", { signal: controller.signal }).then(({ data }) => {
      setCoffees(Array.isArray(data) ? data.filter((item) => item.available !== false) : []);
      setStatus("ready");
    }).catch(() => {
      if (!controller.signal.aborted) setStatus("error");
    });
    return () => controller.abort();
  }, [attempt]);
  return { coffees: status === "error" ? classics : coffees,
    status, sample: status === "error",
    retry: () => { setStatus("loading"); setAttempt((value) => value + 1); } };
}
