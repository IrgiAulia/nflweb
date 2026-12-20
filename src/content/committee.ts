type CommitteeMember = {
  name: string;
  photo?: string;
  role?: string;
};

type CommitteeGroup = {
  slug: string;
  name: string;
  members: CommitteeMember[];
};

export const committeeGroups: CommitteeGroup[] = [
  {
    slug: 'ph',
    name: 'Pengurus Harian',
    members: [
      { name: 'Gilang', photo: '/panitia/ph/gilang-satya.webp', role: 'Koordinator Umum' },
      { name: 'Alif', photo: '/panitia/ph/alif.webp', role: 'Wakil Koordinator Umum' },
      { name: 'Zahra', photo: '/panitia/ph/zahra.webp', role: 'Sekretaris I' },
      { name: 'Fida', photo: '/panitia/ph/fida.webp', role: 'Sekretaris II' },
      { name: 'Wella', photo: '/panitia/ph/wella.webp', role: 'Bendahara I' },
      { name: 'Nadhilah', photo: '/panitia/ph/nadhilah.webp', role: 'Bendahara II' },
    ],
  },
  {
    slug: 'acara',
    name: 'Acara',
    members: [
      { name: 'Alvin', photo: '/panitia/acara/alvin.webp' },
      { name: 'Arul', photo: '/panitia/acara/arul.webp' },
      { name: 'Calista', photo: '/panitia/acara/calista.webp' },
      { name: 'Faiz', photo: '/panitia/acara/faiz.webp' },
      { name: 'Nayla', photo: '/panitia/acara/nayla.webp' },
      { name: 'Faraz', photo: '/panitia/acara/faraz.webp' },
      { name: 'Aji', photo: '/panitia/acara/aji.webp' },
      { name: 'Kendra', photo: '/panitia/acara/kendra.webp' },
      { name: 'Aik', photo: '/panitia/acara/aik.webp' },
      { name: 'Jendra', photo: '/panitia/acara/jendra.webp' },
    ],
  },
  {
    slug: 'humlo',
    name: 'Humas dan Liaison Officer',
    members: [
      { name: 'Alo', photo: '/panitia/humlo/alo.webp' },
      { name: 'Alvin', photo: '/panitia/humlo/alvin.webp' },
      { name: 'Athades', photo: '/panitia/humlo/athades.webp' },
      { name: 'Dea', photo: '/panitia/humlo/ayudea-az-zahra-zulfa.webp' },
      { name: 'Naafi', photo: '/panitia/humlo/naafi.webp' },
      { name: 'Dila', photo: '/panitia/humlo/vadila-meiylan.webp' },
      { name: 'Yudhis', photo: '/panitia/humlo/yudhis.webp' },
    ],
  },
  {
    slug: 'loko',
    name: 'Logistik dan Konsumsi',
    members: [
      { name: 'Hafids', photo: '/panitia/loko/ahmad-hafidz.webp' },
      { name: 'Yubul', photo: '/panitia/loko/yubul.webp' },
      { name: 'Arif', photo: '/panitia/loko/arif.webp' },
      { name: 'Naila', photo: '/panitia/loko/naila.webp' },
      { name: 'Reza', photo: '/panitia/loko/reza.webp' },
    ],
  },
  {
    slug: 'medis',
    name: 'Medis',
    members: [
      { name: 'Chelsea', photo: '/panitia/medis/chelsea.webp' },
      { name: 'Fairuz', photo: '/panitia/medis/fairuz.webp' },
      { name: 'Fitria', photo: '/panitia/medis/fitria.webp' },
      { name: 'Gerald', photo: '/panitia/medis/gerald-hasiholan.webp' },
      { name: 'Maximillian', photo: '/panitia/medis/maximillian.webp' },
      { name: 'Satria', photo: '/panitia/medis/satria-alya-giantara.webp' },
      { name: 'Zahra', photo: '/panitia/medis/zahra.webp' },
    ],
  },
  {
    slug: 'medkre',
    name: 'Media Kreatif',
    members: [
      { name: 'Aden', photo: '/panitia/medkre/aden.webp' },
      { name: 'Abi', photo: '/panitia/medkre/abi.webp' },
      { name: 'Dimas', photo: '/panitia/medkre/dimas.webp' },
      { name: 'Dyima', photo: '/panitia/medkre/dyima.webp' },
      { name: 'Helena', photo: '/panitia/medkre/helena.webp' },
      { name: 'Kayla', photo: '/panitia/medkre/kayla.webp' },
      { name: 'Moses', photo: '/panitia/medkre/moses.webp' },
      { name: 'Aldo', photo: '/panitia/medkre/aldo.webp' },
      { name: 'Rizky', photo: '/panitia/medkre/rizky.webp' },
      { name: 'Isna', photo: '/panitia/medkre/isna.webp' },
      { name: 'Trito', photo: '/panitia/medkre/trito.webp' },
      { name: 'Irgi', photo: '/panitia/medkre/irgi.webp' },
      { name: 'Farras', photo: '/panitia/medkre/farras.webp' },
      { name: 'Yasa', photo: '/panitia/medkre/yasa.webp' },
      { name: 'Hayu', photo: '/panitia/medkre/hayuning-sis-sekar-kinasih.webp' },
    ],
  },
  {
    slug: 'pemandu',
    name: 'Pemandu',
    members: [
      { name: 'Rasya', photo: '/panitia/pemandu/achmad-rasya-miftahhudin.webp' },
      { name: 'Brenda', photo: '/panitia/pemandu/brenda-dwi-artika.webp' },
      { name: 'Hasya', photo: '/panitia/pemandu/hasya-irdina-putri.webp' },
      { name: 'Laurel', photo: '/panitia/pemandu/laurel-althea-buluara.webp' },
      { name: 'Maya', photo: '/panitia/pemandu/maya-dwi-hapsari.webp' },
      { name: 'Satria', photo: '/panitia/pemandu/moh-galih-satria-permadi.webp' },
      { name: 'Fadhil', photo: '/panitia/pemandu/muhammad-fadhil-arman.webp' },
      { name: 'Kyla', photo: '/panitia/pemandu/nazhira-aisyah-kylanervillea.webp' },
      { name: 'Rahma', photo: '/panitia/pemandu/rahma-mulyadi.webp' },
      { name: 'Rela', photo: '/panitia/pemandu/rela-fami-safila.webp' },
      { name: 'Sofie', photo: '/panitia/pemandu/sofie-alma-kusumadewi.webp' },
    ],
  },
  {
    slug: 'perkap',
    name: 'Perlengkapan',
    members: [
      { name: 'Acil', photo: '/panitia/perkap/ali-zainal-abidin.webp' },
      { name: 'Nastra', photo: '/panitia/perkap/nastra.webp' },
      { name: 'Akbur', photo: '/panitia/perkap/akbur.webp' },
      { name: 'Prabu', photo: '/panitia/perkap/prabu-wira-utama.webp' },
      { name: 'Firman', photo: '/panitia/perkap/firman.webp' },
      { name: 'Rizki', photo: '/panitia/perkap/rizki-akbar.webp' },
    ],
  },
  {
    slug: 'sponsorship',
    name: 'Sponsorship',
    members: [
      { name: 'Latang', photo: '/panitia/sponsorship/latang.webp' },
      { name: 'Fiya', photo: '/panitia/sponsorship/afiyah-al-muzzamil.webp' },
      { name: 'Sayid', photo: '/panitia/sponsorship/sayid-fathin-aflah.webp' },
      { name: 'Sopi', photo: '/panitia/sponsorship/sophia-sakinah.webp' },
      { name: 'Ubay', photo: '/panitia/sponsorship/ubaidillah-asyam.webp' },
    ],
  },
];
