"use client";

import { useSiteConfig } from "../contexts/siteConfigContext";
import emailjs from "@emailjs/browser";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { getLocalStorage } from "../../utils/localstorage";

export default function FormModal({ isOpen, onClose }) {
  const config = useSiteConfig();
  const formRef = useRef();

  const [selectedEquipment, setSelectedEquipment] = useState("Solcelleanlegg");
  const [errorMessage, setErrorMessage] = useState("");

  const router = useRouter();

  const [loading, setLoading] = useState(false);

  const sendEmail = async (e) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);

    const formData = new FormData(formRef.current);
    const site = formData.get("site");
    const address = formData.get("user_address")?.trim();
    const name = formData.get("user_name")?.trim();
    const phone = formData.get("user_phone")?.trim();
    const email = formData.get("user_email")?.trim();
    const equipment = formData.get("user_equipment");
    const comment = formData.get("user_comment");

    if (!address || !name || !email || !phone || !equipment) {
      setErrorMessage("Alle felt må fylles ut!");
      setLoading(false);
      return;
    }

    const res = await fetch("/api/leads/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        site,
        user_address: address,
        user_name: name,
        user_phone: phone,
        user_email: email,
        user_equipment: equipment,
        user_comment: comment,
        gclid: formData.get("gclid"),
        fbclid: formData.get("fbclid"),
        oppref: formData.get("oppref"),
        utmCampaign: formData.get("utmCampaign"),
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      setErrorMessage(err.error || "Noe gikk galt. Prøv igjen.");
      setLoading(false);
      return;
    }

    if (!config?.soleklartLeadEmail) {
      emailjs.sendForm(
        process.env.NEXT_PUBLIC_SERVICE_ID,
        process.env.NEXT_PUBLIC_TEMPLATE_ID,
        formRef.current,
        process.env.NEXT_PUBLIC_PUBLIC_KEY,
      );
    }
    setErrorMessage("");
    setLoading(false);
    formRef.current.reset();
    onClose();
    router.push("/takk");
  };

  const equipmentChoice = [
    {
      label: "Solcelleanlegg",
      imageUrl: "/icon1.png",
    },
    {
      label: "Batteri",
      imageUrl: "/icon2.png",
    },
    {
      label: "Solcelleanlegg + Batteri",
      imageUrl: "/icon3.png",
    },
  ];

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center text-black"
      style={{ zIndex: 1000 }}
    >
      <div
        className="bg-white rounded-lg shadow-lg max-w-md w-full p-6 relative
                max-h-[90vh] overflow-y-auto"
      >
        <button
          className="absolute top-4 right-4 text-red-500 text-xl"
          onClick={onClose}
          disabled={loading}
        >
          ×
        </button>
        <h2 className="text-xl font-bold mb-4">
          {config?.modalTitle ||
            "Fyll ut dine detaljer for et uforpliktende tilbud på e-post."}
        </h2>
        <form ref={formRef} onSubmit={sendEmail} className="space-y-4">
          <input value={config?.site || ""} name="site" hidden readOnly />
          <div className="flex flex-row justify-between w-full gap-2">
            {equipmentChoice.map((choice) => {
              const isSelected = selectedEquipment === choice.label;

              return (
                <button
                  type="button"
                  key={choice.label}
                  onClick={() => setSelectedEquipment(choice.label)}
                  className={`p-2 rounded-lg shadow-xl w-full transition border-2
          ${
            isSelected
              ? "border-[#FFC25F] ring-2 ring-[#FFC25F]"
              : "border-transparent hover:border-gray-300"
          }`}
                >
                  <p className="font-medium">{choice.label}</p>
                  <img
                    src={choice.imageUrl}
                    className="mx-auto object-contain py-2"
                  />
                </button>
              );
            })}
          </div>

          <input
            type="hidden"
            name="user_equipment"
            value={selectedEquipment}
          />

          <div>
            <label className="block text-sm font-medium">Adresse*</label>
            <input
              type="text"
              name="user_address"
              placeholder="Adresse for installasjon"
              className="w-full border rounded-md px-3 py-2 bg-zinc-200"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Fullt Navn*</label>
            <input
              type="text"
              name="user_name"
              placeholder="Fornavn Etternavn"
              className="w-full border rounded-md px-3 py-2 bg-zinc-200"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Mobil*</label>
            <input
              type="text"
              name="user_phone"
              placeholder="Mobilnummer"
              className="w-full border rounded-md px-3 py-2 bg-zinc-200"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium">E-post*</label>
            <input
              type="email"
              name="user_email"
              placeholder="E-post adresse"
              className="w-full border rounded-md px-3 py-2 bg-zinc-200"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Kommentar</label>
            <textarea
              type="text"
              name="user_comment"
              placeholder="Kommentar"
              className="w-full border rounded-md px-3 py-2 bg-zinc-200"
            />
          </div>
          <div className="flex items-center space-x-2">
            <input type="checkbox" required className="h-4 w-4" />
            <p className="text-xs">
              Jeg godtar at informasjonen brukes kun til å sende tilbud på
              solcellepaneler via e-post og eventuelt kontakte meg på mobil.
            </p>
          </div>
          {errorMessage && (
            <p className="text-red-500 text-sm">{errorMessage}</p>
          )}
          <button
            type="submit"
            style={{ background: config.primaryGradient?.bg || "black" }}
            className="w-full text-white py-2 rounded-md font-bold border-2 border-yellow-950"
          >
            Jeg ønsker uforpliktende tilbud
          </button>
          <p className="text-sm">
            Få et estimat som gir deg en oversikt over årlige inntekter og
            tilgjengelig offentlig støtte. Investering i solcellepaneler har
            nylig blitt mye mer lønnsomt, noe som kan overraske deg positivt.
          </p>
          <input
            type="hidden"
            name="gclid"
            value={getLocalStorage("gclid") ?? ""}
          />
          <input
            type="hidden"
            name="fbclid"
            value={getLocalStorage("fbclid") ?? ""}
          />
          <input
            type="hidden"
            name="oppref"
            value={getLocalStorage("oppref") ?? ""}
          />
          <input
            type="hidden"
            name="utmCampaign"
            value={getLocalStorage("utmCampaign") ?? ""}
          />
        </form>
      </div>
    </div>
  );
}
