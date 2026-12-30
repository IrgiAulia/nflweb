/**
 * ===================================================================
 * AREA EDIT KONTEN — ubah teks, tautan, foto, dan testimoni di sini.
 * ===================================================================
 */

export const site = {
  name: 'Nusantara Future Leaders',
  short: 'NFL',
  year: 2026,
  tagline: 'Berakar pada daerah, bergerak untuk Indonesia.',
  description: 'Nusantara Future Leaders 2026 — ruang tumbuh bagi pemimpin muda yang berakar pada daerahnya dan bergerak untuk bangsa.',
  organizer: 'Serikat Mahasiswa UGM',
  instagramUrl: 'https://www.instagram.com/nfl.ugm?utm_source=ig_web_button_share_sheet&obrf=ZDNlZDc0MzIxNw==',
  email: 'nusantarafutureleader@gmail.com',
  phone: '+6285717303948',
  phoneDisplay: '085717303948',
};

/** Rekening pembayaran pendaftaran (tampil di formulir dan FAQ). */
export const paymentInfo = {
  fee: 'Rp150.001',
  bank: 'Bank Mandiri',
  accountNumber: '1370016308617',
  accountName: 'WELLA APRILLIANA PUTRI',
};

export const programPath = '/nfl-2026';
export const activitiesPath = '/aktivitas';
export const gugusPath = '/aktivitas/gugus';
export const committeePath = '/aktivitas/panitia';
export const galleryPath = '/galeri';
export const registerHref = `${programPath}#register`;

/** Saklar tutup pendaftaran dari sisi situs: true = formulir disembunyikan dan semua tombol "Daftar" dinonaktifkan, tanpa menunggu Apps Script. */
export const registrationClosed = true;
export const registerClosedLabel = 'Pendaftaran Ditutup';

export const nav = [
  { label: 'Tentang', href: '/#tentang' },
  { label: 'Program', href: programPath },
  { label: 'Aktivitas', href: activitiesPath },
  { label: 'Galeri', href: galleryPath },
  { label: 'FAQ', href: `${programPath}#faq` },
];

export const footerNav = nav;

export const stats = [
  { value: 100, label: ['Ketua organisasi', 'pelajar'] },
  { value: 5, label: ['Isu strategis', 'untuk masa depan'] },
  { value: 1, label: ['Ruang tumbuh', 'dan berjejaring'] },
];

export const issues = [
  { title: 'Lingkungan' },
  { title: 'Sosial Budaya' },
  { title: 'Pendidikan' },
  { title: 'Teknologi' },
  { title: 'Ekonomi' },
];

/** Lima gugus; `tone` = warna palet tiap gugus, `banner` = poster resmi dari Figma "NFL - RESMI". */
export const gugusList = [
  {
    slug: 'mosalaki',
    tone: 'navy',
    banner: '/gugus/banner/mosalaki.jpg',
    name: 'MOSALAKI',
    issue: 'Lingkungan',
    description:
      'Terinspirasi dari pemimpin adat masyarakat Lio yang dikenal akan kebijaksanaan dan tanggung jawabnya. Mosalaki mencerminkan kepedulian, tanggung jawab, dan komitmen dalam menjaga kelestarian alam bagi generasi mendatang.',
    guides: [
      { name: 'Rahma Mulyadi', photo: '/gugus/pemandu-optimized/Mosalaki/Rahma%20Mulyadi.svg' },
      { name: 'Brenda Dwi Artika', photo: '/gugus/pemandu-optimized/Mosalaki/Brenda%20Dwi%20Artika.svg' },
    ],
  },
  {
    slug: 'tonaas',
    tone: 'magenta',
    banner: '/gugus/banner/tonaas.jpg',
    name: 'TONAAS',
    issue: 'Sosial Budaya',
    description:
      'Berasal dari tradisi masyarakat Minahasa, Tonaas merepresentasikan sosok pemimpin yang berwibawa dan bijaksana. Filosofinya mencerminkan semangat menjaga identitas budaya, merawat keberagaman, dan memperkuat persatuan.',
    guides: [
      { name: 'Hasya Irdina Putri', photo: '/gugus/pemandu-optimized/Tonaas/Hasya%20Irdina%20Putri.svg' },
      { name: 'Rela Fami Safila', photo: '/gugus/pemandu-optimized/Tonaas/Rela%20Fami%20Safila.svg' },
    ],
  },
  {
    slug: 'pangarsa',
    tone: 'gold',
    banner: '/gugus/banner/pangarsa.jpg',
    name: 'PANGARSA',
    issue: 'Pendidikan',
    description:
      'Dalam bahasa Jawa, Pangarsa berarti pemimpin. Nama ini melambangkan sosok yang mampu menjadi teladan dan memberikan arah, sebagaimana pendidikan menjadi fondasi dalam membentuk generasi berpengetahuan dan berkarakter.',
    guides: [
      { name: 'Nazhira Aisyah Kylanervillea', photo: '/gugus/pemandu-optimized/Pangarsa/Nazhira%20Aisyah%20Kylanervillea.svg' },
      { name: 'Laurel Althea Buluara', photo: '/gugus/pemandu-optimized/Pangarsa/Laurel%20Althea%20Buluara.svg' },
    ],
  },
  {
    slug: 'datuk',
    tone: 'forest',
    banner: '/gugus/banner/datuk.jpg',
    name: 'DATUK',
    issue: 'Teknologi',
    description:
      'Terinspirasi dari gelar pemimpin adat Minangkabau yang bertanggung jawab terhadap masyarakatnya. Datuk melambangkan semangat inovasi, keberanian menghadapi perubahan, serta pemanfaatan teknologi untuk kemajuan masyarakat.',
    guides: [
      { name: 'Moh. Galih Satria Permadi', photo: '/gugus/pemandu-optimized/Datuk/Moh.%20Galih%20Satria%20Permadi.svg' },
      { name: 'Maya Dwi Hapsari', photo: '/gugus/pemandu-optimized/Datuk/Maya%20Dwi%20Hapsari.svg' },
    ],
  },
  {
    slug: 'damang',
    tone: 'orange',
    banner: '/gugus/banner/damang.jpg',
    name: 'DAMANG',
    issue: 'Ekonomi',
    description:
      'Berasal dari tradisi masyarakat Dayak, Damang merupakan pemimpin adat yang menjunjung keadilan dan keseimbangan. Filosofinya merepresentasikan semangat membangun kemandirian ekonomi dan kesejahteraan yang inklusif bagi masyarakat.',
    guides: [
      { name: 'Sofie Alma Kusumadewi', photo: '/gugus/pemandu-optimized/Damang/Sofie%20Alma%20Kusumadewi.svg' },
      { name: 'Achmad Rasya Miftahhudin', photo: '/gugus/pemandu-optimized/Damang/Achmad%20Rasya%20Miftahhudin.svg' },
    ],
  },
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

/** Tahapan seleksi. */
export const selectionSteps = [
  { step: '01', title: 'Registrasi', date: '', text: 'Isi formulir, lampirkan tautan video TikTok dan Google Drive pemberkasan, lalu unggah esai, CV, Motivation Letter, bukti media sosial (twibbon, follow, repost), dan bukti pembayaran.' },
  { step: '02', title: 'Screening', date: '', text: 'Panitia meninjau esai, Motivation Letter, video, rekam jejak kepemimpinan, dan kelengkapan berkas.' },
  { step: '03', title: 'Pengumuman', date: '', text: 'Hasil seleksi dikirim lewat email terdaftar.' },
  { step: '04', title: 'NFL Camp', date: '19–23 Des 2026', text: 'Berkumpul, belajar, dan bergerak bersama 100 pemimpin muda.' },
];

export const requirements = [
  'Siswa SMA/sederajat dari seluruh Indonesia.',
  'Aktif di organisasi pelajar (OSIS, MPK, Pramuka, PMR, atau organisasi pelajar lain).',
  'NFL terbuka bagi pelajar yang sedang menjabat maupun tidak sedang menjabat di organisasi terkait.',
  'Bersedia mengikuti seluruh rangkaian NFL, termasuk Camp pada 19–23 Desember 2026.',
  'Memiliki alamat email dan nomor WhatsApp aktif.',
];

export const documents = [
  { title: 'Esai', text: 'Format PDF, maksimal 2 MB.' },
  { title: 'CV', text: 'Format PDF, maksimal 1,5 MB, memuat pengalaman organisasi dan prestasi.' },
  { title: 'Motivation Letter', text: 'Format PDF, maksimal 1,5 MB.' },
  { title: 'Tautan video TikTok', text: 'Tempel tautan postingan video TikTok Anda.' },
  { title: 'Tautan Google Drive pemberkasan', text: 'Berisi foto 3x4, surat rekomendasi, dan surat mandat. Pastikan akses folder terbuka untuk semua orang.' },
  { title: 'Bukti media sosial', text: 'Tangkapan layar bukti upload twibbon NFL di Instagram, follow Instagram @nfl.ugm, follow TikTok @nfl.ugm, dan repost poster NFL (JPG/PNG/WebP, maksimal 1 MB per gambar).' },
  { title: 'Bukti pembayaran', text: `Biaya pendaftaran ${paymentInfo.fee}. Transfer ke ${paymentInfo.bank} ${paymentInfo.accountNumber} a.n. ${paymentInfo.accountName}, lalu unggah tangkapan layar atau PDF bukti transfer (JPG/PNG/WebP/PDF, maksimal 2 MB).` },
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
    a: 'Pendaftaran NFL 2026 sudah ditutup. Ketentuan sebelumnya: isi formulir pada bagian Pendaftaran di halaman ini, lampirkan tautan video TikTok dan Google Drive pemberkasan, serta unggah esai, CV, Motivation Letter (PDF), bukti media sosial, dan bukti pembayaran. Sebelum mendaftar, mohon mencermati guidebook di http://bit.ly/GuidebookNFL2026.',
  },
  {
    q: 'Berkas apa saja yang harus saya kumpulkan?',
    a: 'Delapan berkas dan dua tautan: esai, CV, dan Motivation Letter (PDF); bukti upload twibbon, follow Instagram, follow TikTok, dan repost poster (tangkapan layar); serta bukti pembayaran. Ditambah tautan postingan video TikTok dan tautan Google Drive pemberkasan (foto 3x4, surat rekomendasi, surat mandat).',
  },
  {
    q: 'Ke mana pembayaran pendaftaran dikirim?',
    a: `Biaya pendaftaran ${paymentInfo.fee}. Transfer ke ${paymentInfo.bank}, nomor rekening ${paymentInfo.accountNumber} a.n. ${paymentInfo.accountName}. Simpan bukti transfer lalu unggah pada formulir pendaftaran.`,
  },
  {
    q: 'Bagaimana jika saya masih punya pertanyaan lain?',
    a: 'Hubungi panitia lewat email nusantarafutureleader@gmail.com, Instagram @nfl.ugm, atau WhatsApp narahubung yang tertera pada bagian kontak di bawah.',
  },
];

/** Label pada semua foto dokumentasi: foto-foto ini berasal dari penyelenggaraan tahun lalu, bukan NFL 2026. */
export const docLabel = 'NFL 2025';

/** Dokumentasi NFL 2025. Tambahkan file ke /public lalu daftarkan di sini. */
export const gallery = [
  { src: '/gallery/DSC07706.JPG', alt: 'Peserta NFL 2025 beraktivitas bersama di luar ruangan', caption: 'Berjejaring dengan semangat Kebersamaan Nusantara' },
  { src: '/gallery/DSC04290.JPG', alt: 'Peserta NFL 2025 berfoto bersama setelah kegiatan', caption: 'Membangun persaudaraan lintas daerah dan budaya' },
  { src: '/gallery/DSC03862.JPG', alt: 'Peserta NFL 2025 berkumpul saat acara berlangsung', caption: 'Berbagi cerita, ide, dan perspektif baru' },
  { src: '/gallery/DSC06151.JPG', alt: 'Peserta NFL 2025 menyambut momen penyerahan penghargaan', caption: 'Merayakan kolaborasi dan pencapaian bersama' },
  { src: '/gallery/DSC05920.JPG', alt: 'Peserta NFL 2025 berdiskusi dan mengikuti kegiatan bersama', caption: 'Belajar dan berkarya bersama lintas daerah' },
  { src: '/gallery/DSC07034.JPG', alt: 'Peserta NFL 2025 berfoto bersama di panggung acara', caption: 'Menyalakan kreativitas dalam kepemimpinan muda' },
  { src: '/gallery/DSC04521.JPG', alt: 'Peserta NFL 2025 bermain dan menyanyikan lagu bersama', caption: 'Bertekad bergerak dan tumbuh bersama' },
  { src: '/gallery/DSC05028.JPG', alt: 'Peserta NFL 2025 tersenyum dan berfoto bersama', caption: 'Membawa semangat perubahan pulang ke daerah' },
];

/** Latar slideshow hero: foto dokumentasi diperkecil ke lebar 1920px agar ringan. */
export const heroSlides = [
  { src: '/hero/slide-1.jpg', alt: 'Dokumentasi NFL 2025', caption: 'Bertemu, berbagi cerita, dan tumbuh bersama' },
  { src: '/hero/slide-2.jpg', alt: 'Dokumentasi NFL 2025', caption: 'Ruang belajar yang membuka perspektif baru' },
  { src: '/hero/slide-3.jpg', alt: 'Dokumentasi NFL 2025', caption: 'Merayakan ide dan keberagaman' },
  { src: '/hero/slide-4.jpg', alt: 'Dokumentasi NFL 2025', caption: 'Membawa pulang pengalaman dan inspirasi' },
];

