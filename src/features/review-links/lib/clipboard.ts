// Salin teks ke clipboard dengan fallback browser lama.
// Dipakai modal generate dan daftar riwayat link.

export async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text)
    return
  } catch {
    // Clipboard API tidak tersedia; lanjutkan ke fallback di bawah.
  }

  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()
  try {
    const copied = document.execCommand('copy')
    if (!copied) throw new Error('Clipboard command failed')
  } finally {
    document.body.removeChild(textarea)
  }
}
