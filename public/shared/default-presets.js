// Preset bawaan untuk instalasi baru (dipakai server saat layout.json belum ada): 2 sampai 7 kamera dalam satu baris
// di tengah kanvas, seperti template "Satu baris (kiri ke kanan)" dengan jarak 32 px.
// Crop mengikuti tile panggilan Discord untuk n orang (discord-grid.js).
// "Susunan saja": saat dipakai, frame bernama DC 1, DC 2, ... dengan deteksi bicara nonaktif.
import { newSlot, defaultProbe } from './layout.js';
import { discordTiles, partyPlace } from './discord-grid.js';

export const defaultPresets = () => [2, 3, 4, 5, 6, 7].map(n => ({ n, crops: discordTiles(n) })).map(({ n, crops }) => ({
  id: 'default-p' + n,
  name: 'P' + n + '-default',
  pinned: false,
  full: false,
  slots: partyPlace(Array.from({ length: n }, (_, i) => ({ ...newSlot('d' + n + '-' + (i + 1), i), crop: crops[i], probe: defaultProbe(crops[i]) }))),
}));
