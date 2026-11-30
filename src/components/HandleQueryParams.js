"use client";

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { setLocalStorage } from "../../utils/localstorage";

/**
 * Tar vare på klikk-ID-en fra annonsen besøkende kom fra, så skjemaene kan
 * sende den med leadet og dashbordet kan vise riktig kilde:
 *   gclid  → Google Ads
 *   fbclid → Meta (Facebook/Instagram)
 *   oppref → OpenAI (ChatGPT-annonser)
 * Bare den siste annonsen teller: en ny klikk-ID fjerner de andre.
 */
const CLICK_IDS = ["gclid", "fbclid", "oppref"];

export default function HandleQueryParams() {
  const searchParams = useSearchParams();

  useEffect(() => {
    for (const key of CLICK_IDS) {
      const value = searchParams.get(key);
      if (!value) continue;
      setLocalStorage(key, value);
      for (const other of CLICK_IDS) {
        if (other !== key) {
          try {
            localStorage.removeItem(other);
          } catch {}
        }
      }
      break;
    }

    const utmCampaign = searchParams.get("utm_campaign");
    if (utmCampaign) {
      setLocalStorage("utmCampaign", utmCampaign);
    }
  }, [searchParams]);

  return null;
}
