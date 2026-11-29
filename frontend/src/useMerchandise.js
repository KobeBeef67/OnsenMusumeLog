import { useEffect, useState } from "react";
import { characters } from "./catalog";
import { decodeMerchandise, encodeMerchandise, merchandiseKey } from "./merchandise";

export default function useMerchandise() {
  const [catalog, setCatalog] = useState(() => {
    try {
      const saved = localStorage.getItem(merchandiseKey);
      return { data: saved === null ? null : decodeMerchandise(saved, characters), error: "" };
    } catch {
      return { data: null, error: "The saved merchandise catalog could not be read. Upload a valid file to restore it." };
    }
  });

  useEffect(() => {
    if (!import.meta.env.DEV || catalog.data !== null || catalog.error) return;
    const controller = new AbortController();
    async function loadLocalCatalog() {
      try {
        const response = await fetch("/__local/merchandise.json", { signal: controller.signal });
        if (response.status === 404) return;
        if (!response.ok) throw new Error("The local merchandise file could not be read.");
        const data = decodeMerchandise(await response.text(), characters);
        setCatalog(current => current.data === null ? { data, error: "" } : current);
      } catch (error) {
        if (!controller.signal.aborted) {
          setCatalog(current => current.data === null ? { data: null, error: error.message } : current);
        }
      }
    }
    loadLocalCatalog();
    return () => controller.abort();
  }, [catalog.data, catalog.error]);

  function importCatalog(data) {
    localStorage.setItem(merchandiseKey, encodeMerchandise(data));
    setCatalog({ data, error: "" });
  }

  return { ...catalog, importCatalog };
}
