/* Words shown on the page: parts, dimensions, facts, sources, views.
   s: 'data' published figure, 'sah' read straight from a photo, 'ukur' measured from photos, 'agak' estimate.
   All coordinates are ship axes in metres. e = eye, t = target, f = vertical field of view. */
'use strict';
{
  const YT = id => 'https://www.youtube.com/watch?v=' + id;
  LAE.STATUS = { data: 'Angka terbitan', sah: 'Disahkan foto', ukur: 'Diukur daripada foto', agak: 'Anggaran' };

  /* n = outward direction in which the marker can be seen; build = names of the groups that belong to the part */
  LAE.PARTS = [
    { id: 'badan', g: 'Badan', name: 'Badan kembar (katamaran)', s: 'ukur', p: [33, -9, -1.4], n: [0, -1, 0], e: [99, -31, .6], t: [33, 0, -.2], f: 30, build: ['badan', 'tanda'],
      d: 'Dua badan selari dengan terowong air di tengah. Garis tengah setiap badan kira-kira 6.6 m dari tengah kapal. Biru di atas garis air dan cat merah di bawah. Lengkung di bawah air mengikut foto limbungan, tetapi garis badan sebenar tidak diterbitkan.' },
    { id: 'bebuli', g: 'Badan', name: 'Haluan bebuli', s: 'sah', p: [55.2, -6.7, -3.6], n: [1, -.5, 0], e: [72, -19, -2.2], t: [51, -4.5, -2.6], f: 30, dry: true, build: ['bebuli'],
      d: 'Setiap badan ada bebuli di hujung haluan. Bentuknya jelas pada foto limbungan Northern Shipyard. Hujung bebuli hampir separas dengan plat haluan di atasnya.' },
    { id: 'pendorong', g: 'Badan', name: 'Terowong pendorong haluan', s: 'sah', p: [47.9, -9, -3.55], n: [0, -1, 0], e: [52, -20, -3], t: [47.5, -7, -3.2], f: 28, dry: true, build: ['tujah'],
      d: 'Lubang bulat bergaris pusat kira-kira 0.8 m pada badan kanan, dengan jeriji empat bilah. Terowong pada badan kiri dicerminkan sebagai anggaran.' },
    { id: 'kipas', g: 'Badan', name: 'Kipas dan kemudi', s: 'agak', p: [1.2, -6.7, -3.9], n: [-1, -.4, 0], e: [-13, -17, -3.6], t: [3, -4.5, -3.4], f: 34, dry: true, build: ['kipas'],
      d: 'Tiada foto yang menunjukkan bahagian ini. Satu kipas dan satu kemudi bagi setiap badan dilukis secara umum sahaja.' },
    { id: 'sauh', g: 'Badan', name: 'Sauh', s: 'sah', p: [55.9, -5.8, -.4], n: [1, -.3, 0], e: [66, -13, 1.4], t: [54.5, -5.4, .2], f: 28, build: ['sauh'],
      d: 'Sauh tersimpan pada poket di muka haluan kanan, dengan pendakap biru. Win dan rantai di belakangnya ialah anggaran.' },

    { id: 'ramhaluan', g: 'Geladak kereta', name: 'Ram haluan', s: 'ukur', ramp: 'bow', p: [58, 0, 3], n: [1, 0, 0], e: [80, -17, 9], t: [55, 0, 1.6], f: 30, build: ['ramHaluan'],
      d: 'Ram dua bahagian: panel utama kira-kira 5.9 m dan kepak 1.8 m, selebar 5.8 m di engsel dan 6.1 m di hujung. Geladak menurun hampir 0.4 m menuju engselnya. Tiga jalur keluli, palang anti-gelincir bersilang dan laluan pejalan kaki berbelang disalin daripada klip. Semasa belayar panel utama condong ke depan dan kepaknya melipat hampir mendatar.' },
    { id: 'rambuntut', g: 'Geladak kereta', name: 'Ram buritan', s: 'ukur', ramp: 'stern', p: [-3, 0, 3], n: [-1, 0, 0], e: [-25, -13, 7], t: [0, 0, 2.6], f: 32, build: ['ramBuritan'],
      d: 'Rakan kepada ram haluan, dinaikkan sekitar 52° antara dua tiang putih di buritan. Coraknya dibaca daripada foto jeti yang menembusi geladak. Dua ram membolehkan kenderaan masuk dari satu hujung dan keluar dari hujung yang lain tanpa berpusing.' },
    { id: 'geladak', g: 'Geladak kereta', name: 'Geladak kereta terbuka', s: 'ukur', p: [38, 0, .05], n: [0, 0, 1], e: [27, -3, 15], t: [41.5, 0, 0], f: 50, build: ['geladak', 'bulwark', 'kenderaan'],
      d: 'Geladak hijau selebar penuh sepanjang kira-kira 25 m dari muka hadapan, kemudian menurun ke ram haluan. Garis kuning membahagikan lorong dan garis merah nipis menjadi panduan tengah. Jalur belang di sebelah kanan ialah laluan pejalan kaki. Sebahagian garis di sebelah kiri dan kedudukan peti hijau ialah anggaran.' },
    { id: 'terowong', g: 'Geladak kereta', name: 'Geladak kereta berbumbung', s: 'ukur', p: [22.6, 0, 1.6], n: [1, 0, 0], e: [47, -1.2, 2], t: [18, 0, 2.6], f: 44, build: ['selongsong', 'sisi'],
      d: 'Ruang di bawah dek penumpang dari buritan hingga ke muka hadapan. Dua baris tiang putih berjarak kira-kira 6 m antara satu sama lain, dengan tapak belang kuning hitam. Tinggi bersih di bawah rasuk hadapan kira-kira 4.3 m.' },
    { id: 'haluan', g: 'Geladak kereta', name: 'Platform haluan', s: 'ukur', p: [53.6, 5.6, 2.7], n: [0, .2, 1], e: [44, -7, 6.5], t: [53.5, 1, 1.4], f: 44, build: ['haluan'],
      d: 'Dua platform kecil di kiri dan kanan ram, dengan tangga, pagar putih dan pelampung keselamatan. Motosikal disusun di bawahnya, seperti dalam klip penumpang.' },

    { id: 'muka', g: 'Luar', name: 'Muka hadapan beralun', s: 'ukur', p: [25.5, 0, 6], n: [1, 0, 0], e: [52, -5, 6], t: [25.4, 0, 5.8], f: 32, build: ['muka', 'pipi'],
      d: 'Dinding kepingan beralun selebar 18 m dengan jalur biru, jingga dan merah serta lambang kincir lima bilah. Bukaan di kedua-dua sudut ialah tempat penumpang melihat geladak dari dek 2.' },
    { id: 'jalur', g: 'Luar', name: 'Jalur serong dan LangkawiAuto.com', s: 'sah', p: [11.5, -9.1, 2.2], n: [0, -1, 0], e: [9.5, -34, 3.4], t: [9.5, -4, 3], f: 26, build: ['livery'],
      d: 'Jalur biru, jingga dan merah memanjat ke arah haluan, melintasi baris tingkap. Alamat laman web, "Book now!" dan "Cruise Your Car!" ditulis pada kedua-dua sisi. Huruf dilukis semula sebagai garis luar supaya sepadan dengan foto.' },
    { id: 'buritan', g: 'Luar', name: 'Buritan dan pelabuhan pendaftaran', s: 'sah', p: [-.3, 3.6, 7.8], n: [-1, 0, 0], e: [-27, 8, 6.5], t: [0, 0, 5.2], f: 34, build: ['buritan', 'tiangBendera', 'bendera'],
      d: 'Nama kapal dan pelabuhan pendaftaran PENANG tertulis pada dinding belakang dek 3. Tingkap bulat memanjang di bawahnya menerangi ruang tambatan, dan panji merah Malaysia berkibar pada tiang di tengah.' },
    { id: 'corong', g: 'Luar', name: 'Corong kembar', s: 'sah', p: [9.3, -9.1, 7.5], n: [0, -1, .3], e: [3, -24, 11.5], t: [9.3, -6, 7.6], f: 28, build: ['corong'],
      d: 'Satu corong di setiap sisi dengan lambang kincir dan dua ekzos membengkok ke belakang. Foto lama menunjukkan penutup putih, manakala foto sekitar 2022 ke atas menunjukkan penutup hitam. Warnanya boleh ditukar pada tab Kawal.' },
    { id: 'rakit', g: 'Luar', name: 'Rakit keselamatan', s: 'sah', p: [14, -8.9, 5.5], n: [0, -1, .2], e: [14.5, -22, 7.5], t: [12.5, -7, 5.6], f: 28, build: ['rakit'],
      d: 'Tabung putih berisi rakit kembung disusun di tepi dek 2: empat di hadapan corong dan dua atau tiga di belakangnya pada setiap sisi. Kapasiti rakit tidak diketahui.' },

    { id: 'anjung', g: 'Dek penumpang', name: 'Anjung kemudi', s: 'ukur', p: [25, -1.6, 8.9], n: [1, -.5, .2], e: [38, -11, 11.5], t: [22, 0, 8.7], f: 32, build: ['anjung'],
      d: 'Anjung bersegi dengan cermin condong ke luar, bibir bumbung putih dan dua skrin putar jernih. Susunan konsol di dalamnya ialah anggaran.' },
    { id: 'tiang', g: 'Dek penumpang', name: 'Tiang radar dan lampu', s: 'ukur', p: [22, 0, 11.6], n: [0, 0, 1], e: [36, -11, 14], t: [21.8, .4, 11], f: 28, build: ['tiang'],
      d: 'Platform bersayap di atas dua sirip condong membawa radar, antena berbentuk T, lampu suluh dan lampu isyarat. Tiga tiang lampu berdiri di sebelah kiri.' },
    { id: 'promenad', g: 'Dek penumpang', name: 'Promenad dek 2', s: 'ukur', p: [1.5, -8.6, 6], n: [-.3, -1, .1], e: [-13, -24, 9], t: [5, -6, 5.6], f: 32, build: ['dek2'],
      d: 'Laluan terbuka mengelilingi buritan dan kedua-dua sisi, dengan benteng putih, kanopi dan pelampung keselamatan. Di sinilah tangga dari geladak kereta muncul.' },
    { id: 'salun2', g: 'Dek penumpang', name: 'Salun dek 2 dan kafe', s: 'agak', p: [11, 0, 5.8], n: [0, 0, 1], e: [15.5, 20, 21], t: [10.5, 0, 5], f: 38, cut: ['dat', 6.75], build: ['salun2', 'salunDalam2', 'kerusi2', 'meja2'],
      d: 'Kerusi merah, meja hitam, lantai kelabu, siling panel dan pintu bertanda TANDAS mengikut klip TikTok. Susunan tepat, bilangan kerusi dan kedudukan kafe ialah anggaran.' },
    { id: 'salun3', g: 'Dek penumpang', name: 'Salun dek 3', s: 'agak', p: [11, 0, 9.4], n: [0, 0, 1], e: [15.5, 20, 24], t: [10.5, 0, 7.4], f: 38, cut: ['dat', 9.0], build: ['salun3', 'salunDalam3', 'kerusi3', 'meja3', 'dek3', 'bumbung'],
      d: 'Salun atas dengan jalur tingkap gelap di sisi dan belakang. Bahagian luar diukur daripada foto. Susunan perabot di dalam ialah anggaran berdasarkan jenis kerusi dan meja yang kelihatan dalam klip.' },
    { id: 'tangga', g: 'Dek penumpang', name: 'Tangga penumpang', s: 'sah', p: [3.8, -7.4, 1.4], n: [-.3, .6, .4], e: [-5, -10.6, 9.2], t: [3.1, -7.1, 1.3], f: 34, cut: ['dat', 4.3], cars: false, build: [],
      d: 'Tangga hijau dengan pemegang hitam naik ke arah buritan, berpusing di pelantar tingkap, kemudian terus ke dek 2. Tepi bukaan di atas berbelang kuning hitam. Tangga sebelah kiri dicerminkan sebagai anggaran.' }
  ];

  LAE.PARTS.forEach(p => { p.p[0] = LAE.D.bow(p.p[0]); });

  LAE.DIMS = [
    ['Panjang keseluruhan', '57 m', 'data', 'Laman Northern Shipyard'],
    ['Lebar', '18 m', 'data', 'Rekod AIS di VesselFinder'],
    ['Draf semasa foto diambil', '± 1.8 – 2.2 m', 'ukur', 'Tanda draf pada haluan'],
    ['Geladak kereta ke garis air', '± 2.7 m', 'ukur', ''],
    ['Garis air ke bumbung', '± 12.1 m', 'ukur', ''],
    ['Garis air ke hujung antena', '± 15.6 m', 'ukur', ''],
    ['Geladak terbuka di hadapan', '± 25 m × 17 m', 'ukur', 'Selebar penuh, tidak termasuk cerun ke ram'],
    ['Jarak antara baris tiang', '± 6 m', 'ukur', ''],
    ['Tinggi di bawah rasuk hadapan', '± 4.3 m', 'ukur', ''],
    ['Ram haluan', '± 7.7 m × 5.8 m', 'ukur', 'Panel 5.9 m dan kepak 1.8 m'],
    ['Aras dek 2 dan dek 3', '± 4.8 m dan ± 7.0 m', 'ukur', 'Dari geladak kereta']
  ];
  LAE.FACTS = [
    ['Jenis', 'Feri ro-ro katamaran', 'https://northernshipyard.com/about-us/'],
    ['Pembina', 'Northern Shipyard, Bukit Malut, Langkawi, bersama rakan di Batam, Indonesia', 'https://northernshipyard.com/about-us/'],
    ['Pengendali', 'Langkawi Auto Express Sdn Bhd', 'https://www.langkawiauto.com/'],
    ['Laluan', 'Kuala Perlis – Tanjung Lembung, Langkawi', 'https://www.langkawiauto.com/'],
    ['Pelabuhan pendaftaran', 'Penang (tertulis di buritan)', ''],
    ['MMSI / tanda panggilan', '533001840 / 9MKS9', 'https://www.vesselfinder.com/vessels/details/533001840'],
    ['Berita terkini ditemui', 'Oktober 2026: antara kapal yang cuba menarik Express Bahagia 98 yang terkandas', 'https://www.buletintv3.my/nasional/261-penumpang-kru-feri-terkandas-lebih-empat-jam/']
  ];
  LAE.UNKNOWN = 'Tidak ditemui dalam sumber terbuka: tahun siap, tan kasar, pereka, enjin, kelajuan, serta kapasiti penumpang dan kenderaan. Nilai itu sengaja tidak diisi.';
  LAE.ERROR = 'Ukuran bertanda ± diperoleh dengan menyelaraskan sepuluh foto dan petikan video, kemudian diskalakan kepada panjang 57 m. Ralat setempat sekitar 5 cm pada struktur atas dan 10 – 20 cm di haluan. Dengan skala itu badan berukuran kira-kira 17.7 m lebar tanpa bibir fender, jadi 18 m yang diterbitkan memang sepadan.';
  LAE.SCALE = .986;                                                            /* model units to metres when the length is 57 m; used for the exported file */

  /* views that repeat the camera of a reference photo, fitted to points on the finished model; ar = width / height of the photo */
  const YARD = 'https://northernshipyard.com/', MQ = 'https://www.tiktok.com/@missyqiqi/video/7524979608928734481', LP = 'https://www.tiktok.com/@langkawipackages/video/7362473007140359442';
  LAE.PHOTOS = [
    { id: 'limbungan', name: 'Haluan kanan di limbungan', src: 'Galeri Northern Shipyard', url: YARD + 'gallery/', place: 'limbungan', cap: 'putih', cars: false, e: [68.98, -24.47, -3.54], t: [33.25, 7.17, 3.03], f: 36.2, ar: 1.78 },
    { id: 'ujian', name: 'Haluan kiri semasa ujian laut', src: 'Northern Shipyard, halaman kapal', url: YARD + 'new-ship-building/langkawi-auto-express-1/', place: 'laut', cap: 'putih', cars: false, e: [306.2, 112, 9.6], t: [26.83, 2.92, 3.84], f: 7.6, ar: 1.5 },
    { id: 'jeti', name: 'Haluan dari jeti', src: 'TikTok @missyqiqi, saat ke-8', url: MQ, place: 'jeti', bow: 1, cars: false, e: [87.91, -1.72, .57], t: [28.08, .33, 4.34], f: 34.6, ar: .562 },
    { id: 'dekatas', name: 'Geladak dan ram dari dek 2', src: 'TikTok @missyqiqi, saat ke-6', url: MQ, place: 'laut', cars: true, e: [26.79, -7.94, 6.34], t: [44.45, -1.56, -.55], f: 93.7, ar: .562 },
    { id: 'ramhadapan', name: 'Cerun dan ram haluan', src: 'TikTok @langkawipackages, saat ke-7', url: LP, place: 'jeti', bow: 1, cars: false, e: [48.57, -1.8, 2.08], t: [56.31, -.56, .47], f: 93.1, ar: .566 },
    { id: 'ramkiri', name: 'Sisi kiri ram haluan', src: 'TikTok @langkawipackages, saat ke-9', url: LP, place: 'jeti', bow: 1, cars: false, e: [48.46, -2.02, 2.02], t: [54.14, 3.41, .49], f: 93.3, ar: .566 },
    { id: 'dekdepan', name: 'Muka hadapan dari geladak', src: 'TikTok @missyqiqi, saat ke-16', url: MQ, place: 'laut', cars: false, e: [46.51, -.31, 1.56], t: [25.27, -2.55, 2.29], f: 69.3, ar: .562 },
    { id: 'dektengah', name: 'Geladak dan muka hadapan', src: 'YouTube Warbaby, gambar pratonton', url: YT('cu7y5PdnUoQ'), place: 'laut', cars: false, e: [43.63, -.34, 1.45], t: [25.26, -.86, 4.32], f: 40.4, ar: 1.78 },
    { id: 'burkiri', name: 'Buritan dari kuarter kiri', src: 'YouTube SAM - Lgk, gambar pratonton', url: YT('u3xGM7HDCBI'), place: 'laut', e: [-98.92, 89.19, 2.79], t: [31.35, 5.63, 13.33], f: 15.3, ar: 1.78 },
    { id: 'burkanan', name: 'Buritan dari kuarter kanan', src: 'YouTube GORI CHANNEL, gambar pratonton', url: YT('SJ16t6DxoTY'), place: 'laut', e: [-14.54, -39.35, 1.63], t: [23.46, 4.39, 3.43], f: 36, ar: 1.78 }
  ];

  LAE.SOURCES = [
    { h: 'Laman rasmi dan limbungan', l: [
      ['Langkawi Auto Express, laman pengendali', 'https://www.langkawiauto.com/'],
      ['Northern Shipyard: galeri binaan Langkawi Auto Express 1', 'https://northernshipyard.com/new-ship-building/langkawi-auto-express-1/'],
      ['Northern Shipyard: tentang limbungan', 'https://northernshipyard.com/about-us/'],
      ['Northern Shipyard: galeri foto', 'https://northernshipyard.com/gallery/'],
      ['VesselFinder: rekod AIS kapal', 'https://www.vesselfinder.com/vessels/details/533001840']] },
    { h: 'TikTok', l: [
      ['@missyqiqi: naik feri, geladak, tangga dan salun', 'https://www.tiktok.com/@missyqiqi/video/7524979608928734481'],
      ['@hazwanhfiz: tiga aras, kafe dan pemandangan', 'https://www.tiktok.com/@hazwanhfiz/video/7405188985561173266'],
      ['@langkawipackages: kereta naik ke feri', 'https://www.tiktok.com/@langkawipackages/video/7362473007140359442']] },
    { h: 'YouTube (gambar pratonton sahaja)', l: [
      ['Ketibaan Feri RORO Langkawi Auto Express 1, SAM - Lgk', YT('u3xGM7HDCBI')],
      ['Booking RORO, Pulau Langkawi, GORI CHANNEL', YT('SJ16t6DxoTY')],
      ['Taking the ferry to Langkawi, with my car!, Warbaby', YT('cu7y5PdnUoQ')],
      ['Langkawi Auto Express 1, Maman No limit', YT('No_dcIqFT_8')],
      ['Spotter roro ferry Kuala Perlis, 30/4/2022, Maman No limit', YT('Gll3YGnpcL8')],
      ['Langkawi Auto Express 1 in maintenance, Mark Anih Saga Channel', YT('9GyzZhvmoqI')],
      ['Part 2 Langkawi Auto Express 1, Mark Anih Saga Channel', YT('hlJj6mE7mYI')],
      ['Jedag Jedug Langkawi Auto 1, Zahir Spotting', YT('Zg5VtWWjKK0')],
      ['Ferry LangkawiAuto, Exclusive Journey to Langkawi, Nik John', YT('jQ2QxyKfkgI')],
      ['Langkawi Feri RORO @ Langkawi Auto Express, Fizz NK1K', YT('7iXCSWU7lR0')],
      ['Pengalaman naik RORO keluar masuk Langkawi, Fatah Deraman', YT('3Dd6b5IIr74')],
      ['Langkawi Port, perjalanan feri ke tanah besar, Langkawi VIRAL', YT('kPWO80U-jMI')]] }
  ];

  LAE.VIEWS = [
    { id: 'utama', name: 'Keseluruhan', e: [92, -66, 15], t: [28.5, 0, 1.6], f: 30 },
    { id: 'haluan', name: 'Haluan', e: [106, 0, 9], t: [30, 0, 3], f: 19 },
    { id: 'kanan', name: 'Sisi kanan', e: [28, -118, 4], t: [28, 0, 3.4], f: 27 },
    { id: 'kiri', name: 'Sisi kiri', e: [28, 118, 4], t: [28, 0, 3.4], f: 27 },
    { id: 'buritan', name: 'Buritan', e: [-44, -30, 11], t: [12, -1, 2.8], f: 31 },
    { id: 'atas', name: 'Atas', e: [27.9, -.1, 128], t: [28, 0, 0], f: 29 },
    { id: 'geladak', name: 'Geladak', e: [48.6, -.9, 1.75], t: [22, 0, 3.4], f: 50 },
    { id: 'bawah', name: 'Bawah air', e: [88, -46, -3.6], t: [27, 0, -.6], f: 32, dry: true }
  ];

  /* starting points for walking: x, y, z of the floor, heading in degrees (0 = ahead, 90 = port) */
  LAE.WALKS = [
    { id: 'kereta', name: 'Geladak kereta', at: [52.7, -.7, -.15, 180] }, { id: 'promenad', name: 'Promenad', at: [-.35, -4.5, 4.85, 180] }, { id: 'dek2', name: 'Salun dek 2', at: [9.6, 2.55, 4.86, 0] }, { id: 'dek3', name: 'Salun dek 3', at: [16.9, -2.55, 7.13, 180] }, { id: 'anjung', name: 'Anjung', at: [21.4, .1, 7.24, 0] }
  ];
}
