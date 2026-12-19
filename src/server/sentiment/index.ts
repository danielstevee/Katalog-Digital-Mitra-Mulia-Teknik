// Inferensi sentimen review secara in-process (tanpa layanan Python tambahan).
//
// Model dilatih di Google Colab (notebook data-science/04_sentimen_review.ipynb), lalu diekspor
// ke model.json oleh data-science/export_sentimen_model.py. Modul ini meniru persis jalur
// inferensi notebook: preprocessing -> TF-IDF (unigram+bigram) -> Multinomial Naive Bayes ->
// threshold per kelas. Hasilnya diverifikasi identik dengan referensi Python (lihat
// data-science/verify_sentimen_parity.py).

import modelSpec from './model.json'

export type SentimentLabel = 'positive' | 'negative' | 'neutral'

export interface SentimentResult {
  /** Nilai enum `sentiment_label` di database. */
  label: SentimentLabel
  /** Probabilitas kelas terpilih (0..1) — dipakai sebagai `sentiment_score`. */
  score: number
}

interface SentimentModel {
  tfidf: {
    ngram_range: [number, number]
    sublinear_tf: boolean
    norm: string | null
    vocabulary: Record<string, number>
    idf: number[]
  }
  naive_bayes: {
    alpha: number
    classes: string[]
    class_log_prior: number[]
    feature_log_prob: number[][]
  }
  thresholds: Record<string, number>
  labels: string[]
  label_map: Record<string, SentimentLabel>
  preprocess: {
    normalisasi: Record<string, string>
    stopwords: string[]
  }
}

interface CompiledModel {
  spec: SentimentModel
  normalisasi: Map<string, string>
  stopwords: Set<string>
  /** feature_log_prob[kelas][indexFitur] */
  logProb: number[][]
  prior: number[]
  idf: Float64Array
  indexByTerm: Map<string, number>
  minNgram: number
  maxNgram: number
  sublinearTf: boolean
  l2: boolean
}

let compiled: CompiledModel | null = null

function compile(): CompiledModel {
  if (compiled) return compiled

  const spec = modelSpec as unknown as SentimentModel
  const { tfidf, naive_bayes: nb } = spec

  if (tfidf.norm !== null && tfidf.norm !== 'l2') {
    throw new Error(`Norm TF-IDF tak didukung: ${tfidf.norm}`)
  }
  if (nb.feature_log_prob.some((row) => row.length !== tfidf.idf.length)) {
    throw new Error('Bentuk bobot Naive Bayes tidak cocok dengan vocab TF-IDF.')
  }

  compiled = {
    spec,
    normalisasi: new Map(Object.entries(spec.preprocess.normalisasi)),
    stopwords: new Set(spec.preprocess.stopwords),
    logProb: nb.feature_log_prob,
    prior: nb.class_log_prior,
    idf: Float64Array.from(tfidf.idf),
    indexByTerm: new Map(Object.entries(tfidf.vocabulary)),
    minNgram: tfidf.ngram_range[0],
    maxNgram: tfidf.ngram_range[1],
    sublinearTf: tfidf.sublinear_tf,
    l2: tfidf.norm === 'l2',
  }
  return compiled
}

/**
 * Pra-pemrosesan teks — identik dengan `preprocess_text()` di notebook:
 * lowercase -> buang URL/angka/simbol/karakter tak terbaca -> normalisasi kata tidak baku ->
 * buang stopword (kata negasi tetap dipertahankan) -> buang token <= 2 karakter.
 */
function preprocess(model: CompiledModel, text: string): string[] {
  let teks = text.toLowerCase().replaceAll('\ufffd', ' ')
  teks = teks.replace(/https?:\/\/\S+|www\.\S+/g, ' ')
  teks = teks.replace(/[^a-z\s]/g, ' ')
  teks = teks.replace(/\s+/g, ' ').trim()
  if (!teks) return []

  const token: string[] = []
  for (const raw of teks.split(' ')) {
    const kata = model.normalisasi.get(raw) ?? raw
    if (kata.length > 2 && !model.stopwords.has(kata)) token.push(kata)
  }
  return token
}

/** Vektor TF-IDF untuk satu dokumen (tf sublinear -> x idf -> normalisasi L2). */
function vectorize(model: CompiledModel, token: string[]): Map<number, number> {
  const hitung = new Map<number, number>()

  for (let i = 0; i < token.length; i++) {
    for (let n = model.minNgram; n <= model.maxNgram; n++) {
      if (i + n > token.length) break
      const term = n === 1 ? token[i] : token.slice(i, i + n).join(' ')
      const index = model.indexByTerm.get(term)
      if (index === undefined) continue
      hitung.set(index, (hitung.get(index) ?? 0) + 1)
    }
  }

  const vektor = new Map<number, number>()
  let kuadrat = 0
  for (const [index, tf] of hitung) {
    const nilai = (model.sublinearTf ? 1 + Math.log(tf) : tf) * model.idf[index]
    vektor.set(index, nilai)
    kuadrat += nilai * nilai
  }

  if (model.l2 && kuadrat > 0) {
    const pembagi = Math.sqrt(kuadrat)
    for (const [index, nilai] of vektor) vektor.set(index, nilai / pembagi)
  }
  return vektor
}

function softmax(skor: number[]): number[] {
  const maks = Math.max(...skor)
  const eksponen = skor.map((s) => Math.exp(s - maks))
  const jumlah = eksponen.reduce((a, b) => a + b, 0)
  return eksponen.map((e) => e / jumlah)
}

/** Prediksi sentimen satu teks mentah. Melempar bila model tidak bisa dimuat. */
export function predictSentiment(text: string): SentimentResult {
  const model = compile()
  const token = preprocess(model, text)
  const vektor = vectorize(model, token)

  // Skor log posterior tiap kelas: log prior + sum(x_j * log P(fitur_j | kelas))
  const skor = model.prior.map((prior, kelas) => {
    let total = prior
    for (const [index, nilai] of vektor) {
      total += nilai * model.logProb[kelas][index]
    }
    return total
  })
  const probabilitas = softmax(skor)

  // Keputusan threshold per kelas (one-vs-rest); bila tidak ada kelas yang lolos -> argmax.
  const labels = model.spec.labels
  const th = labels.map((l) => model.spec.thresholds[l] ?? 0)
  let pilih = -1
  let terbaik = -Infinity
  for (let i = 0; i < labels.length; i++) {
    if (probabilitas[i] >= th[i] && probabilitas[i] > terbaik) {
      terbaik = probabilitas[i]!
      pilih = i
    }
  }
  if (pilih < 0) {
    pilih = probabilitas.indexOf(Math.max(...probabilitas))
  }

  const labelId = labels[pilih]
  return {
    label: model.spec.label_map[labelId],
    score: probabilitas[pilih],
  }
}

/**
 * Versi aman untuk jalur submit feedback: kegagalan model tidak boleh memblokir penyimpanan
 * ulasan — kembalikan `null` agar kolom sentimen dibiarkan kosong (terhitung "Tanpa label").
 */
export function safePredictSentiment(text: string): SentimentResult | null {
  try {
    const hasil = predictSentiment(text)
    return Number.isFinite(hasil.score) ? hasil : null
  } catch (error) {
    console.error('[sentiment] inferensi gagal:', error)
    return null
  }
}
