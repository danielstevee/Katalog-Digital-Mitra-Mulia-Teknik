// Bundler (vite/rolldown) dan tsx mengimpor file .json sebagai objek.
// Struktur JSON diverifikasi pada saat runtime di src/server/sentiment/index.ts,
// sehingga tipenya cukup `unknown` dan di-cast ke interface model masing-masing.
declare module '*.json' {
  const data: unknown
  export default data
}
