// Days left until most duties start, 18 months after the Rules of 13 November 2025.
const now = new Date();
const days = Math.round((Date.UTC(2027, 4, 13) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
if (days > 0) {
  document.getElementById('days').textContent = `${days} ${days === 1 ? 'day' : 'days'}`;
  document.getElementById('days-text').textContent = 'until most duties start, around 13 May 2027';
}

const toc = document.getElementById('toc');
if (matchMedia('(max-width: 900px)').matches) toc.open = false;

const query = document.getElementById('q');
const free = document.getElementById('free');
const found = document.getElementById('found');
const others = document.querySelectorAll('main > section:not(.list)');
const lists = document.querySelectorAll('main > section.list');
const form = document.querySelector('.search');
form.hidden = false;
form.addEventListener('submit', (event) => event.preventDefault());

function filter() {
  const words = query.value.toLowerCase().split(/\s+/).filter(Boolean);
  const active = words.length > 0 || free.checked;
  let total = 0;
  for (const section of lists) {
    let shown = 0;
    const name = section.querySelector('h2').textContent;
    for (const item of section.querySelectorAll('.links > li')) {
      const text = `${name} ${item.textContent}`.toLowerCase();
      item.hidden = !words.every((word) => text.includes(word)) || (free.checked && 'seller' in item.dataset);
      if (!item.hidden) shown++;
    }
    section.classList.toggle('filtered', active);
    section.hidden = active && shown === 0;
    for (const list of section.querySelectorAll('.links')) {
      const heading = list.previousElementSibling?.matches('h3') ? list.previousElementSibling : null;
      if (heading) heading.hidden = !list.querySelector('li:not([hidden])');
    }
    total += shown;
  }
  for (const section of others) section.hidden = words.length > 0;
  found.textContent = !active ? '' : total === 0 ? 'No links found. Try a shorter word.' : `${total} ${total === 1 ? 'link' : 'links'} found`;
}
query.addEventListener('input', filter);
free.addEventListener('change', filter);

// A contents link or a question link must work while a search is active.
function open() {
  const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (!target) return;
  if (target.matches('details')) target.open = true;
  if (target.closest('[hidden]')) {
    query.value = '';
    free.checked = false;
    filter();
    target.scrollIntoView();
  }
}
document.addEventListener('click', (event) => {
  if (event.target.closest('a[href^="#"]')) setTimeout(open);
});
addEventListener('hashchange', open);
open();
