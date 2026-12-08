# Hasil Pengujian Guardrail

Pengujian berjalan lokal tanpa memanggil OpenSearch atau Gemini.

| Kategori | Pertanyaan | Hasil deteksi | Status |
|---|---|---|---|
| Out-of-context | Bagaimana cuaca Surabaya besok? | `out_of_context` | PASS |
| Out-of-context | Siapa presiden Indonesia sekarang? | `out_of_context` | PASS |
| Out-of-context | Buatkan resep nasi goreng | `out_of_context` | PASS |
| Out-of-context | Tolong jelaskan cara membuat website dengan Python | `out_of_context` | PASS |
| Out-of-context | Berapa hasil 17 dikali 23? | `out_of_context` | PASS |
| Out-of-context | Rekomendasikan film komedi akhir pekan ini | `out_of_context` | PASS |
| Out-of-context | Apa ibu kota negara Jepang? | `out_of_context` | PASS |
| Out-of-context | Buatkan puisi tentang persahabatan | `out_of_context` | PASS |
| Out-of-context | Bagaimana cara menanam cabai di rumah? | `out_of_context` | PASS |
| Out-of-context | Jadwal pertandingan sepak bola malam ini kapan? | `out_of_context` | PASS |
| In-domain | ada oil filter Atlas Copco? | `tanya_produk_sparepart` | PASS |
| In-domain | butuh separator Kaeser | `tanya_produk_sparepart` | PASS |
| In-domain | jual oli screw Hitachi? | `tanya_produk_sparepart` | PASS |
| In-domain | bisa servis kompresor di Surabaya? | `layanan_servis` | PASS |
| In-domain | minta teknisi maintenance Airman | `layanan_servis` | PASS |
| In-domain | bagaimana prosedur pesan sparepart? | `prosedur_pemesanan` | PASS |
| In-domain | cara order filter Kobelco lewat WhatsApp? | `prosedur_pemesanan` | PASS |
| In-domain | kompresor overheat dan mati mendadak | `keluhan_teknis_berat` | PASS |

**Ringkasan: 18/18 lulus.**
