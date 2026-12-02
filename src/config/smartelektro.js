// eslint-disable-next-line import/no-anonymous-default-export
export default {
  title: "Smart Elektro Sol",

  site: "Smartelektrosol",

  legal: "Smart Elektro AS",

  solarLocation: "NO1",

  logo: "/smartelektro/logo.png",
  // Tilbudssiden: logoens blå + rolig bakgrunn. Resten følger standardtemaet.
  theme: {
    siteAccent: "#0067a6",
    offerSurface: "#f2f5f8",
  },

  favicon: "/smartelektro/favicon.ico",

  metaDesc:
    "Ta kontakt med oss for å høre hvordan våre solcelleløsninger kan hjelpe deg å redusere kostnader og få mest mulig ut av solenergi. Vi gir deg ærlige råd, skreddersydde løsninger og følger deg hele veien mot en mer bærekraftig energihverdag",

  primary: "#FFC069",
  secondary: "#D3A45E",

  primaryGradient: {
    bg: "linear-gradient(90deg, #FF9D00 23%, #FFD05A 92%)",
    textColor: "black",
  },

  // Lastebillading (bedriftslading, /lading): menypunkt og seksjon på forsiden.
  // Bare Smart Elektro Sol har ladesiden (eksklusivt blant partnerne ut 2027).
  lading: true,

  // Leads varsles bare med Soleklart-e-posten fra /api/leads/create (SMTP),
  // ikke i tillegg via EmailJS. Gjelder tilbudsskjemaet og skjemaet i
  // solkartet. Uten dette får installatøren to e-poster per innsending.
  soleklartLeadEmail: true,

  // Området vises i toppfeltet, i hero og i seksjonen om lokal installatør.
  region: "Oslo, Lillestrøm og omegn",

  // Hero-tekstene er fellestekst og ligger i src/app/[site]/page.js.
  // Her settes bare bildet.
  hero: {
    background: "/smartelektro/heroImage.png",
  },

  // Tre punkter i stripen rett under hero.
  trust: [
    ["Trygt fra start til slutt", "Rådgivning, installasjon og oppfølging"],
    ["Lokale folk. Lokal kunnskap.", "Oslo, Lillestrøm og omegn"],
    ["Et solid elektrofirma", "Over 80 ansatte i Smart Elektro"],
  ],

  about: {
    header: "Smart Elektro Sol",

    title: "Folk i nærheten. Fagfolk du kan stole på.",

    // Vises som stempel på bildet. Utelat feltet for å skjule stempelet.
    since: "2017",

    image: "/smartelektro/omOssHero.png",

    subHeader:
      "Gjennom oss som din lokale totalentreprenør for solcellepaneler, får du samme kompetanse som de store aktørene – men til en lavere pris.",

    p1: "Smart Elektro er en ledende elektroentreprenør med over 80 ansatte som leverer komplette løsninger innen næring, industri og service i Oslo og Viken. Vi følger kundene hele veien – fra planlegging til ferdig anlegg og er med deg i etterkant – trygt, effektivt og riktig første gang.",

    p2: "Siden 2017 har Smart Elektro levert ulike solcelleinstallasjoner og hatt et tydelig fokus på sol som en alternativ og energikilde for våre kunder. Satsingen springer ut fra vår forretningsidé, etablert sammen med selskapet i 2002, som handler om å være innovative og bidra til energieffektivisering, ca. 50% av våre omsetning kommer fra ulike områder innenfor energiomstilling. Gjennom mange år med erfaring har vi utviklet gode og effektive rutiner som gjør oss konkurransedyktige både på pris og kvalitet.",

    p3: "Kort sagt: Vi finner det som faktisk passer deg. Ikke det som er dyrt, ikke det som er standard – men det som gir deg mest igjen for pengene. Du får et anlegg som er tilpasset boligen din, bygget på kvalitet og valgt med hensikt, slik at investeringen din blir så lønnsom og problemfri som mulig.",

    image2: "/smartelektro/omOssBilde.png",

    p4: "Vi er stolte av grundig håndverk og kjenner lokale forhold, klima og forskrifter ut og inn. Dermed monterer vi solpaneler med høy presisjon og kvalitet, slik at anlegget ditt kan stå i flere tiår. Med oss på laget får du dessuten personlig oppfølging – år etter år. Solmarkedet kan svinge, og bedrifter som kun driver med solceller risikerer å gå konkurs over tid. Vi, derimot, er et solid elektro-firma med flere bein å stå på. Det betyr at du kan stole på at vi fortsatt er her, dersom noe skulle skje med anlegget ditt.",
  },

  advantage: {
    heroImage: "/smartelektro/fordelBilde.png",
    image: "/smartelektro/bilBilde.png",
  },

  // header er den geografiske overteksten. header2/header3 er fellestekst
  // og ligger i src/components/design/Sections.js.
  solar: { header: "SOLCELLER LILLESTRØM OG STOR-OSLO" },

  footer: {
    phone: "+47 458 71 718",
    tagline: "Solenergi. Gjort ordentlig.\nFra ditt lokale elektrofirma.",
    email: "asbjorn.roed@smartelektro.no",
    organizationNumber: "915204007",
    address: "Karihaugveien 89, 1086 Oslo",
  },

  consentifyPublicToken: "1b58bef7-6616-4f61-8b44-57ab7e35516c",
};
