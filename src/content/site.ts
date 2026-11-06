/**
 * ===================================================================
 * AREA EDIT KONTEN — ubah teks, tautan, foto, dan testimoni di sini.
 * Tanggal yang belum ditetapkan panitia sengaja ditulis "Akan diumumkan".
 * ===================================================================
 */

export const site = {
  name: 'Nusantara Future Leaders',
  short: 'NFL',
  year: 2026,
  tagline: 'Berakar pada daerah, bergerak untuk Indonesia.',
  description: 'Nusantara Future Leaders 2026 — ruang tumbuh bagi pemimpin muda yang berakar pada daerahnya dan bergerak untuk bangsa.',
  organizer: 'Serikat Mahasiswa UGM',
  websiteUrl: 'https://www.nflugm.id',
  instagramUrl: 'https://www.instagram.com/nfl.ugm?utm_source=ig_web_button_share_sheet&obrf=ZDNlZDc0MzIxNw==',
  email: 'nusantarafutureleader@gmail.com',
  phone: '+6285150669452',
  phoneDisplay: '085150669452',
};

/** Rekening pembayaran pendaftaran (tampil di formulir dan FAQ). */
export const paymentInfo = {
  bank: 'Bank Mandiri',
  accountNumber: '1370016308617',
  accountName: 'WELLA APRILLIANA PUTRI',
};

export const programPath = '/nfl-2026';
export const registerHref = `${programPath}#register`;

export const nav = [
  { label: 'Tentang', href: '/#tentang' },
  { label: 'Isu', href: '/#isu' },
  { label: 'Program', href: '/#program' },
  { label: 'FAQ', href: `${programPath}#faq` },
];

/** Tautan footer — sama dengan situs lama (4 tautan) agar tata letak footer tidak berubah. */
export const footerNav = [
  { label: 'Tentang', href: '/#tentang' },
  { label: 'Program', href: '/#program' },
  { label: 'FAQ', href: `${programPath}#faq` },
];

export const stats = [
  { value: 100, label: ['Ketua organisasi', 'pelajar'] },
  { value: 5, label: ['Isu strategis', 'untuk masa depan'] },
  { value: 1, label: ['Ruang tumbuh', 'dan berjejaring'] },
];

export const issues = [
  { title: 'Lingkungan', symbol: '✳' },
  { title: 'Pendidikan', symbol: '▤' },
  { title: 'Sosial Budaya', symbol: '⌂' },
  { title: 'Teknologi', symbol: '⌘' },
  { title: 'Ekonomi', symbol: '◈' },
];

export const benefits = ['Penginapan', 'Konsumsi', 'Transportasi', 'Training Kit', 'Merchandise', 'Sertifikat'];

export const programFacts = {
  date: '19–23 Des 2026',
  dateNote: 'Sabtu–Rabu · 5 hari',
  format: 'Tatap muka',
  venue: 'Daerah Istimewa Yogyakarta',
  audience: 'Ketua organisasi pelajar',
  audienceNote: 'SMA/sederajat · 100 peserta',
};

/** Empat dimensi kegiatan NFL Camp (kartu bertumpuk di subhalaman program). */
export const dimensions = [
  {
    title: 'Belajar',
    text: 'Sesi kepemimpinan dan wawasan kebangsaan bersama narasumber, ditutup dengan pendampingan agar ilmu langsung dipraktikkan.',
    items: ['Workshop Kepemimpinan', 'Seminar Nasional', 'Mentoring & Pelatihan'],
  },
  {
    title: 'Berdiskusi',
    text: 'Ruang bertukar gagasan lintas daerah untuk membedah isu strategis dan merumuskan sikap bersama.',
    items: ['Nusantara Youth Roundtable'],
  },
  {
    title: 'Mengalami',
    text: 'Belajar lewat pengalaman langsung: menguji kerja sama tim dan mengenal Nusantara dari dekat.',
    items: ['Outbound', 'Visitasi Nusantara'],
  },
  {
    title: 'Merayakan',
    text: 'Apresiasi atas proses dan keberagaman, mempererat jejaring yang akan terus tumbuh setelah camp.',
    items: ['NFL Awards', 'Malam Harmoni'],
  },
];

export const phases = [
  {
    number: '01',
    label: 'Phase 01',
    title: 'Pre Camp',
    text: 'Kenali gagasan, temui kawan seperjalanan, dan siapkan diri.',
    events: [
      {
        date: '02 · 03 · 05 · 06 · 08 Nov 2026',
        title: 'Get to Know',
        description: 'Sesi pengenalan Nusantara Future Leaders: mengenal NFL, tujuan program, serta rangkaian kegiatan yang akan dijalani peserta.',
        open: true,
        regional: [
          { date: '02 Nov 2026', region: 'Pulau Sulawesi & Papua' },
          { date: '03 Nov 2026', region: 'Pulau Nusa Tenggara, Bali, dan Maluku' },
          { date: '05 Nov 2026', region: 'Pulau Sumatera' },
          { date: '06 Nov 2026', region: 'Pulau Kalimantan' },
          { date: '08 Nov 2026', region: 'Pulau Jawa' },
        ],
      },
      {
        date: '06 & 13 Des 2026',
        title: 'Pre Class',
        description: 'Talkshow online bersama narasumber untuk mengulas kepemimpinan, organisasi, dan isu-isu yang diangkat dalam NFL.',
        note: 'Detail narasumber dan jadwal sesi akan diumumkan.',
      },
    ],
  },
  {
    number: '02',
    label: 'Phase 02',
    title: 'Camp',
    text: 'Pengalaman intensif untuk belajar, berdiskusi, dan berkolaborasi.',
    events: [
      {
        date: '19—23 Des 2026',
        title: 'NFL Camp',
        description: 'Rangkaian kegiatan utama yang mempertemukan 100 ketua organisasi pelajar dari berbagai daerah di Indonesia.',
        chips: ['Workshop Kepemimpinan', 'Seminar Nasional', 'Outbound', 'NFL Awards', 'Visitasi Nusantara', 'Nusantara Youth Roundtable', 'Mentoring & Pelatihan', 'Malam Harmoni'],
      },
    ],
  },
  {
    number: '03',
    label: 'Phase 03',
    title: 'Pasca Camp',
    text: 'Teruskan dampak dan jaga jejaring setelah program utama.',
    upcoming: { date: 'Upcoming', title: 'Coming Soon', description: 'Informasi rangkaian pasca camp akan diumumkan kemudian.' },
    events: [],
  },
];

/** Tahapan seleksi. Tanggal yang belum ditetapkan dibiarkan "Akan diumumkan". */
export const selectionSteps = [
  { step: '01', title: 'Registrasi', date: 'Akan diumumkan', text: 'Isi formulir, unggah esai motivasi dan esai inovasi (PDF), CV, bukti twibbon, dan bukti pembayaran, lalu lampirkan tautan video Google Drive.' },
  { step: '02', title: 'Verifikasi Email', date: 'Maks. 48 jam setelah daftar', text: 'Konfirmasi alamat email lewat tautan yang kami kirim otomatis.' },
  { step: '03', title: 'Screening', date: 'Akan diumumkan', text: 'Panitia meninjau esai, video, rekam jejak kepemimpinan, dan kelengkapan berkas.' },
  { step: '04', title: 'Pengumuman', date: 'Akan diumumkan', text: 'Hasil seleksi dikirim lewat email terdaftar.' },
  { step: '05', title: 'NFL Camp', date: '19–23 Des 2026', text: 'Berkumpul, belajar, dan bergerak bersama 100 pemimpin muda.' },
];

export const requirements = [
  'Siswa SMA/sederajat dari seluruh Indonesia.',
  'Ketua organisasi pelajar (OSIS, MPK, Pramuka, PMR, atau organisasi pelajar lain) yang masih menjabat.',
  'Bersedia mengikuti seluruh rangkaian NFL, termasuk Camp pada 19–23 Desember 2026.',
  'Memiliki alamat email dan nomor WhatsApp aktif.',
];

export const documents = [
  { title: 'Esai motivasi', text: 'Format PDF, maksimal 2 MB, 450–800 kata: motivasi mengikuti NFL dan kontribusi nyata yang akan dibawa setelahnya.' },
  { title: 'Esai inovasi', text: 'Format PDF, maksimal 2 MB, 1000–1500 kata.' },
  { title: 'CV', text: 'Format PDF, maksimal 1,5 MB, memuat pengalaman organisasi dan prestasi.' },
  { title: 'Video', text: 'Unggah video Anda ke Google Drive lalu lampirkan tautannya. Atur akses ke “Siapa saja yang memiliki link” agar panitia dapat membukanya.' },
  { title: 'Bukti twibbon', text: 'Tangkapan layar unggahan twibbon NFL 2026 di akun Instagram Anda (JPG/PNG/WebP, maksimal 2 MB).' },
  { title: 'Bukti pembayaran', text: `Transfer ke ${paymentInfo.bank} ${paymentInfo.accountNumber} a.n. ${paymentInfo.accountName}, lalu unggah tangkapan layar atau PDF bukti transfer (JPG/PNG/WebP/PDF, maksimal 2 MB).` },
];

export const faq = [
  {
    q: 'Apa itu Nusantara Future Leaders (NFL)?',
    a: 'NFL adalah program pelatihan kepemimpinan nasional yang diselenggarakan Serikat Mahasiswa UGM dan mempertemukan 100 ketua organisasi pelajar tingkat SMA/sederajat dari berbagai daerah di Indonesia.',
    open: true,
  },
  {
    q: 'Siapa yang dapat mengikuti NFL 2026?',
    a: 'NFL ditujukan bagi ketua organisasi pelajar tingkat SMA/sederajat. Persyaratan lengkap tercantum pada bagian Persyaratan di halaman ini dan mengikuti pengumuman resmi panitia.',
  },
  {
    q: 'Kapan rangkaian kegiatan NFL berlangsung?',
    a: 'Rangkaian NFL 2026 dimulai dengan Pre Camp pada November dan Desember 2026, dilanjutkan Camp pada 19–23 Desember 2026 di Daerah Istimewa Yogyakarta. Informasi pasca camp akan diumumkan kemudian.',
  },
  {
    q: 'Apa saja kegiatan yang ada di NFL Camp?',
    a: 'Kegiatan yang direncanakan meliputi workshop kepemimpinan, seminar nasional, outbound, NFL Awards, Visitasi Nusantara, Nusantara Youth Roundtable, mentoring dan pelatihan, serta Malam Harmoni.',
  },
  {
    q: 'Bagaimana cara mendaftar NFL 2026?',
    a: 'Isi formulir pada bagian Pendaftaran di halaman ini, unggah esai motivasi dan esai inovasi (PDF), CV, bukti twibbon, dan bukti pembayaran, serta lampirkan tautan video Google Drive. Setelah mengirim, buka email Anda dan tekan tautan verifikasi agar pendaftaran dapat diproses.',
  },
  {
    q: 'Berkas apa saja yang harus saya kumpulkan?',
    a: 'Lima berkas dan satu tautan: esai motivasi (PDF, 450–800 kata), esai inovasi (PDF, 1000–1500 kata), CV (PDF), tangkapan layar twibbon yang sudah diunggah di Instagram, dan bukti pembayaran, ditambah tautan video yang Anda unggah ke Google Drive.',
  },
  {
    q: 'Ke mana pembayaran pendaftaran dikirim?',
    a: `Transfer ke ${paymentInfo.bank}, nomor rekening ${paymentInfo.accountNumber} a.n. ${paymentInfo.accountName}. Simpan bukti transfer lalu unggah pada formulir pendaftaran.`,
  },
  {
    q: 'Email verifikasi tidak masuk, apa yang harus dilakukan?',
    a: 'Periksa folder spam/promosi. Jika belum ada, buka halaman verifikasi dari tautan pada layar sukses atau minta kirim ulang di halaman tersebut, atau hubungi panitia lewat email di bagian kontak.',
  },
  {
    q: 'Bagaimana jika saya masih punya pertanyaan lain?',
    a: 'Hubungi panitia lewat email nusantarafutureleader@gmail.com, Instagram @nfl.ugm, atau WhatsApp narahubung yang tertera pada bagian kontak di bawah.',
  },
];

/** Foto sementara. Tambahkan file ke /public lalu daftarkan di sini. */
export const gallery = [
  { src: '/gambar-1.jpeg', alt: 'Sekelompok mahasiswa dalam kegiatan bersama — foto ilustrasi', caption: 'Bertemu, berbagi cerita, dan tumbuh bersama' },
  { src: '/gambar-2.jpeg', alt: 'Mahasiswa berkolaborasi dalam kegiatan kelompok — foto ilustrasi', caption: 'Ruang belajar yang membuka perspektif baru' },
  { src: '/gambar-3.jpeg', alt: 'Suasana kegiatan pelajar di ruang acara — foto ilustrasi', caption: 'Merayakan ide dan keberagaman' },
  { src: '/gambar-5.jpeg', alt: 'Suasana pembelajaran di dalam kelas — foto ilustrasi', caption: 'Membawa pulang pengalaman dan inspirasi' },
];

/** Nama dan kutipan sengaja berupa placeholder, bukan testimoni asli. */
export const testimonials = [
  {
    name: 'Nama Peserta 01',
    role: 'Peserta NFL 2025',
    photo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=220&h=220&q=85',
    quote: '“NFL menjadi ruang untuk bertemu teman-teman dengan cerita dan perspektif yang beragam. Saya belajar bahwa kepemimpinan tumbuh dari kemauan untuk mendengar dan bergerak bersama.”',
  },
  {
    name: 'Nama Peserta 02',
    role: 'Peserta NFL 2025',
    photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=220&h=220&q=85',
    quote: '“Banyak pengalaman baru yang saya dapatkan, mulai dari diskusi isu hingga membangun jejaring. NFL membuat saya lebih berani menyuarakan gagasan untuk daerah saya.”',
  },
  {
    name: 'Nama Peserta 03',
    role: 'Peserta NFL 2025',
    photo: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=220&h=220&q=85',
    quote: '“Bagi saya, NFL bukan hanya rangkaian kegiatan, tetapi awal dari pertemanan dan kolaborasi. Pengalaman ini memberi semangat untuk terus belajar dan memberi dampak.”',
  },
];

