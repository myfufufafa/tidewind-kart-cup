# BRIEF — best-kart-racer-game-20261222-1600

## A. Papan (terverifikasi 22 Des 2026 malam WIB, API detail+requirements HTTP 200)
- "Make the best kart racer game", pot $100, 50 paid places, entryFeeUsd null (gratis),
  buka 22 Des 23:00 WIB, tutup 23 Des 23:00 WIB, blind rounds 4.
- Deliverable: repo GitHub publik dibuat setelah buka, main.ts Node 22,
  vendor/makefun-game.ts utuh dari kit, game/ statis offline keyboard+mouse,
  3-4 screenshot render asli, transcript bundle.
- Wajib terlihat di screenshot: track, karts on a grid, items you pick up,
  a lap counter, and a finish you can cross first.
- Juri AI pairwise: screenshot + outline source. Frame pertama menentukan.

## B. Benchmark pola pemenang game (winner-analysis, genre-general saja)
- Image 0 = gameplay mid-action, bukan title screen kosong.
- HUD padat tapi terbaca: posisi, lap, item, kecepatan, minimap, tower lawan.
- Sistem terlihat, bukan diklaim: drift/boost/item/lap/posisi/finish semua di layar.
- Satu focal point kuat + siluet kart besar terbaca di thumbnail.
- Judul = satu mekanik spesifik + angka (8 karts, 3 laps, 4 items).
- Entry ini mengalahkan juara generik di "sistem balap terbukti dalam satu frame"
  karena grid start, item box, drift sparks, boost pad, minimap, dan tower
  posisi tampil bersamaan sejak detik pertama.

## C. Desain terpilih
TIDEWIND KART CUP: pseudo-3D sunset coast circuit, 8 karts, 3 laps,
drift-boost, 4 items (Ember Boost, Tide Shield, Peel Slick, Magnet Star),
AI rivals dengan rubber-band ringan, off-road slowdown, checkpoint lap logic,
countdown grid start, finish/win-lose, difficulty 3 tingkat, pause/restart,
suara synth WebAudio, mouse buttons + keyboard.
Motif literal frame 1: kart besar di trek, rival di depan, item box, lap counter.
