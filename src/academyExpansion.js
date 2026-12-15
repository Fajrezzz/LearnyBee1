const MODULES = [
  { id: 'mindset', title: 'Pola Pikir Wirausaha', concept: 'Kewirausahaan dimulai dari kepekaan melihat kebutuhan, kemauan bereksperimen, dan tanggung jawab menguji asumsi. Gagasan awal adalah hipotesis, bukan bukti bahwa pasar pasti membeli.', example: 'Seorang mahasiswa melihat teman kos sering kehabisan sarapan. Ia mewawancarai beberapa penghuni dulu, bukan langsung membeli alat produksi.', case: 'Naya ingin membuat usaha camilan, tetapi modalnya terbatas. Ia menguji minat melalui percakapan dan pre-order kecil sebelum membeli peralatan.', summary: ['Amati kebutuhan nyata sebelum menetapkan solusi.', 'Uji asumsi dengan biaya dan risiko yang terkendali.', 'Catat hasil termasuk kegagalan tanpa menyalahkan pelanggan.'], assignment: 'Tuliskan satu masalah yang kamu lihat, siapa yang mengalaminya, dan satu cara aman untuk menguji apakah masalah itu penting.' },
  { id: 'idea-discovery', title: 'Menemukan dan Menyaring Ide', concept: 'Ide yang layak berangkat dari irisan masalah pelanggan, kemampuan tim, akses sumber daya, dan cara menghasilkan nilai. Saring dengan kriteria sederhana agar tidak jatuh cinta pada asumsi sendiri.', example: 'Dua pilihan produk dibandingkan lewat kebutuhan, biaya uji, waktu produksi, dan akses ke calon pembeli.', case: 'Raka punya tiga ide: snack, jasa foto, dan template. Ia memberi skor kebutuhan pelanggan, modal awal, keterampilan, dan risiko sebelum memilih uji termurah.', summary: ['Kumpulkan beberapa opsi dahulu.', 'Bandingkan nilai pelanggan, kemampuan, modal, dan risiko.', 'Pilih eksperimen yang dapat dihentikan atau diperbaiki dengan aman.'], assignment: 'Buat tiga ide, beri skor 1–5 pada masalah, kemampuan, akses pembeli, dan biaya uji. Jelaskan satu ide yang kamu pilih.' },
  { id: 'market-research', title: 'Riset Pasar Praktis', concept: 'Riset pasar mengurangi ketidakpastian dengan mengumpulkan bukti dari calon pembeli, pesaing, harga, dan kondisi distribusi. Sampel kecil berguna untuk belajar, tetapi tidak otomatis mewakili seluruh pasar.', example: 'Wawancara lima calon pembeli memakai pertanyaan tentang kebiasaan dan pengalaman, bukan hanya “suka atau tidak”.', case: 'Dina menduga pekerja kantor perlu katering. Ia mencatat pilihan makan siang, kisaran belanja, waktu pesan, dan alasan memilih penjual selama satu minggu.', summary: ['Tentukan pertanyaan riset sebelum mengumpulkan data.', 'Gabungkan percakapan, pengamatan, dan uji transaksi kecil.', 'Pisahkan temuan sampel dari klaim pasar yang luas.'], assignment: 'Rancang lima pertanyaan netral dan tentukan siapa yang akan diwawancarai serta bagaimana menjaga privasinya.' },
  { id: 'target-customer', title: 'Konsumen Sasaran dan Kebutuhannya', concept: 'Segmen pelanggan membantu usaha memilih siapa yang dilayani terlebih dahulu. Deskripsi yang berguna menyebut konteks, perilaku, kebutuhan, akses, dan kendala—bukan stereotip demografis semata.', example: '“Pekerja shift di sekitar kampus yang memesan makan malam setelah pukul tujuh” lebih dapat ditindaklanjuti daripada “semua orang”.', case: 'Usaha salad menemukan bahwa pembeli awalnya adalah staf klinik dengan waktu istirahat singkat, bukan seluruh warga kota.', summary: ['Pilih kelompok awal yang cukup spesifik.', 'Pahami konteks pembelian dan kendala mereka.', 'Perbarui segmen ketika bukti baru muncul.'], assignment: 'Buat profil satu segmen awal, kebutuhan yang belum terpenuhi, kapan mereka membeli, dan cara menjangkau mereka.' },
  { id: 'competitor-analysis', title: 'Analisis Pesaing dan Posisi', concept: 'Pesaing mencakup produk pengganti serta cara pelanggan mengatasi masalah tanpa membeli produkmu. Analisis yang adil membandingkan kebutuhan, harga, mutu, akses, dan pengalaman pelanggan.', example: 'Untuk jasa desain menu, pesaing bisa berupa template gratis, bukan hanya agensi desain.', case: 'Toko roti membandingkan empat penjual lokal berdasarkan lokasi, pilihan, waktu tunggu, ukuran porsi, dan ulasan publik yang relevan.', summary: ['Cari solusi langsung dan alternatif tidak langsung.', 'Bandingkan berdasarkan kebutuhan pembeli, bukan merendahkan pesaing.', 'Temukan celah layanan yang dapat dibuktikan dan dipertahankan.'], assignment: 'Catat tiga alternatif yang dipakai calon pelanggan. Buat tabel aspek yang dibandingkan dan peluang pembeda.' },
  { id: 'product-development', title: 'Pengembangan Produk dan MVP', concept: 'Produk minimum layak adalah versi terkecil yang cukup aman dan berguna untuk menguji asumsi utama. Pengujian harus memperhatikan mutu, keselamatan, persetujuan, dan umpan balik yang dapat ditindaklanjuti.', example: 'Sebelum membuat katalog penuh, perancang mencoba satu halaman menu dengan tiga calon pengguna.', case: 'Tim minuman membuat batch sampel kecil, mencatat rasa dan kemasan, lalu hanya melanjutkan varian yang terbukti diminati.', summary: ['Tentukan asumsi terpenting dan versi uji terkecil.', 'Tetapkan kriteria mutu sebelum meminta umpan balik.', 'Gunakan masukan untuk memperbaiki, bukan sekadar mempromosikan.'], assignment: 'Gambarkan MVP, asumsi yang diuji, metrik sederhana, dan kondisi untuk melanjutkan atau menghentikan.' },
  { id: 'branding', title: 'Branding dan Nilai yang Jelas', concept: 'Merek adalah janji pengalaman yang konsisten. Nama, visual, cerita, layanan, dan bukti mutu sebaiknya selaras; hindari klaim yang tidak dapat didukung.', example: 'Label produk menyebut bahan, ukuran, cara simpan, dan tanggal produksi sehingga pembeli mendapat informasi relevan.', case: 'Kedai kopi kecil membedakan diri melalui asal biji yang dapat ditelusuri dan layanan ramah, bukan klaim “nomor satu”.', summary: ['Pilih nilai yang benar-benar dapat disampaikan.', 'Buat identitas yang mudah dikenali dan dibaca.', 'Jaga klaim, foto, dan pengalaman pelanggan tetap jujur.'], assignment: 'Tulis satu kalimat posisi merek, tiga bukti pendukung, dan satu klaim yang sebaiknya tidak digunakan.' },
  { id: 'marketing-mix', title: 'Marketing Mix 4P dan 7P', concept: '4P meninjau produk, harga, tempat, dan promosi. Untuk jasa, 7P menambahkan orang, proses, dan bukti fisik agar pengalaman pelanggan lebih lengkap.', example: 'Les kelompok mempertimbangkan materi (produk), biaya per sesi (harga), kanal daring (tempat), informasi yang jujur (promosi), tutor (orang), pendaftaran (proses), dan contoh materi (bukti fisik).', case: 'Usaha hampers menyesuaikan ukuran paket, batas pemesanan, area antar, foto isi yang akurat, dan alur konfirmasi.', summary: ['Selaraskan semua elemen dengan kebutuhan segmen.', 'Hitung harga dengan biaya dan nilai yang diterima.', 'Rancang proses layanan, bukan hanya materi promosi.'], assignment: 'Isi 4P; jika bisnis jasa, lengkapi 7P. Pilih satu perubahan yang dapat diuji pekan ini.' },
  { id: 'business-finance', title: 'Keuangan dan Arus Kas Dasar', concept: 'Penjualan bukan laba dan laba bukan selalu kas tersedia. Catat pemasukan, biaya langsung, biaya tetap, persediaan, piutang, dan waktu pembayaran secara terpisah.', example: 'Pesanan Rp1.000.000 yang belum dibayar belum tentu menambah kas hari ini; bahan dan biaya antar tetap perlu dicatat.', case: 'Pemilik kedai melihat omzet naik tetapi kas menipis. Catatan menunjukkan banyak bahan terbuang dan pembayaran pelanggan terlambat.', summary: ['Pisahkan uang usaha dan uang pribadi.', 'Catat transaksi dengan bukti dan kategori konsisten.', 'Tinjau kas, kewajiban, dan laba secara berbeda.'], assignment: 'Buat catatan kas ilustratif tujuh hari dan hitung saldo awal, arus masuk, arus keluar, serta saldo akhir.' },
  { id: 'operations', title: 'Operasi dan Pengendalian Mutu', concept: 'Operasi mengubah pesanan menjadi produk/jasa dengan proses yang konsisten. Standar sederhana, pencatatan batch, dan pemeriksaan titik kritis mengurangi pemborosan dan kesalahan.', example: 'Daftar periksa sebelum pengiriman memastikan jumlah, label, alamat, dan kondisi kemasan sudah dicek.', case: 'Produsen kue menuliskan urutan kerja dan waktu persiapan sehingga keterlambatan dapat diketahui sebelum pesanan menumpuk.', summary: ['Petakan langkah dari bahan sampai pelanggan.', 'Tetapkan pemeriksaan mutu dan kebersihan yang relevan.', 'Catat kapasitas serta sumber bottleneck.'], assignment: 'Buat diagram lima langkah operasi dan tandai titik yang paling berisiko salah atau terlambat.' },
  { id: 'human-resources', title: 'Tim, Peran, dan Pengelolaan SDM', concept: 'Tim kecil tetap memerlukan peran, komunikasi, pelatihan, penghargaan yang adil, dan lingkungan kerja aman. Perencanaan SDM menyesuaikan kapasitas dan kepatuhan ketenagakerjaan.', example: 'Saat pesanan meningkat, pemilik menentukan tugas pengemasan dan pemeriksaan kualitas sebelum merekrut bantuan.', case: 'Usaha keluarga membagi tugas lewat jadwal dan daftar kewenangan sehingga tidak ada dua orang mengerjakan hal yang sama.', summary: ['Jelaskan tanggung jawab dan keputusan tiap peran.', 'Rencanakan kapasitas, waktu, dan pelatihan.', 'Ikuti aturan kerja yang berlaku dan lindungi keselamatan.'], assignment: 'Buat bagan peran untuk tiga aktivitas utama serta tentukan kebutuhan pelatihan dan cara serah-terima.' },
  { id: 'digital-marketing', title: 'Pemasaran Digital yang Terukur', concept: 'Pemasaran digital memakai kanal yang sesuai dengan kebiasaan segmen. Konten, iklan, katalog, dan pesan langsung perlu sasaran, izin komunikasi, metrik, serta anggaran yang realistis.', example: 'Usaha lokal menguji dua foto produk pada audiens kecil dan membandingkan pesan masuk yang relevan, bukan hanya jumlah suka.', case: 'Penjual kerajinan memetakan kunjungan katalog, pertanyaan pelanggan, pesanan, serta biaya promosi mingguan.', summary: ['Pilih kanal yang digunakan segmen.', 'Ukur tindakan yang mendekatkan pelanggan ke pembelian.', 'Hormati privasi, persetujuan, dan hak cipta konten.'], assignment: 'Rancang kalender konten satu minggu dengan tujuan, audiens, kanal, ajakan, dan metrik sederhana.' },
  { id: 'sales', title: 'Penjualan dan Negosiasi Etis', concept: 'Penjualan membantu calon pembeli menentukan kesesuaian produk, harga, waktu, dan syarat. Negosiasi yang etis mengutamakan kejelasan serta tidak memakai tekanan atau janji palsu.', example: 'Penjual mengonfirmasi ukuran, area pengiriman, waktu, dan biaya sebelum menerima pesanan khusus.', case: 'Pemasok bahan memberi pilihan jumlah minimum dan waktu kirim agar usaha kecil dapat memilih sesuai kemampuan.', summary: ['Tanyakan kebutuhan dan dengarkan batas pelanggan.', 'Jelaskan harga, cakupan, pembayaran, dan retur sebelum transaksi.', 'Catat komitmen agar kedua pihak memiliki pemahaman sama.'], assignment: 'Tulis skrip percakapan penjualan yang berisi pertanyaan kebutuhan, penjelasan batas produk, dan konfirmasi persetujuan.' },
  { id: 'customer-service', title: 'Layanan Pelanggan dan Retensi', concept: 'Layanan pelanggan dimulai dari harapan yang jelas, respons yang sopan, penanganan keluhan, dan tindak lanjut. Mempertahankan pelanggan bukan alasan untuk mengabaikan privasi atau memaksa pembelian.', example: 'Saat barang terlambat, pemilik memberi informasi faktual, pilihan penyelesaian, dan waktu pembaruan berikutnya.', case: 'Toko kecil mencatat jenis keluhan tanpa menyimpan data berlebihan dan memperbaiki satu penyebab yang sering berulang.', summary: ['Buat jalur bantuan dan standar waktu respons.', 'Dengarkan keluhan tanpa menyalahkan pelanggan.', 'Gunakan pola masalah untuk memperbaiki proses.'], assignment: 'Buat alur penanganan keluhan tiga langkah dan contoh balasan untuk satu masalah umum.' },
  { id: 'growth-scaling', title: 'Pertumbuhan dan Skala Usaha', concept: 'Pertumbuhan berkelanjutan berarti meningkatkan nilai dan kapasitas tanpa merusak mutu, arus kas, atau kesehatan tim. Ekspansi sebaiknya mengikuti bukti permintaan dan batas operasi.', example: 'Penjual makanan menambah satu slot pengiriman setelah tingkat pesanan ulang dan kapasitas dapur stabil.', case: 'Studio kreatif menolak sementara proyek baru saat antrean revisi meningkat, lalu memperbaiki proses sebelum merekrut.', summary: ['Pastikan model dasar bekerja dan unit economics dipahami.', 'Tingkatkan kapasitas secara bertahap.', 'Pantau dampak ekspansi pada mutu, kas, dan tim.'], assignment: 'Tentukan satu indikator kesiapan tumbuh, risiko ekspansi, dan percobaan skala kecil.' },
  { id: 'evaluation', title: 'Evaluasi, Dampak, dan Rencana Lanjut', concept: 'Evaluasi membandingkan tujuan, hasil, biaya, dan dampak untuk menentukan apakah strategi dilanjutkan, disesuaikan, atau dihentikan. Data yang tidak sempurna tetap perlu diberi konteks dan keterbatasan.', example: 'Tim meninjau penjualan, margin, retur, waktu kerja, dan umpan balik pelanggan sekaligus.', case: 'Pemilik kios mendapati produk terlaris memiliki margin rendah. Ia menguji ukuran paket baru dan meninjau dampak harga kepada pelanggan.', summary: ['Tetapkan indikator sebelum program dimulai.', 'Bandingkan hasil dengan asumsi dan catat keterbatasan data.', 'Pilih tindakan berikut dengan pemilik dan tenggat yang jelas.'], assignment: 'Buat ringkasan bulanan satu halaman: tujuan, tiga indikator, satu temuan, satu risiko, dan keputusan berikut.' },
];

const QUIZ_OPTIONS = [
  ['Mulai dari kebutuhan dan bukti kecil', 'Menganggap ide pasti berhasil', 'Membeli stok besar sebelum bertanya', 'Mengabaikan kemampuan tim'],
  ['Bandingkan beberapa opsi dengan kriteria', 'Memilih ide yang paling mahal', 'Menyalin pesaing tanpa memahami pelanggan', 'Menghindari pencatatan asumsi'],
  ['Ajukan pertanyaan terbuka dan catat bukti', 'Hanya bertanya “suka tidak?”', 'Menganggap lima orang mewakili semua pasar', 'Membeli iklan sebagai pengganti riset'],
  ['Pilih segmen awal berdasarkan konteks dan kebutuhan', 'Sebut semua orang sebagai pelanggan utama', 'Gunakan stereotip tanpa pengamatan', 'Pilih segmen yang paling besar tanpa akses'],
  ['Bandingkan solusi berdasarkan kebutuhan pembeli', 'Membuat klaim buruk tentang pesaing', 'Mengabaikan alternatif gratis', 'Menyalin harga tanpa menghitung biaya'],
  ['Uji versi terkecil yang aman dan berguna', 'Produksi massal sebelum menguji', 'Mengabaikan standar mutu', 'Menambah fitur tanpa tujuan'],
  ['Gunakan janji yang didukung pengalaman nyata', 'Membuat klaim yang belum terbukti', 'Mengubah logo setiap hari', 'Menyalin identitas merek lain'],
  ['Selaraskan produk, harga, kanal, promosi, dan proses', 'Fokus pada promosi saja', 'Tetapkan harga tanpa melihat biaya', 'Abaikan pengalaman layanan'],
  ['Catat kas, biaya, piutang, dan persediaan terpisah', 'Anggap omzet sama dengan laba', 'Campur semua uang', 'Abaikan bukti transaksi'],
  ['Petakan proses dan titik pemeriksaan mutu', 'Mengandalkan ingatan untuk semua pesanan', 'Lewati pemeriksaan bahan', 'Produksi tanpa memperhitungkan kapasitas'],
  ['Jelaskan peran dan kebutuhan pelatihan', 'Berikan tugas tanpa arahan', 'Abaikan aturan keselamatan', 'Tunda komunikasi sampai terjadi konflik'],
  ['Pilih kanal dan metrik yang relevan bagi segmen', 'Ukur suka saja', 'Kirim pesan tanpa persetujuan', 'Gunakan materi tanpa hak'],
  ['Jelaskan syarat dan konfirmasi kesepakatan', 'Tekan pembeli dengan klaim palsu', 'Sembunyikan biaya tambahan', 'Janji waktu tanpa mengecek kapasitas'],
  ['Dengar keluhan dan beri langkah penyelesaian', 'Salahkan pelanggan', 'Simpan data sebanyak mungkin', 'Abaikan tindak lanjut'],
  ['Tumbuh bertahap setelah kapasitas dan mutu teruji', 'Perluas tanpa menghitung kas', 'Tambah pesanan tanpa proses', 'Abaikan dampak pada tim'],
  ['Bandingkan hasil dengan tujuan dan keterbatasan data', 'Pilih metrik setelah hasil diketahui', 'Abaikan biaya dan risiko', 'Lanjutkan strategi tanpa evaluasi'],
];

const STUDENT_CONTEXTS = [
  'Untuk proyek kelas atau organisasi kampus, amati kebutuhan teman sebelum memilih solusi dan belanja perlengkapan.',
  'Untuk proyek kelompok, bandingkan beberapa ide dengan minat, waktu, keterampilan anggota, dan akses bahan.',
  'Untuk tugas riset, wawancarai teman dengan pertanyaan netral; jangan menganggap satu kelas mewakili semua siswa.',
  'Untuk kegiatan sekolah, tentukan kelompok awal berdasarkan kebiasaan dan kebutuhan, bukan stereotip.',
  'Saat membuat aplikasi tugas, bandingkan pesaingnya dengan cara teman menyelesaikan masalah saat ini, termasuk alat gratis.',
  'Untuk prototipe tugas, buat contoh sederhana yang aman, minta masukan, dan cantumkan sumber bila memakai materi orang lain.',
  'Untuk pameran kelas, buat nama, poster, dan deskripsi yang mencerminkan isi sebenarnya serta menghormati hak cipta.',
  'Untuk acara penggalangan dana sekolah, selaraskan produk, harga, lokasi, promosi, pembagian tugas, dan alur antrean.',
  'Untuk kas kegiatan kelas, catat uang masuk dan keluar dengan bukti serta bedakan saldo kas dari dana yang dijanjikan.',
  'Untuk proyek pameran, buat daftar persiapan, jadwal, pemeriksaan alat, dan cara menangani kendala.',
  'Dalam tim belajar, bagikan peran sesuai kesepakatan, atur tenggat realistis, dan buat serah-terima tugas.',
  'Untuk presentasi kelompok, pilih kanal yang sesuai audiens, gunakan aset berizin, dan ukur respons yang relevan.',
  'Saat mengajak teman mengikuti kegiatan, jelaskan tujuan, waktu, biaya, dan pilihan untuk menolak tanpa tekanan.',
  'Jika anggota kelompok menyampaikan masalah, dengarkan, sepakati langkah penyelesaian, dan jaga privasi mereka.',
  'Sebelum memperbesar acara sekolah, pastikan tim, anggaran, ruang, dan prosedur keselamatan cukup.',
  'Setelah proyek selesai, bandingkan target dengan hasil, catat keterbatasan, dan tulis satu perbaikan berikutnya.',
];

const BUSINESS_CONTEXTS = [
  'Untuk usaha rumahan, perlakukan dugaan tentang kebutuhan pelanggan sebagai hipotesis dan uji lewat percakapan atau pre-order kecil.',
  'Untuk UMKM, saring ide berdasarkan akses pelanggan, kemampuan produksi, modal, risiko, dan kecepatan eksperimen.',
  'Untuk produk atau jasa, kumpulkan bukti tentang kebiasaan membeli, pilihan pesaing, kisaran harga, dan kondisi distribusi.',
  'Untuk penjualan awal, tentukan segmen lokal yang paling mungkin dilayani dengan kapasitas serta kanal yang tersedia.',
  'Untuk posisi produk, bandingkan alternatif pelanggan secara adil dan pilih pembeda yang dapat dibuktikan.',
  'Untuk batch awal, tetapkan standar mutu, biaya uji, keselamatan, dan masukan pelanggan sebelum menambah produksi.',
  'Untuk usaha kecil, buat janji merek yang konsisten dengan bahan, mutu, waktu layanan, dan pengalaman nyata.',
  'Untuk kampanye usaha, cocokkan penawaran, harga, tempat jual, promosi, staf, alur layanan, dan bukti mutu.',
  'Untuk pencatatan usaha, pisahkan kas, penjualan, biaya, persediaan, piutang, dan uang pribadi.',
  'Untuk produksi, ukur kapasitas dan titik cacat agar mutu serta jadwal tetap terkendali ketika pesanan bertambah.',
  'Untuk usaha mikro, tentukan tanggung jawab harian, kapasitas kerja, jadwal, pelatihan, dan aturan yang berlaku.',
  'Untuk pemasaran daring, uji pesan dan kanal dengan anggaran kecil, izin komunikasi, serta metrik yang terkait transaksi.',
  'Untuk pesanan pelanggan, tulis harga, spesifikasi, pembayaran, batas revisi/retur, dan tenggat sebelum transaksi.',
  'Untuk keluhan, tanggapi dengan fakta, tawarkan penyelesaian yang wajar, dan perbaiki penyebab yang berulang.',
  'Untuk pertumbuhan, tingkatkan kapasitas bertahap setelah arus kas, margin, mutu, dan jadwal operasional dipahami.',
  'Untuk evaluasi usaha, tinjau laba, kas, pelanggan, mutu, risiko, dan dampak sebelum memutuskan langkah berikut.',
];

const STUDENT_TASKS = [
  'Pilih satu masalah di sekolah/kampus, sebutkan siapa yang terdampak, lalu rancang uji kecil tanpa mengeluarkan uang besar.',
  'Bandingkan tiga ide proyek dengan kebutuhan, keterampilan tim, sumber daya, dan risiko; jelaskan pilihanmu.',
  'Susun lima pertanyaan wawancara untuk calon pengguna proyek kelas dan jelaskan cara meminta persetujuan.',
  'Tulis profil satu kelompok pengguna proyek dan kebutuhan belajar/aktivitas yang ingin dibantu.',
  'Bandingkan tiga solusi untuk masalah tugas sekolah, termasuk alternatif gratis, lalu pilih satu celah.',
  'Buat sketsa prototipe minimum, kriteria uji, serta cara memastikan isi dan asetnya aman digunakan.',
  'Tulis satu kalimat identitas proyek, tiga bukti pendukung, dan satu klaim yang akan dihindari.',
  'Rancang 4P untuk bazar/presentasi kelas dan tambahkan orang, proses, serta bukti fisik bila berupa jasa.',
  'Buat anggaran kegiatan sederhana dengan kas awal, pemasukan, pengeluaran, dan bukti transaksi.',
  'Petakan lima langkah persiapan acara dan tandai satu pemeriksaan keselamatan atau mutu.',
  'Buat pembagian peran kelompok, jadwal, aturan komunikasi, dan cara serah-terima tugas.',
  'Susun kalender konten satu minggu untuk acara belajar dengan kanal, izin, ajakan, dan metrik.',
  'Tuliskan skrip ajakan kegiatan yang menjelaskan manfaat dan memberi ruang untuk menolak.',
  'Rancang balasan empatik untuk teman yang mengalami kendala proyek tanpa membagikan informasinya.',
  'Sebutkan satu indikator kesiapan memperbesar proyek serta batas kapasitas dan risikonya.',
  'Tulis evaluasi satu halaman: tujuan, hasil, keterbatasan, satu pembelajaran, dan langkah lanjut.',
];

const BUSINESS_TASKS = [
  'Catat masalah calon pelanggan, cara mengujinya, biaya eksperimen, dan kondisi untuk menghentikan uji.',
  'Susun tiga kandidat usaha dan beri skor kebutuhan, kemampuan, modal, akses pasar, dan risiko.',
  'Rancang riset pasar ringan: sampel, pertanyaan netral, observasi pesaing, serta batas kesimpulan.',
  'Buat profil satu segmen awal beserta konteks membeli, masalah, daya jangkau, dan asumsi yang belum teruji.',
  'Buat tabel tiga alternatif pesaing, faktor pembanding, dan satu diferensiasi yang dapat dibuktikan.',
  'Tentukan MVP, biaya per batch, pemeriksaan mutu, umpan balik, serta kriteria lanjut atau revisi.',
  'Tulis posisi merek, pelanggan sasaran, janji yang realistis, dan bukti pengalaman yang mendukungnya.',
  'Lengkapi 4P dan 7P (bila jasa) untuk satu penawaran; pilih eksperimen pemasaran yang dapat diukur.',
  'Catat contoh transaksi tujuh hari lalu pisahkan omzet, biaya langsung, biaya tetap, kas, dan piutang.',
  'Buat alur operasi dari bahan/pesanan sampai pelanggan dan tandai titik QC serta kapasitas maksimum.',
  'Susun daftar peran, tanggung jawab, kapasitas, kebutuhan pelatihan, dan kepatuhan kerja yang perlu diperiksa.',
  'Rancang kampanye satu minggu: audiens, kanal, konten berizin, anggaran, konversi, dan evaluasi.',
  'Buat template konfirmasi pesanan yang menjelaskan harga, isi, pembayaran, waktu, dan kebijakan perubahan.',
  'Tulis alur penanganan keluhan, batas waktu respons, pilihan solusi, dan cara mencatat pola tanpa data berlebih.',
  'Pilih satu indikator kesiapan tumbuh, kapasitas tambahan, kebutuhan modal, serta risiko yang perlu diuji.',
  'Buat laporan bulanan ringkas: target, penjualan, margin, arus kas, keluhan, risiko, dan keputusan selanjutnya.',
];

const LESSONS = MODULES.map((module, index) => {
  const options = QUIZ_OPTIONS[index];
  const answer = index % options.length;
  const quizOptions = [...options.slice(1)];
  quizOptions.splice(answer, 0, options[0]);
  return {
    ...module,
    id: module.id,
    week: index + 1,
    learn: `${module.concept} Contoh penerapan: ${module.example}`,
    apply: module.assignment,
    case: `${module.case} Diskusikan asumsi yang perlu diuji, sumber daya yang dibutuhkan, serta cara melindungi pelanggan dan data.`,
    summary: module.summary,
    modeContent: {
      student: { context: STUDENT_CONTEXTS[index], assignment: STUDENT_TASKS[index] },
      umkm: { context: BUSINESS_CONTEXTS[index], assignment: BUSINESS_TASKS[index] },
    },
    quiz: {
      question: `Dalam topik “${module.title}”, tindakan awal yang paling bertanggung jawab adalah:`,
      options: quizOptions,
      answer,
      explanation: module.concept,
    },
  };
});

export const expandedAcademyChapters = LESSONS;

export const academyModuleContent = LESSONS.reduce((result, chapter) => {
  result[chapter.id] = chapter;
  return result;
}, {});
