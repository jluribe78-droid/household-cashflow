export const trmSource = "https://www.datos.gov.co/Econom-a-y-Finanzas/Tasa-de-Cambio-Representativa-del-Mercado-TRM/32sa-8pi3";
const endpoint = "https://www.datos.gov.co/resource/32sa-8pi3.json";
const colombiaDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Bogota", year: "numeric", month: "2-digit", day: "2-digit" });

export const trmDay = (date = new Date()) => colombiaDate.format(date);

export async function getReferenceRate(day) {
  const url = new URL(endpoint);
  url.searchParams.set("$where", "vigenciadesde <= '" + day + "T00:00:00'");
  url.searchParams.set("$order", "vigenciadesde DESC");
  url.searchParams.set("$limit", "1");
  const response = await fetch(url, { cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw Error("Reference rate unavailable");
  const [entry] = await response.json();
  const rate = Number(entry?.valor);
  const from = entry?.vigenciadesde?.slice(0, 10);
  const through = entry?.vigenciahasta?.slice(0, 10);
  if (entry?.unidad !== "COP" || !Number.isFinite(rate) || rate <= 0 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(through) ||
      from > day || through < from) throw Error("Invalid reference rate");
  return { rate, from, through };
}
