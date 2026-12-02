"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSiteConfig } from "../../../contexts/siteConfigContext";
import { getLocalStorage } from "../../../../utils/localstorage";

const MAP_URL = "https://pvmap.vercel.app";
const MAP_ORIGIN = new URL(MAP_URL).origin;

export default function SolkartClient({ site }) {
  const router = useRouter();
  const config = useSiteConfig() || {};
  // Nettsteder med soleklartLeadEmail lagrer leadet fra solkartet her, via
  // /api/leads/create, som sender én e-post. Uten flagget lagrer pvmap selv
  // og sender via EmailJS, som før.
  const viaSite = Boolean(config.soleklartLeadEmail);
  const [query, setQuery] = useState(null);

  useEffect(() => {
    const gclid = getLocalStorage("gclid") ?? "";
    const fbclid = getLocalStorage("fbclid") ?? "";
    const utm = getLocalStorage("utmCampaign") ?? "";

    const params = new URLSearchParams({
      site,
      ...(gclid && { gclid }),
      ...(fbclid && { fbclid }),
      ...(utm && { utm_campaign: utm }),
      ...(viaSite && { leads: "parent" }),
    });

    setQuery(params.toString());
  }, [site, viaSite]);

  useEffect(() => {
    if (!viaSite) return;

    function onMessage(event) {
      if (event.origin !== MAP_ORIGIN) return;
      const data = event.data;
      if (!data || data.source !== "pvmap" || data.type !== "submit-lead") return;
      if (!data.requestId || !data.payload) return;

      const reply = (ok, error) =>
        event.source?.postMessage(
          { source: "pvwebsites", type: "lead-result", requestId: data.requestId, ok, error },
          MAP_ORIGIN,
        );

      // Samme kilde-sporing som tilbudsskjemaet. Klikk-ID-ene ligger på
      // nettsiden; pvmap får bare noen av dem i URL-en.
      const tracking = Object.fromEntries(
        ["gclid", "fbclid", "oppref", "utmCampaign"]
          .map((key) => [key, getLocalStorage(key)])
          .filter(([, value]) => value),
      );

      fetch("/api/leads/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data.payload, ...tracking, site, lead_type: "sol" }),
      })
        .then(async (res) => {
          if (res.ok) {
            reply(true);
            router.push("/takk");
            return;
          }
          const body = await res.json().catch(() => ({}));
          reply(
            false,
            body.error === "Missing required fields"
              ? "Fyll ut alle feltene."
              : "Vi fikk ikke lagret henvendelsen. Prøv igjen, eller ring oss.",
          );
        })
        .catch(() => reply(false, "Vi fikk ikke lagret henvendelsen. Prøv igjen, eller ring oss."));
    }

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [router, site, viaSite]);

  return (
    <div style={{ backgroundColor: "#1E1E1E" }} className="h-full">
      {query !== null && (
        <iframe
          src={`${MAP_URL}/?${query}`}
          className="h-full lg:!pb-0"
          width="100%"
        />
      )}
    </div>
  );
}
