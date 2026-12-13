'use strict';
const get = id => document.getElementById(id);
const words = [...document.querySelectorAll('[data-ru]')].map(el => [el, el.textContent]);
const configs = {
  both: ['npx -y skills add lilcipherx/nonudge -g -a claude-code codex -y',
    'Run in a terminal with Node.js 22.20+ and Git. Installs globally. Use /nonudge in Claude Code or $nonudge in Codex.',
    'Выполни в терминале с Node.js 22.20+ и Git. Установка глобальная. Запуск через /nonudge в Claude Code или $nonudge в Codex.'],
  claude: ['claude plugin install nonudge --marketplace lilcipherx/nonudge',
    'Run in a terminal with Claude Code 2.1.292+ and Git. Adds the project marketplace and installs the plugin. Use /nonudge:nonudge.',
    'Выполни в терминале с Claude Code 2.1.292+ и Git. Добавит каталог проекта и установит плагин. Запуск через /nonudge:nonudge.'],
  codex: ['npx -y skills add lilcipherx/nonudge -g -a codex -y',
    'Run in a terminal with Node.js 22.20+ and Git. Installs globally. Start a new Codex session and type $nonudge.',
    'Выполни в терминале с Node.js 22.20+ и Git. Установка глобальная. Начни новую сессию Codex и введи $nonudge.']
};
let ru = new URLSearchParams(location.search).get('lang') === 'ru';
let kept = false;
let copied;
const t = (en, russian) => ru ? russian : en;

function select(group, refresh) {
  const buttons = [...get(group).querySelectorAll('button')];
  for (const button of buttons) {
    button.onclick = () => {
      for (const item of buttons) item.setAttribute('aria-pressed', String(item === button));
      refresh();
    };
  }
}

function install() {
  const target = get('targets').querySelector('[aria-pressed=true]').dataset.target;
  const [command, en, russian] = configs[target];
  get('command').textContent = command;
  get('hint').textContent = t(en, russian);
  get('copy').textContent = t('Copy', 'Копировать');
}

get('copy').onclick = async () => {
  const cmd = get('command');
  const value = cmd.textContent;
  clearTimeout(copied);
  try {
    await navigator.clipboard.writeText(value);
    if (value !== cmd.textContent) return;
    get('copy').textContent = t('Copied ✓', 'Готово ✓');
  } catch {
    const range = document.createRange();
    range.selectNodeContents(cmd);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    get('copy').textContent = t('Copy manually', 'Скопируй текст');
  }
  copied = setTimeout(install, 2400);
};

// Replay the two comparisons from examples/demo.mjs. Only Git shows source
// text. NoNudge itself stores hashes, so its replay shows the report fields.
function replay() {
  const git = get('compare').querySelector('[aria-pressed=true]').dataset.mode === 'git';
  const view = get('rows');
  view.replaceChildren();
  const line = (text, style = '') => {
    const row = document.createElement('div');
    row.className = style;
    row.textContent = text;
    view.append(row);
  };
  if (git) {
    if (kept) line("-export const heading = 'Cart';", 'del');
    line('-export const price = 100;', 'del');
    if (kept) line("+export const heading = 'Friday sale';", 'add');
    line('+export const price = 95;', 'add');
  } else {
    line('status: review');
    line('preexistingChanged: ["cart.mjs"]');
    line('protectedChanged:');
    line(kept ? '  []' : '  ["cart.mjs:1-1"]', kept ? 'add' : 'del');
  }
  const summary = get('verdict');
  const title = document.createElement('strong');
  summary.style.setProperty('--accent', git ? '#f6f8f5' : kept ? '#c1fa69' : '#ffb59d');
  let note;
  if (git) {
    title.textContent = kept ? t('Two changes since the commit', 'Две правки с момента коммита') : t('Only the price changed since the commit', 'С коммита изменилась только цена');
    note = kept ? t('Git shows your heading and the new price together. Which one was there when the task began?', 'Видны и твой заголовок, и новая цена. Какая правка была до начала задачи?') :
      t('The title is back to “Cart”. Git compares against the commit, where it was already “Cart”.', 'Заголовок снова «Cart». Git сравнивает с коммитом, где уже было «Cart».');
  } else {
    title.textContent = kept ? t('Heading preserved', 'Заголовок сохранён') : t('Your uncommitted heading disappeared', 'Твой заголовок пропал');
    note = kept ? t('“Friday sale” survived. The file already had edits, so it still needs review.', '«Friday sale» на месте. В файле уже были правки, поэтому его стоит проверить.') :
      t('The protected first line changed. It said “Friday sale” when the task started. Both totals still passed.', 'В первой строке было «Friday sale». Оба теста суммы прошли, но строка изменилась.');
  }
  summary.replaceChildren(title, document.createTextNode(note));
  get('restore').textContent = kept ? t('Show the lost edit again ↺', 'Вернуться к ошибке ↺') : t('Try the corrected edit →', 'Показать исправление →');
  get('restore').setAttribute('aria-pressed', String(kept));
}
function render() {
  document.documentElement.lang = t('en','ru');
  get('language').lang = t('ru','en');
  get('language').textContent = t('Русский','English');
  for (const [el, en] of words) el.textContent = t(en, el.dataset.ru);
  install();
  replay();
}
get('restore').onclick = () => { kept = !kept; replay(); };
get('language').onclick = () => {
  ru = !ru;
  render();
  const url = new URL(location.href);
  if (ru) url.searchParams.set('lang','ru');
  else url.searchParams.delete('lang');
  history.replaceState(null,'',url);
};
select('targets', install);
select('compare', replay);
render();
