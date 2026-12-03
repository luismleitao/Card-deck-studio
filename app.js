const SUITS = [
  { name: 'Hearts', symbol: '♥', color: 'red' },
  { name: 'Diamonds', symbol: '♦', color: 'red' },
  { name: 'Clubs', symbol: '♣', color: 'black' },
  { name: 'Spades', symbol: '♠', color: 'black' }
];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const FONTS = ['Georgia', 'Palatino Linotype', 'Book Antiqua', 'Cambria', 'Garamond', 'Times New Roman', 'MedievalSharp', 'Almendra', 'Uncial Antiqua', 'Pirata One', 'UnifrakturCook', 'Grenze Gotisch', 'Source Sans 3', 'Roboto', 'PT Sans', 'Merriweather', 'Lora', 'Alegreya', 'Trebuchet MS', 'Arial', 'Arial Narrow', 'Calibri', 'Segoe UI', 'Verdana', 'Tahoma', 'Courier New', 'Consolas'];
const SIZE_RANGES = { titleSize: [6, 20], subtitleSize: [4, 12], bodySize: [3, 9] };
const DEFAULT_DECK_COLOR = '#56745e';
const DEFAULT_TEXT_STYLE = { titleFont: 'Palatino Linotype', titleColor: '#314b38', titleSize: 11, subtitleFont: 'Georgia', subtitleColor: '#8e7041', subtitleSize: 6, bodyFont: 'Georgia', bodyColor: '#4b4b43', bodySize: 5.2, lineSpacing: 1.3, bodyAlign: 'left' };
const $ = id => document.getElementById(id);
let deck = { name: 'Untitled deck', deckColor: DEFAULT_DECK_COLOR, textStyle: { ...DEFAULT_TEXT_STYLE }, backImage: '', frontBackgroundImage: '', frontBackgroundOpacity: 7, darkMode: true, updatedAt: null, cards: [] };
let deckId = null, deckSummaries = [];
let selected = 0, filter = 'all', saveTimer, toastTimer;

function buildDeck() {
  const cards = [];
  SUITS.forEach((suit, si) => RANKS.forEach((rank, ri) => cards.push({ id: `${suit.name.toLowerCase()}-${rank.toLowerCase()}`, rank, suit: suit.name, symbol: suit.symbol, color: suit.color, title: '', subtitle: '', lines: Array(8).fill(''), image: '' })));
  cards.push({ id: 'joker-1', rank: '★', suit: 'Joker', symbol: '✦', color: 'joker', title: '', subtitle: '', lines: Array(8).fill(''), image: '' });
  cards.push({ id: 'joker-2', rank: '★', suit: 'Joker', symbol: '✧', color: 'joker', title: '', subtitle: '', lines: Array(8).fill(''), image: '' });
  return cards;
}
const defaultCards = buildDeck();
function normalizeDeck(input) {
  const cards = Array.isArray(input.cards) && input.cards.length === 54 ? input.cards : defaultCards;
  const incomingStyle = input.textStyle || DEFAULT_TEXT_STYLE;
  const textStyle = { ...DEFAULT_TEXT_STYLE };
  for (const key of ['titleFont', 'subtitleFont', 'bodyFont']) if (FONTS.includes(incomingStyle[key])) textStyle[key] = incomingStyle[key];
  for (const key of ['titleColor', 'subtitleColor', 'bodyColor']) if (/^#[0-9a-f]{6}$/i.test(incomingStyle[key] || '')) textStyle[key] = incomingStyle[key];
  for (const [key, [min, max]] of Object.entries(SIZE_RANGES)) { const size = Number(incomingStyle[key]); if (Number.isFinite(size) && size >= min && size <= max) textStyle[key] = size; }
  const lineSpacing = Number(incomingStyle.lineSpacing); if (Number.isFinite(lineSpacing) && lineSpacing >= 0.8 && lineSpacing <= 2.5) textStyle.lineSpacing = lineSpacing;
  if (['left', 'center', 'right', 'justify'].includes(incomingStyle.bodyAlign)) textStyle.bodyAlign = incomingStyle.bodyAlign;
  const opacity = Number(input.frontBackgroundOpacity);
  return { name: String(input.name || 'Untitled deck').slice(0, 40), deckColor: /^#[0-9a-f]{6}$/i.test(input.deckColor || '') ? input.deckColor : DEFAULT_DECK_COLOR, textStyle, backImage: typeof input.backImage === 'string' ? input.backImage : '', frontBackgroundImage: typeof input.frontBackgroundImage === 'string' ? input.frontBackgroundImage : '', frontBackgroundOpacity: Number.isFinite(opacity) ? Math.max(0, Math.min(100, opacity)) : 7, darkMode: input.darkMode === undefined ? true : Boolean(input.darkMode), updatedAt: input.updatedAt || null, cards: cards.map((card, i) => ({ ...defaultCards[i], ...card, lines: Array.isArray(card.lines) ? [...card.lines, '', '', '', '', '', '', '', ''].slice(0, 8).map(v => String(v || '')) : Array(8).fill('') })) };
}
function started(card) { return Boolean(card.title.trim() || card.subtitle.trim() || card.lines.some(line => line.trim()) || card.image); }
function applyTheme() {
  document.documentElement.style.setProperty('--deck', deck.deckColor);
  document.documentElement.style.setProperty('--deck-light', `${deck.deckColor}22`);
  const style = deck.textStyle || DEFAULT_TEXT_STYLE;
  document.documentElement.style.setProperty('--card-title-font', `'${style.titleFont}', Georgia, serif`);
  document.documentElement.style.setProperty('--card-subtitle-font', `'${style.subtitleFont}', Arial, sans-serif`);
  document.documentElement.style.setProperty('--card-body-font', `'${style.bodyFont}', Arial, sans-serif`);
  document.documentElement.style.setProperty('--card-title-color', style.titleColor);
  document.documentElement.style.setProperty('--card-subtitle-color', style.subtitleColor);
  document.documentElement.style.setProperty('--card-body-color', style.bodyColor);
  document.documentElement.style.setProperty('--card-title-size', `${style.titleSize * 4 / 3}px`);
  document.documentElement.style.setProperty('--card-subtitle-size', `${style.subtitleSize * 4 / 3}px`);
  document.documentElement.style.setProperty('--card-body-size', `${style.bodySize * 4 / 3}px`);
  document.documentElement.style.setProperty('--card-line-spacing', style.lineSpacing);
  document.documentElement.style.setProperty('--front-watermark', deck.frontBackgroundImage ? `url("${deck.frontBackgroundImage}")` : 'none');
  document.documentElement.style.setProperty('--watermark-opacity', String(deck.frontBackgroundOpacity / 100));
  document.documentElement.style.setProperty('--card-body-align', deck.textStyle.bodyAlign);
  $('styleMeta').textContent = 'Personalized deck style';
  $('breadcrumbDeck').textContent = deck.name;
  document.querySelector('.deck-emblem').textContent = '✦';
  document.querySelector('.back-design-preview').style.setProperty('--back-color', deck.deckColor);
  document.body.classList.toggle('dark', deck.darkMode);
  updateBackPreview();
  updateFrontWatermarkPreview();
  renderTextControls();
}
function updateBackPreview() {
  const hasImage = Boolean(deck.backImage);
  $('backDesignImage').src = deck.backImage || '';
  $('backDesignPreview').classList.toggle('has-image', hasImage);
}
function updateFrontWatermarkPreview() {
  const hasImage = Boolean(deck.frontBackgroundImage);
  $('frontWatermarkImage').src = deck.frontBackgroundImage || '';
  $('frontWatermarkPreview').classList.toggle('has-image', hasImage);
  $('frontWatermarkOpacity').value = deck.frontBackgroundOpacity;
  $('frontWatermarkOpacityLabel').textContent = `${deck.frontBackgroundOpacity}%`;
  document.documentElement.style.setProperty('--front-watermark', deck.frontBackgroundImage ? `url("${deck.frontBackgroundImage}")` : 'none');
  document.documentElement.style.setProperty('--watermark-opacity', String(deck.frontBackgroundOpacity / 100));
}
function renderGrid() {
  const grid = $('cardGrid'); grid.replaceChildren();
  const query = $('searchInput').value.trim().toLowerCase();
  let visible = 0;
  deck.cards.forEach((card, index) => {
    const hasStarted = started(card);
    if (filter === 'started' && !hasStarted || filter === 'empty' && hasStarted) return;
    const label = `${card.rank} ${card.suit}`;
    if (query && !`${label} ${card.title} ${card.subtitle}`.toLowerCase().includes(query)) return;
    visible++;
    const button = document.createElement('button'); button.className = `mini-card ${card.color} ${hasStarted ? '' : 'empty'}`; button.type = 'button'; button.setAttribute('aria-label', `${label}${card.title ? `, ${card.title}` : ''}`); button.addEventListener('click', () => openEditor(index));
    const indexLabel = document.createElement('span'); indexLabel.className = 'card-index'; indexLabel.textContent = String(index + 1).padStart(2, '0'); button.append(indexLabel);
    const rank = document.createElement('span'); rank.className = 'rank'; rank.textContent = card.rank; button.append(rank);
    const suit = document.createElement('span'); suit.className = 'suit'; suit.textContent = card.symbol; button.append(suit);
    const opposite = document.createElement('span'); opposite.className = 'mini-opposite-corner'; opposite.textContent = `${card.rank}${card.symbol}`; button.append(opposite);
    const art = document.createElement('span'); art.className = `mini-art ${card.image ? 'has-image' : ''}`; let cardImage = null;
    if (card.image) { cardImage = document.createElement('img'); cardImage.src = card.image; cardImage.alt = ''; cardImage.addEventListener('load', () => fitArtworkImage(cardImage, art), { once: true }); art.append(cardImage); } else { const placeholder = document.createElement('span'); placeholder.textContent = card.suit === 'Joker' ? '✦' : card.symbol; art.append(placeholder); }
    button.append(art);
    const name = document.createElement('span'); name.className = 'mini-title'; const title = document.createElement('strong'); title.textContent = card.title || label; const subtitle = document.createElement('small'); subtitle.textContent = card.subtitle || (card.suit === 'Joker' ? 'Wild card' : 'Add a story'); name.append(title, subtitle); button.append(name);
    if (hasStarted) { const mark = document.createElement('span'); mark.className = 'complete-mark'; mark.textContent = '✓'; button.append(mark); }
    grid.append(button);
    if (cardImage?.complete && cardImage.naturalWidth) requestAnimationFrame(() => fitArtworkImage(cardImage, art));
  });
  if (!visible) { const empty = document.createElement('p'); empty.className = 'empty-message'; empty.textContent = 'No cards match your search.'; grid.append(empty); }
  updateProgress();
}
function fitArtworkImage(image, container) {
  const frame = container.getBoundingClientRect();
  if (!frame.width || !frame.height || !image.naturalWidth || !image.naturalHeight) return;
  const scale = Math.min(frame.width / image.naturalWidth, frame.height / image.naturalHeight);
  image.style.setProperty('--fit-width', `${image.naturalWidth * scale}px`);
  image.style.setProperty('--fit-height', `${image.naturalHeight * scale}px`);
  image.classList.add('art-fitted');
}
function updateProgress() {
  const count = deck.cards.filter(started).length, percent = Math.round(count / 54 * 100);
  $('completionText').textContent = `${count} of 54 cards started`;
  $('progressPercent').textContent = `${percent}%`; $('progressBar').style.width = `${percent}%`;
  $('navCount').textContent = `${count}/54`;
  const summary = deckSummaries.find(item => item.id === deckId);
  if (summary) { summary.name = deck.name; summary.started = count; }
  renderDeckList();
}
function renderDeckList() {
  const list = $('deckList'); list.replaceChildren();
  deckSummaries.forEach(item => {
    const button = document.createElement('button'); button.type = 'button'; button.className = `deck-list-item ${item.id === deckId ? 'active' : ''}`; button.title = item.name;
    const cover = document.createElement('span'); cover.className = 'deck-list-cover'; cover.textContent = '✦';
    const info = document.createElement('span'); info.className = 'deck-list-info';
    const name = document.createElement('strong'); name.textContent = item.name;
    const detail = document.createElement('small'); detail.textContent = `${item.started || 0}/54 cards started`;
    info.append(name, detail); button.append(cover, info); button.addEventListener('click', () => switchDeck(item.id)); list.append(button);
  });
  $('deckLibraryCount').textContent = String(deckSummaries.length);
}
function updatePreview() {
  const card = deck.cards[selected];
  $('editorTitle').textContent = `${card.rank} of ${card.suit}`;
  $('previewRank').textContent = card.rank; $('previewSuit').textContent = card.symbol;
  $('previewRankBottom').textContent = card.rank; $('previewSuitBottom').textContent = card.symbol;
  $('cardPreview').className = `playing-card ${card.color}`;
  $('titleInput').value = card.title; $('subtitleInput').value = card.subtitle;
  $('previewTitle').textContent = card.title || 'A Story Begins'; $('previewSubtitle').textContent = card.subtitle || 'A subtitle goes here';
  const previewImage = $('previewImage');
  previewImage.removeAttribute('style');
  previewImage.classList.remove('art-fitted');
  previewImage.onload = () => fitArtworkImage(previewImage, $('previewArt'));
  previewImage.src = card.image || ''; $('previewArt').classList.toggle('has-image', Boolean(card.image));
  if (previewImage.complete && previewImage.naturalWidth) requestAnimationFrame(() => fitArtworkImage(previewImage, $('previewArt')));
  const previewLines = $('previewLines'); previewLines.replaceChildren();
  card.lines.forEach((value, i) => { const line = document.createElement('div'); line.className = 'preview-line'; line.textContent = value || `Story line ${i + 1}`; previewLines.append(line); });
  const fields = $('storyFields'); fields.replaceChildren();
  card.lines.forEach((value, lineIndex) => {
    const input = document.createElement('input'); input.maxLength = 90; input.placeholder = `Line ${lineIndex + 1}`; input.value = value; input.setAttribute('aria-label', `Story line ${lineIndex + 1}`);
    input.addEventListener('input', () => { card.lines[lineIndex] = input.value; updatePreviewText(card); renderGrid(); queueSave(); }); fields.append(input);
  });
  $('editorPosition').textContent = `${selected + 1} of 54`;
}
function updatePreviewText(card) { $('previewTitle').textContent = card.title || 'A Story Begins'; $('previewSubtitle').textContent = card.subtitle || 'A subtitle goes here'; }
function openEditor(index) { selected = index; updatePreview(); $('editorBackdrop').classList.add('open'); $('editorBackdrop').setAttribute('aria-hidden', 'false'); requestAnimationFrame(() => fitArtworkImage($('previewImage'), $('previewArt'))); }
function closeEditor() { $('editorBackdrop').classList.remove('open'); $('editorBackdrop').setAttribute('aria-hidden', 'true'); }
function setCardField(field, value) { deck.cards[selected][field] = value; updatePreviewText(deck.cards[selected]); renderGrid(); queueSave(); }
function queueSave() {
  $('saveStatus').textContent = 'Saving…'; $('saveStatus').previousElementSibling.style.background = '#d0a45d'; clearTimeout(saveTimer); saveTimer = setTimeout(saveDeck, 450);
}
async function saveDeck() {
  if (!deckId) return;
  const saveId = deckId;
  deck.updatedAt = new Date().toISOString();
  try {
    const response = await fetch(`/api/decks/${encodeURIComponent(saveId)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(deck) });
    if (!response.ok) throw new Error('Save failed');
    $('saveStatus').textContent = 'All changes saved'; $('saveStatus').previousElementSibling.style.background = '#82a58a';
    await refreshDeckList();
  } catch { $('saveStatus').textContent = 'Save unavailable'; $('saveStatus').previousElementSibling.style.background = '#c87d6b'; }
}
function toast(message) { const el = $('toast'); el.textContent = message; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2400); }
function saveImageAsset(dataUrl, suffix) {
  if (!dataUrl) { toast('Upload an image first.'); return; }
  const mime = dataUrl.match(/^data:image\/([^;,]+)/i)?.[1]?.toLowerCase() || 'png';
  const extension = mime === 'jpeg' ? 'jpg' : mime.replace('svg+xml', 'svg');
  const safeName = deck.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'deck';
  const link = document.createElement('a'); link.href = dataUrl; link.download = `${safeName}-${suffix}.${extension}`; link.click();
  toast(`${suffix === 'front-watermark' ? 'Front watermark' : 'Card back'} image saved.`);
}
async function refreshDeckList() {
  const response = await fetch('/api/decks'); if (!response.ok) throw new Error('Could not load deck list.');
  const data = await response.json(); deckSummaries = data.decks || []; renderDeckList();
}
async function loadDeck(id) {
  const response = await fetch(`/api/decks/${encodeURIComponent(id)}`); if (!response.ok) throw new Error('Could not open this deck.');
  deck = normalizeDeck(await response.json()); deckId = id; selected = 0;
  $('deckName').value = deck.name; applyTheme(); renderGrid(); renderDeckList();
  localStorage.setItem('cardStudio.currentDeck', deckId);
  $('saveStatus').textContent = 'All changes saved'; $('saveStatus').previousElementSibling.style.background = '#82a58a';
}
async function switchDeck(id) {
  if (id === deckId) return;
  clearTimeout(saveTimer); await saveDeck();
  try { await loadDeck(id); } catch { toast('Could not open that deck.'); }
}
async function createDeckFile(name, sourceDeck) {
  const newDeck = normalizeDeck(JSON.parse(JSON.stringify(sourceDeck)));
  newDeck.name = name; newDeck.updatedAt = new Date().toISOString();
  const response = await fetch('/api/decks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, deck: newDeck }) });
  const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Could not create deck.');
  await refreshDeckList(); await loadDeck(result.id); return result;
}
function openSaveAs() {
  $('saveAsName').value = `${deck.name} copy`.slice(0, 40);
  $('saveAsBackdrop').classList.add('open'); $('saveAsBackdrop').setAttribute('aria-hidden', 'false');
  $('saveAsName').focus(); $('saveAsName').select();
}
function closeSaveAs() { $('saveAsBackdrop').classList.remove('open'); $('saveAsBackdrop').setAttribute('aria-hidden', 'true'); }
async function confirmSaveAs() {
  const name = $('saveAsName').value.trim(); if (!name) { $('saveAsName').focus(); return; }
  clearTimeout(saveTimer); await saveDeck();
  try { await createDeckFile(name, deck); closeSaveAs(); toast(`Created “${name}”.`); }
  catch (error) { toast(error.message || 'Could not create deck.'); }
}
async function importDeckFile(file) {
  const imported = JSON.parse(await file.text());
  if (!Array.isArray(imported.cards) || imported.cards.length !== 54) throw new Error('Choose a valid 54-card deck JSON file.');
  const name = String(imported.name || file.name.replace(/\.json$/i, '')).slice(0, 40);
  return createDeckFile(name, normalizeDeck(imported));
}
function roundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath(); ctx.roundRect(x, y, width, height, radius);
}
function wrapTextLines(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/); let line = '', lines = [];
  for (const word of words) { const next = line ? `${line} ${word}` : word; if (ctx.measureText(next).width > maxWidth && line) { lines.push(line); line = word; } else line = next; }
  if (line) lines.push(line);
  return lines;
}
function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 2) {
  const lines = wrapTextLines(ctx, text, maxWidth);
  lines.slice(0, maxLines).forEach((item, i) => ctx.fillText(item, x, y + i * lineHeight));
  return Math.min(lines.length, maxLines);
}
function drawJustifiedText(ctx, text, x, y, width) {
  const words = String(text).trim().split(/\s+/).filter(Boolean);
  if (words.length < 2) { ctx.fillText(text, x, y); return; }
  const textWidth = words.reduce((sum, word) => sum + ctx.measureText(word).width, 0);
  const gap = Math.max(0, (width - textWidth) / (words.length - 1));
  let position = x;
  words.forEach((word, index) => { ctx.fillText(word, position, y); position += ctx.measureText(word).width + (index < words.length - 1 ? gap : 0); });
}
async function saveCardImage() {
  await document.fonts.ready;
  await Promise.all([deck.textStyle.titleFont, deck.textStyle.subtitleFont, deck.textStyle.bodyFont].map(font => document.fonts.load(`12px "${font}"`)));
  const card = deck.cards[selected], canvas = document.createElement('canvas'); canvas.width = 750; canvas.height = 1050;
  const ctx = canvas.getContext('2d'), ink = card.color === 'red' ? '#a94342' : card.color === 'black' ? '#303733' : deck.deckColor;
  ctx.fillStyle = '#fffdf7'; roundedRect(ctx, 2, 2, 746, 1046, 34); ctx.fill();
  if (deck.frontBackgroundImage) {
    try {
      const watermark = new Image(); watermark.src = deck.frontBackgroundImage; await watermark.decode();
      const inset = 3, areaW = 750 - inset * 2, areaH = 1050 - inset * 2, scale = Math.max(areaW / watermark.width, areaH / watermark.height), w = watermark.width * scale, h = watermark.height * scale;
      const watermarkCanvas = document.createElement('canvas'); watermarkCanvas.width = areaW; watermarkCanvas.height = areaH;
      const watermarkCtx = watermarkCanvas.getContext('2d'); watermarkCtx.drawImage(watermark, (areaW - w) / 2, (areaH - h) / 2, w, h);
      watermarkCtx.globalCompositeOperation = 'destination-in';
      const fade = .08, horizontal = watermarkCtx.createLinearGradient(0, 0, areaW, 0);
      horizontal.addColorStop(0, 'rgba(0,0,0,0)'); horizontal.addColorStop(fade, '#000'); horizontal.addColorStop(1 - fade, '#000'); horizontal.addColorStop(1, 'rgba(0,0,0,0)');
      watermarkCtx.fillStyle = horizontal; watermarkCtx.fillRect(0, 0, areaW, areaH);
      const vertical = watermarkCtx.createLinearGradient(0, 0, 0, areaH);
      vertical.addColorStop(0, 'rgba(0,0,0,0)'); vertical.addColorStop(fade, '#000'); vertical.addColorStop(1 - fade, '#000'); vertical.addColorStop(1, 'rgba(0,0,0,0)');
      watermarkCtx.fillStyle = vertical; watermarkCtx.fillRect(0, 0, areaW, areaH);
      ctx.save(); roundedRect(ctx, 2, 2, 746, 1046, 34); ctx.clip(); ctx.globalAlpha = deck.frontBackgroundOpacity / 100; ctx.drawImage(watermarkCanvas, inset, inset); ctx.restore();
    } catch { }
  }
  ctx.strokeStyle = '#b6ad9a'; ctx.lineWidth = 14; roundedRect(ctx, 9, 9, 732, 1032, 30); ctx.stroke();
  const artX = 70, artY = 120, artW = 610, artH = 390;
  if (!card.image) { ctx.fillStyle = '#efede5'; roundedRect(ctx, artX, artY, artW, artH, 18); ctx.fill(); }
  if (card.image) {
    try {
      const image = new Image(); image.src = card.image; await image.decode();
      const scale = Math.min(artW / image.width, artH / image.height), w = image.width * scale, h = image.height * scale;
      const artCanvas = document.createElement('canvas'); artCanvas.width = Math.max(1, Math.ceil(w)); artCanvas.height = Math.max(1, Math.ceil(h));
      const artCtx = artCanvas.getContext('2d'); artCtx.drawImage(image, 0, 0, artCanvas.width, artCanvas.height);
      const pixels = artCtx.getImageData(0, 0, artCanvas.width, artCanvas.height), fadeX = Math.max(1, artCanvas.width * .06), fadeY = Math.max(1, artCanvas.height * .06);
      const smooth = value => { const t = Math.max(0, Math.min(1, value)); return t * t * (3 - 2 * t); };
      for (let y = 0; y < artCanvas.height; y++) for (let x = 0; x < artCanvas.width; x++) {
        const xFade = smooth(Math.min(x / fadeX, (artCanvas.width - 1 - x) / fadeX));
        const yFade = smooth(Math.min(y / fadeY, (artCanvas.height - 1 - y) / fadeY));
        pixels.data[(y * artCanvas.width + x) * 4 + 3] *= xFade * yFade;
      }
      artCtx.putImageData(pixels, 0, 0);
      ctx.save(); roundedRect(ctx, artX, artY, artW, artH, 18); ctx.clip(); ctx.drawImage(artCanvas, artX + (artW - w) / 2, artY + (artH - h) / 2, w, h); ctx.restore();
    } catch { }
  } else { ctx.fillStyle = deck.deckColor; ctx.textAlign = 'center'; ctx.font = '100px Georgia'; ctx.fillText(card.symbol, 375, 365); }
  ctx.fillStyle = ink; ctx.font = 'bold 56px Georgia'; ctx.textAlign = 'left'; ctx.fillText(card.rank, 42, 80); ctx.font = '48px Georgia'; ctx.fillText(card.symbol, 45, 130);
  const type = deck.textStyle || DEFAULT_TEXT_STYLE;
  const titlePx = type.titleSize * 300 / 72, subtitlePx = type.subtitleSize * 300 / 72, bodyPx = type.bodySize * 300 / 72;
  ctx.textAlign = 'center'; ctx.fillStyle = type.titleColor; ctx.font = `bold ${titlePx}px "${type.titleFont}"`; const titleLines = drawWrappedText(ctx, card.title || `${card.rank} of ${card.suit}`, 375, 575, 610, titlePx * 1.12, 2);
  const subtitleY = 575 + titleLines * titlePx * 1.12 + 12;
  ctx.fillStyle = type.subtitleColor; ctx.font = `${subtitlePx}px "${type.subtitleFont}"`; const subtitleLines = drawWrappedText(ctx, card.subtitle, 375, subtitleY, 610, subtitlePx * 1.15, 2);
  ctx.font = `${bodyPx}px "${type.bodyFont}"`;
  const bodyY = subtitleY + subtitleLines * subtitlePx * 1.15 + 20, bodyStep = bodyPx * type.lineSpacing;
  let storyY = bodyY;
  const storyLines = card.lines.map((line, index) => ({ line, index })).filter(entry => entry.line.trim());
  storyLines.forEach(({ line, index }) => {
    const lineRight = index === 5 || index === 6 ? 670 : 700;
    const lineWidth = lineRight - 50;
    ctx.save(); ctx.beginPath(); ctx.rect(50, storyY - bodyPx, lineWidth, bodyPx * 1.5); ctx.clip();
    ctx.fillStyle = type.bodyColor;
    if (type.bodyAlign === 'justify') { ctx.textAlign = 'left'; drawJustifiedText(ctx, line, 50, storyY, lineWidth); }
    else { ctx.textAlign = type.bodyAlign; ctx.fillText(line, type.bodyAlign === 'center' ? 50 + lineWidth / 2 : type.bodyAlign === 'right' ? lineRight : 50, storyY); }
    ctx.restore();
    ctx.strokeStyle = '#dddcd3'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(50, storyY + 9); ctx.lineTo(lineRight, storyY + 9); ctx.stroke();
    storyY += bodyStep;
  });
  ctx.save(); ctx.translate(710, 970); ctx.rotate(Math.PI); ctx.fillStyle = ink; ctx.textAlign = 'left'; ctx.font = 'bold 56px Georgia'; ctx.fillText(card.rank, 0, 0); ctx.font = '48px Georgia'; ctx.fillText(card.symbol, 3, 50); ctx.restore();
  const link = document.createElement('a'); link.download = `${card.rank}-${card.suit}-card.png`.toLowerCase().replace(/[^a-z0-9.-]+/g, '-'); link.href = canvas.toDataURL('image/png'); link.click(); toast('High-resolution card image saved.');
}
function renderTextControls() {
  const style = deck.textStyle || DEFAULT_TEXT_STYLE;
  $('deckColorControl').value = deck.deckColor;
  for (const [key, min, max] of [['title', ...SIZE_RANGES.titleSize], ['subtitle', ...SIZE_RANGES.subtitleSize], ['body', ...SIZE_RANGES.bodySize]]) {
    const row = $(`${key}FontControl`).closest('.type-control-row');
    if (!$(`${key}SizeControl`)) {
      const label = document.createElement('label'); label.className = 'type-size-control';
      const input = document.createElement('input'); input.id = `${key}SizeControl`; input.type = 'number'; input.min = min; input.max = max; input.step = '0.5'; input.setAttribute('aria-label', `${key} font size in points`);
      const unit = document.createElement('span'); unit.textContent = 'pt'; label.append(input, unit); row.append(label);
    }
  }
  for (const key of ['titleFont', 'subtitleFont', 'bodyFont']) {
    const select = $(`${key}Control`); if (!select) continue;
    if (select.options.length !== FONTS.length) { select.replaceChildren(...FONTS.map(font => { const option = document.createElement('option'); option.value = font; option.textContent = font; option.style.fontFamily = font; return option; })); }
    select.value = style[key];
  }
  for (const key of ['titleColor', 'subtitleColor', 'bodyColor', 'titleSize', 'subtitleSize', 'bodySize', 'lineSpacing']) { const input = $(`${key}Control`); if (input) input.value = style[key]; }
  const bodyRow = $('bodyFontControl').closest('.type-control-row');
  if (!$('lineSpacingRow')) {
    const row = document.createElement('div'); row.className = 'type-control-row spacing-row'; row.id = 'lineSpacingRow';
    const label = document.createElement('strong'); label.textContent = 'Story line spacing';
    const input = document.createElement('input'); input.id = 'lineSpacingControl'; input.type = 'number'; input.min = '0.8'; input.max = '2.5'; input.step = '0.1'; input.setAttribute('aria-label', 'Story line spacing');
    const unit = document.createElement('span'); unit.textContent = '×'; row.append(label, input, unit); bodyRow.after(row);
  }
  $('lineSpacingControl').value = style.lineSpacing;
  if (!$('bodyAlignRow')) {
    const row = document.createElement('div'); row.className = 'type-control-row spacing-row'; row.id = 'bodyAlignRow';
    const label = document.createElement('strong'); label.textContent = 'Story line alignment';
    const select = document.createElement('select'); select.id = 'bodyAlignControl'; select.setAttribute('aria-label', 'Story line alignment');
    for (const [value, text] of [['left', 'Align left'], ['center', 'Center'], ['right', 'Align right'], ['justify', 'Justify']]) { const option = document.createElement('option'); option.value = value; option.textContent = text; select.append(option); }
    row.append(label, select); $('lineSpacingRow').after(row);
  }
  $('bodyAlignControl').value = style.bodyAlign || 'left';
}
function openStyle() { $('styleDeckName').value = deck.name; renderTextControls(); $('styleBackdrop').classList.add('open'); $('styleBackdrop').setAttribute('aria-hidden', 'false'); }
function closeStyle() { $('styleBackdrop').classList.remove('open'); $('styleBackdrop').setAttribute('aria-hidden', 'true'); }
function compressImage(file) {
  return new Promise((resolve, reject) => { const reader = new FileReader(); reader.onerror = reject; reader.onload = () => { const image = new Image(); image.onerror = reject; image.onload = () => { const scale = Math.min(1, 1200 / Math.max(image.width, image.height)); const canvas = document.createElement('canvas'); canvas.width = Math.round(image.width * scale); canvas.height = Math.round(image.height * scale); canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height); resolve(canvas.toDataURL('image/jpeg', .84)); }; image.src = reader.result; }; reader.readAsDataURL(file); });
}
async function init() {
  try {
    await refreshDeckList();
    if (!deckSummaries.length) await createDeckFile('My first deck', { ...deck, cards: defaultCards });
    else {
      const remembered = localStorage.getItem('cardStudio.currentDeck');
      const initial = deckSummaries.some(item => item.id === remembered) ? remembered : deckSummaries[0].id;
      await loadDeck(initial);
    }
  } catch {
    deck = normalizeDeck({ ...deck, cards: defaultCards }); deckId = null;
    $('saveStatus').textContent = 'Start with the local launcher';
    applyTheme(); renderGrid();
  }
  $('deckName').addEventListener('input', () => { deck.name = $('deckName').value.slice(0, 40); applyTheme(); queueSave(); });
  $('titleInput').addEventListener('input', e => setCardField('title', e.target.value));
  $('subtitleInput').addEventListener('input', e => setCardField('subtitle', e.target.value));
  $('imageInput').addEventListener('change', async e => { const file = e.target.files[0]; if (!file) return; try { deck.cards[selected].image = await compressImage(file); updatePreview(); renderGrid(); queueSave(); toast('Artwork added to this card.'); } catch { toast('This image could not be opened.'); } e.target.value = ''; });
  $('backImageInput').addEventListener('change', async e => { const file = e.target.files[0]; if (!file) return; try { deck.backImage = await compressImage(file); updateBackPreview(); queueSave(); toast('Shared card back updated.'); } catch { toast('This image could not be opened.'); } e.target.value = ''; });
  $('removeBackImage').addEventListener('click', () => { deck.backImage = ''; updateBackPreview(); queueSave(); });
  $('saveBackImage').addEventListener('click', () => saveImageAsset(deck.backImage, 'card-back'));
  $('frontWatermarkInput').addEventListener('change', async e => { const file = e.target.files[0]; if (!file) return; try { deck.frontBackgroundImage = await compressImage(file); updateFrontWatermarkPreview(); queueSave(); toast('Front watermark updated.'); } catch { toast('This image could not be opened.'); } e.target.value = ''; });
  $('removeFrontWatermark').addEventListener('click', () => { deck.frontBackgroundImage = ''; updateFrontWatermarkPreview(); queueSave(); });
  $('saveFrontWatermark').addEventListener('click', () => saveImageAsset(deck.frontBackgroundImage, 'front-watermark'));
  $('frontWatermarkOpacity').addEventListener('input', e => { deck.frontBackgroundOpacity = Number(e.target.value); updateFrontWatermarkPreview(); queueSave(); });
  $('removeImage').addEventListener('click', () => { deck.cards[selected].image = ''; updatePreview(); renderGrid(); queueSave(); });
  $('previousCard').addEventListener('click', () => { selected = (selected + 53) % 54; updatePreview(); }); $('nextCard').addEventListener('click', () => { selected = (selected + 1) % 54; updatePreview(); });
  $('searchInput').addEventListener('input', renderGrid);
  $('filterButton').addEventListener('click', () => $('filterMenu').classList.toggle('open'));
  $('filterMenu').addEventListener('click', e => { const button = e.target.closest('[data-filter]'); if (!button) return; filter = button.dataset.filter; $('filterButton').innerHTML = `${button.textContent} <span>⌄</span>`; $('filterMenu').classList.remove('open'); renderGrid(); });
  $('saveAsButton').addEventListener('click', openSaveAs); $('confirmSaveAs').addEventListener('click', confirmSaveAs);
  $('saveAsName').addEventListener('keydown', e => { if (e.key === 'Enter') confirmSaveAs(); });
  $('importButton').addEventListener('click', () => $('importFile').click());
  $('importFile').addEventListener('change', async e => { const file = e.target.files[0]; if (!file) return; try { await importDeckFile(file); toast(`Imported “${deck.name}”.`); } catch (error) { toast(error.message || 'Choose a valid 54-card deck JSON file.'); } e.target.value = ''; });
  $('themeToggle').addEventListener('click', () => { deck.darkMode = !deck.darkMode; applyTheme(); queueSave(); });
  $('saveCardImage').addEventListener('click', saveCardImage);
  $('themesNav').addEventListener('click', openStyle); $('allCardsNav').addEventListener('click', () => { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  $('myDecksNav').addEventListener('click', () => $('deckList').scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
  $('helpButton').addEventListener('click', () => toast('Choose a deck, add stories and artwork, then customize its design.'));
  $('styleDeckName').addEventListener('input', e => { deck.name = e.target.value.slice(0, 40); $('deckName').value = deck.name; applyTheme(); queueSave(); });
  $('deckColorControl').addEventListener('input', e => { deck.deckColor = e.target.value; applyTheme(); queueSave(); });
  $('bodyAlignControl').addEventListener('change', e => { deck.textStyle.bodyAlign = e.target.value; applyTheme(); queueSave(); });
  for (const [key, label] of [['title', 'Title'], ['subtitle', 'Subtitle'], ['body', 'Story text']]) {
    $(`${key}FontControl`).addEventListener('change', e => { deck.textStyle[`${key}Font`] = e.target.value; applyTheme(); queueSave(); });
    $(`${key}ColorControl`).addEventListener('input', e => { deck.textStyle[`${key}Color`] = e.target.value; applyTheme(); queueSave(); });
    const sizeRange = SIZE_RANGES[`${key}Size`];
    $(`${key}SizeControl`).addEventListener('input', e => { const value = Number(e.target.value); if (!Number.isFinite(value) || value < sizeRange[0] || value > sizeRange[1]) return; deck.textStyle[`${key}Size`] = value; applyTheme(); queueSave(); });
    $(`${key}SizeControl`).addEventListener('change', e => { const value = Number(e.target.value); if (!Number.isFinite(value) || value < sizeRange[0] || value > sizeRange[1]) e.target.value = deck.textStyle[`${key}Size`]; });
  }
  $('lineSpacingControl').addEventListener('input', e => { const value = Number(e.target.value); if (!Number.isFinite(value) || value < 0.8 || value > 2.5) return; deck.textStyle.lineSpacing = value; applyTheme(); queueSave(); });
  $('lineSpacingControl').addEventListener('change', e => { const value = Number(e.target.value); if (!Number.isFinite(value) || value < 0.8 || value > 2.5) e.target.value = deck.textStyle.lineSpacing; });
  document.querySelectorAll('[data-close="editor"]').forEach(button => button.addEventListener('click', closeEditor)); document.querySelectorAll('[data-close="style"]').forEach(button => button.addEventListener('click', closeStyle)); document.querySelectorAll('[data-close="saveas"]').forEach(button => button.addEventListener('click', closeSaveAs));
  [$('editorBackdrop'), $('styleBackdrop'), $('saveAsBackdrop')].forEach(backdrop => backdrop.addEventListener('click', e => { if (e.target === backdrop) { closeEditor(); closeStyle(); closeSaveAs(); } }));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeEditor(); closeStyle(); closeSaveAs(); } });
}
init();
