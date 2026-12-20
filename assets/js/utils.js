export const statuses = {
  belum_dikerjakan: 'Belum dikerjakan',
  sedang_dikerjakan: 'Sedang dikerjakan',
  menunggu_review: 'Menunggu review',
  perlu_revisi: 'Perlu revisi',
  disetujui: 'Disetujui'
};
export const weights = [15, 15, 20, 25, 15, 10];
export const aspects = ['Judul dan masalah', 'BAB I', 'BAB II', 'BAB III', 'Jawaban pertanyaan', 'Presentasi dan naskah'];
export function scoreResult(scores) {
  if (scores.length !== 6 || scores.some(v => v === '' || v == null || !Number.isFinite(Number(v)) || v < 0 || v > 100)) {
    throw new Error('Lengkapi enam nilai antara 0–100.');
  }
  // Decimal arithmetic matches PostgreSQL numeric rounding at decision boundaries.
  // Work in scaled integers, including values serialized with scientific notation.
  const decimals = scores.map(value => {
    const [coefficient, exponent = '0'] = String(Number(value)).split('e');
    const [whole, fraction = ''] = coefficient.split('.');
    return {
      digits: BigInt(`${whole}${fraction}`),
      scale: fraction.length - Number(exponent)
    };
  });
  const scale = Math.max(0, ...decimals.map(value => value.scale));
  const weighted = decimals.reduce((sum, value, i) => sum + value.digits * 10n ** BigInt(scale - value.scale) * BigInt(weights[i]), 0n);
  const denominator = 100n * 10n ** BigInt(scale);
  const total = Number((weighted * 10n + denominator / 2n) / denominator) / 10;
  return {
    total,
    decision: total >= 85 ? 'Lulus tanpa revisi' : total >= 75 ? 'Lulus dengan revisi minor' : total >= 60 ? 'Revisi mayor' : 'Sempro ulang'
  };
}
export function httpsUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}
export function localDate(value = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date(value));
}
export function programDay(startsOn, now) {
  if (!startsOn) {
    return {
      day: 0,
      label: 'Tanggal mulai belum diatur'
    };
  }
  const day = Math.floor((Date.parse(localDate(now)) - Date.parse(startsOn)) / 86400000) + 1;
  return {
    day,
    label: day < 1 ? `Dimulai ${formatDate(startsOn)}` : day > 10 ? 'Program selesai' : `Hari ${day} dari 10`
  };
}
export function deadline(startsOn, day) {
  if (!startsOn) {
    return null;
  }
  const date = new Date(`${startsOn}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + day - 1);
  return `${date.toISOString().slice(0, 10)}T23:59:59+07:00`;
}
export function progress(assignments) {
  const approved = assignments.filter(a => a.status === 'disetujui').length;
  return {
    approved,
    count: assignments.length,
    percent: assignments.length ? Math.round(approved / assignments.length * 100) : 0
  };
}
export function overdue(a, now) {
  return a.status !== 'disetujui' && a.due_at && new Date(a.due_at) < new Date(now);
}
export function formatDate(value, time = false) {
  if (!value) {
    return 'Belum diatur';
  }
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    ...(time ? {
      timeStyle: 'short'
    } : {}),
    timeZone: 'Asia/Jakarta'
  }).format(new Date(value));
}
