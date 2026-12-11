const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const factData = JSON.parse(fs.readFileSync(path.join(ROOT, 'dj_fact_cards.json'), 'utf8'));
const songbookText = fs.readFileSync(path.join(ROOT, 'As Above So Below - An Occult Songbook.txt'), 'utf8');
const mp3Files = fs.readdirSync(path.join(ROOT, '30_master_tracks_mp3'))
  .filter(f => f.endsWith('.mp3'))
  .sort((a, b) => parseInt(a, 10) - parseInt(b, 10));

// Split songbook by exact track headings (`## 🎵 Track N`)
const trackBlocks = new Map();
const headingRegex = /^##\s*🎵\s*Track\s*(\d+)[^\r\n]*/gm;
const matches = [];
let m;
while ((m = headingRegex.exec(songbookText)) !== null) {
  matches.push({ num: parseInt(m[1], 10), start: m.index });
}
for (let i = 0; i < matches.length; i++) {
  const start = matches[i].start;
  const end = i + 1 < matches.length ? matches[i + 1].start : songbookText.length;
  trackBlocks.set(matches[i].num, songbookText.slice(start, end));
}

const tracks = [];

mp3Files.forEach((file, idx) => {
  const trackNum = idx + 1;
  const numStr = String(trackNum).padStart(2, '0');
  const card = (factData.cards && factData.cards[numStr]) || {};
  const cleanTitle = file.replace(/^\d+\s*-\s*/, '').replace(/\.mp3$/, '');

  let lyrics = '';
  let musicalStyle = '';
  const chunk = trackBlocks.get(trackNum) || '';
  if (chunk) {
    const styleMatch = chunk.match(/\*\*(?:Musical Style|Style):\*\*\s*`([^`]+)`/i);
    if (styleMatch) musicalStyle = styleMatch[1].trim();

    const lyricsMatch = chunk.match(/\*\*Lyrics:\*\*([\s\S]*?)(?=(?:\r?\n---|\r?\n###\s+Vol\.|$))/i);
    if (lyricsMatch) {
      lyrics = lyricsMatch[1].trim();
    }
  }

  let volume = 'Vol. I — The California Working';
  let side = 'Side A';
  if (idx < 5) { volume = 'Vol. I — The California Working'; side = 'Side A'; }
  else if (idx < 9) { volume = 'Vol. II — The Nightside & The Desert'; side = 'Side B'; }
  else if (idx < 14) { volume = 'Vol. III — The Golden Dawn & The Alphabet of Desire'; side = 'Side C'; }
  else if (idx < 18) { volume = 'Vol. IV — The Spheres & The Mahatmas'; side = 'Side D'; }
  else if (idx < 22) { volume = 'Vol. V — The Signal from Carcosa'; side = 'Side E'; }
  else { volume = 'Vol. VI — The Manuscripts & The Emptied Graves'; side = 'Side F'; }

  tracks.push({
    number: trackNum,
    numStr,
    title: card.title || cleanTitle,
    subtitle: card.subtitle || '',
    artist: card.artist || "O'Shibboleth",
    file,
    audioSrc: './30_master_tracks_mp3/' + encodeURIComponent(file),
    volume,
    side,
    asciiBadge: card.ascii_badge || '[ ⚡ ]',
    eraPlace: card.era_place || 'Historical Archive',
    solidFacts: card.solid_facts || [],
    legendDisputed: card.legend_disputed || [],
    oneLineTeaser: card.one_line_teaser || '',
    musicalStyle,
    lyrics: lyrics || 'Lyrics archived in Master Occult Songbook.'
  });
});

fs.writeFileSync(path.join(ROOT, 'tracksData.json'), JSON.stringify(tracks, null, 2) + '\n', 'utf8');
fs.writeFileSync(path.join(ROOT, 'tracksData.js'), 'window.AASB_TRACKS = ' + JSON.stringify(tracks, null, 2) + ';\n', 'utf8');
console.log('Wrote tracksData.json & tracksData.js:', tracks.length, 'tracks');
const missingLyrics = tracks.filter(t => !t.lyrics || t.lyrics.startsWith('Lyrics archived'));
console.log('Tracks missing lyrics:', missingLyrics.map(t => t.number));
const missingFacts = tracks.filter(t => !t.solidFacts || t.solidFacts.length === 0);
console.log('Tracks missing solidFacts:', missingFacts.map(t => t.number));
