"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getLocalStorage } from "../../../../utils/localstorage";

// Kalkulatoren (pvdepot) er en egen app som vises i iframe, som Solkartet.
const APP_URL = process.env.NEXT_PUBLIC_PVDEPOT_URL || "https://pvdepot.vercel.app";
const APP_ORIGIN = new URL(APP_URL).origin;

export default function LadingClient({ site }) {
  const router = useRouter();
  const frame = useRef(null);
  const [query, setQuery] = useState(null);

  useEffect(() => {
    const gclid = getLocalStorage("gclid") ?? "";
    const fbclid = getLocalStorage("fbclid") ?? "";
    const oppref = getLocalStorage("oppref") ?? "";
    const utm = getLocalStorage("utmCampaign") ?? "";
    const params = new URLSearchParams({
      site,
      ...(gclid && { gclid }),
      ...(fbclid && { fbclid }),
      ...(oppref && { oppref }),
      ...(utm && { utm_campaign: utm }),
    });
    setQuery(params.toString());
  }, [site]);

  useEffect(() => {
    function onMessage(event) {
      if (event.origin !== APP_ORIGIN) return;
      const data = event.data;
      if (!data || data.source !== "pvdepot") return;

      // Appen ber oss lagre leadet. Vi sender det fra kundens nettleser til
      // vår egen /api/leads/create, som sol-skjemaene. Kall fra pvdepot-
      // serveren stoppes av Vercel-brannmuren (Security Checkpoint, 429).
      if (data.type === "submit-lead" && data.requestId && data.payload) {
        const reply = (ok, error) =>
          event.source?.postMessage(
            { source: "pvwebsites", type: "lead-result", requestId: data.requestId, ok, error },
            APP_ORIGIN,
          );
        fetch("/api/leads/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...data.payload, site }),
        })
          .then(async (res) => {
            if (res.ok) return reply(true);
            const body = await res.json().catch(() => ({}));
            reply(false, body.error === "Missing required fields"
              ? "Fyll ut alle feltene."
              : "Vi fikk ikke lagret henvendelsen. Prøv igjen, eller ring oss.");
          })
          .catch(() => reply(false, "Vi fikk ikke lagret henvendelsen. Prøv igjen, eller ring oss."));
        return;
      }

      // Leadet er lagret. /takk teller konverteringen via Consentify,
      // akkurat som for vanlige leads.
      if (data.type === "lead") {
        router.push("/takk");
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [router, site]);

  return (
    // Appen fyller skjermen under menyen og scroller selv, som Solkartet.
    // 3D-verdenen ligger fast bak innholdet inne i appen.
    <div style={{ background: "#e4e7f3" }} className="h-[calc(100dvh-125px)] min-h-[560px]">
      {query !== null && (
        <iframe
          ref={frame}
          src={`${APP_URL}/?${query}`}
          title="Kalkulator for lading av tunge kjøretøy"
          width="100%"
          className="h-full"
          style={{ border: 0, display: "block" }}
          allow="fullscreen"
        />
      )}
    </div>
  );
}
