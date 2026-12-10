/* =====================================================================
   LEADERBOARD SCREENS — the "submit your time" box and the leaderboard
   screen with its level tabs. (The HTML is in index.html, the styles at the
   bottom of style.css, all the text in messages.ts.)
   Player names are always shown with textContent, never innerHTML, so a
   name like "<b>hi</b>" shows up as plain text and can't change the page.
   ===================================================================== */
import { LEVELS } from '../config';
import { Sound } from '../sound';
import { $ } from '../utils';
import { getTopTimes, isConfigured, LeaderboardError, submitTime, type TimeRow } from './api';
import { LB_TEXT } from './messages';

const NAME_KEY = 'art-and-flee-name';   // localStorage: the last name you used
const MAX_NAME = 12;

// 83456 ms -> "1:23.45"
export function formatRaceTime(ms: number) {
  const s = Math.floor(ms / 1000);
  const hundredths = Math.floor((ms % 1000) / 10);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
}

// The friendly message for any problem (see messages.ts)
function problemText(err: unknown) {
  if (err instanceof LeaderboardError) return LB_TEXT[err.kind];
  return LB_TEXT.failed;
}

// Remove invisible control characters and spaces at the ends
function cleanName(raw: string) {
  return raw.replace(/\p{Cc}/gu, '').trim();
}

/* ---------------------------------------------------------------------
   SUBMIT BOX — shown on "Heist complete!" and in the newspaper ending
   --------------------------------------------------------------------- */
const form = $('lb-submit') as HTMLFormElement;
const nameInput = $('lb-name') as HTMLInputElement;
const submitBtn = $('lb-submit-btn') as HTMLButtonElement;
const submitMsg = $('lb-submit-msg');
nameInput.maxLength = MAX_NAME;
nameInput.placeholder = LB_TEXT.namePlaceholder;
$('lb-your-time-label').textContent = LB_TEXT.yourTime;

// The finished run waiting to be submitted (null = nothing to submit)
let run: { level: number; timeMs: number } | null = null;
// Your last submitted time, to highlight it on the leaderboard
let lastSent: { level: number; name: string; timeMs: number } | null = null;

// Put the submit box into a screen (container) for a level you just finished.
// level is 1–5, timeMs is your time in milliseconds.
export function showSubmitBox(container: HTMLElement, level: number, timeMs: number, skipped = false) {
  container.append(form);                 // move the one box to this screen
  $('lb-your-time').textContent = formatRaceTime(timeMs);
  submitMsg.textContent = '';
  submitBtn.textContent = LB_TEXT.submit;
  try { nameInput.value = localStorage.getItem(NAME_KEY) ?? ''; } catch { /* no storage, that's fine */ }

  // Can this time go online? If not, explain why and hide the name field.
  const problem = skipped ? LB_TEXT.skipped : !isConfigured() ? LB_TEXT.notConfigured : '';
  form.querySelector('.lb-row')!.classList.toggle('hidden', !!problem);
  submitMsg.textContent = problem;
  run = problem ? null : { level, timeMs };
  submitBtn.disabled = !run;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();                     // don't reload the page
  if (!run) return;
  const name = cleanName(nameInput.value);
  if (!name || [...name].length > MAX_NAME) { submitMsg.textContent = LB_TEXT.nameMissing; nameInput.focus(); return; }
  nameInput.value = name;
  try { localStorage.setItem(NAME_KEY, name); } catch { /* ignore */ }

  Sound.play('click');
  const sending = run;
  run = null;                             // stops double-clicks from sending it twice
  submitBtn.disabled = true;
  submitBtn.textContent = LB_TEXT.sending;
  submitMsg.textContent = '';
  try {
    await submitTime(name, sending.level, sending.timeMs);
    lastSent = { level: sending.level, name, timeMs: sending.timeMs };
    submitBtn.textContent = LB_TEXT.sent;
    submitMsg.textContent = LB_TEXT.sentMessage;
  } catch (err) {
    console.warn('Leaderboard:', err);
    run = sending;                        // let them try again
    submitBtn.disabled = false;
    submitBtn.textContent = LB_TEXT.submit;
    submitMsg.textContent = problemText(err);
  }
});

/* ---------------------------------------------------------------------
   LEADERBOARD SCREEN — top 10 per level. It opens on top of whichever
   screen you came from (main menu, level complete, newspaper), so Back
   just hides it again.
   --------------------------------------------------------------------- */
const screen = $('leaderboard');
const tabsEl = $('lb-tabs'), listEl = $('lb-list'), msgEl = $('lb-msg');
$('lb-title').textContent = LB_TEXT.title;

// One tab per level that has a map
LEVELS.forEach((lv, i) => {
  if (!lv.map) return;
  const tab = document.createElement('button');
  tab.className = 'lb-tab';
  tab.textContent = String(i + 1);
  tab.dataset.level = String(i + 1);
  tab.setAttribute('aria-label', `${LB_TEXT.levelLabel(i + 1)}: ${lv.name}`);
  tab.addEventListener('click', () => { Sound.play('click'); tab.blur(); showLevel(i + 1); });
  tabsEl.append(tab);
});

let shownLevel = 1;
let requestId = 0;    // so an old, slow answer can't replace a newer one

export function openLeaderboard(level = shownLevel) {
  screen.classList.remove('hidden');
  showLevel(level);
}
export function closeLeaderboard() {
  screen.classList.add('hidden');
}
export const isLeaderboardOpen = () => !screen.classList.contains('hidden');

async function showLevel(level: number) {
  shownLevel = level;
  tabsEl.querySelectorAll<HTMLButtonElement>('.lb-tab').forEach(t =>
    t.setAttribute('aria-pressed', String(t.dataset.level === String(level))));
  $('lb-level-name').textContent = `${LB_TEXT.levelLabel(level)} · ${LEVELS[level - 1].name}`;
  listEl.replaceChildren();
  msgEl.textContent = LB_TEXT.loading;

  const id = ++requestId;
  try {
    const rows = await getTopTimes(level);
    if (id !== requestId) return;         // you've switched level since
    msgEl.textContent = rows.length ? '' : LB_TEXT.empty;
    rows.forEach((row, i) => listEl.append(makeRow(row, i + 1, level)));
  } catch (err) {
    if (id !== requestId) return;
    console.warn('Leaderboard:', err);
    msgEl.textContent = problemText(err);
  }
}

// <li><span>1</span><span>Name</span><span>0:42.37</span></li>
function makeRow(row: TimeRow, rank: number, level: number) {
  const li = document.createElement('li');
  const cells = [String(rank), row.name, formatRaceTime(row.time_ms)];
  ['lb-rank', 'lb-player', 'lb-time'].forEach((cls, i) => {
    const span = document.createElement('span');
    span.className = cls;
    span.textContent = cells[i];          // textContent: names are shown as plain text
    li.append(span);
  });
  if (lastSent && lastSent.level === level && lastSent.name === row.name && lastSent.timeMs === row.time_ms) {
    li.classList.add('me');               // your own time gets a gold glow
  }
  return li;
}
