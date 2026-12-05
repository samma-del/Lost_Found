const icons = {
  pin: '<path d="M20 10c0 5-8 10-8 10S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  box: '<path d="M4 8l8-4 8 4v9l-8 4-8-4V8Zm0 0 8 4 8-4m-8 4v9m-4-15 8 4"/>',
  check: '<circle cx="12" cy="12" r="8.5"/><path d="m8 12 2.5 2.5L16 9"/>',
  calendar: '<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 4v4m8-4v4M4 11h16"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  contact: '<rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M6 16a3 3 0 0 1 6 0m2-6h3m-3 4h3"/>',
  layers: '<path d="m3 9 9-5 9 5-9 5-9-5Zm0 4 9 5 9-5m-18 4 9 5 9-5"/>'
};

const icon = name => `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"
    aria-hidden="true">${icons[name]}</svg>`;

const categories = [
  'Электроника', 'Сөмкелер', 'Кілттер', 'Аксессуарлар',
  'Құжаттар', 'Киім', 'Оқу құралдары', 'Басқа'
];

const campusBuildings = {
  main: 'Бас корпус',
  library: 'Кітапхана',
  cafeteria: 'Асхана',
  sports: 'Спорт кешені'
};

const samples = [
  {
    id: 'bag',
    type: 'lost',
    title: 'Көк рюкзак',
    category: 'Сөмкелер',
    location: 'Бас корпус, 2-қабат',
    contact: 'Бас корпус, ақпарат үстелі',
    date: '2026-11-29',
    photo: 'bag',
    description: 'Көк түсті рюкзак. Екінші қабаттағы дәрісханалардың жанында жоғалған.'
  },
  {
    id: 'earbuds',
    type: 'found',
    title: 'Ақ сымсыз құлаққап',
    category: 'Электроника',
    location: 'Кітапхана, оқу залы',
    contact: 'Кітапхана, қабылдау үстелі',
    date: '2026-11-28',
    photo: 'earbuds',
    description: 'Ақ түсті құлаққап қорабымен бірге оқу залындағы үстелден табылды.'
  },
  {
    id: 'keys',
    type: 'found',
    title: 'Брелогы бар кілттер',
    category: 'Кілттер',
    location: 'Асхана, кіреберіс',
    contact: 'Асхана әкімшілігі',
    date: '2026-11-27',
    photo: 'keys',
    description: 'Қоңыр былғары брелогы бар бірнеше кілт. Асхананың кіреберісі маңынан табылды.'
  },
  {
    id: 'wallet',
    type: 'lost',
    title: 'Қоңыр былғары әмиян',
    category: 'Аксессуарлар',
    location: 'Спорт кешені, киім ауыстыратын бөлме',
    contact: 'Спорт кешені, кезекші үстелі',
    date: '2026-11-26',
    photo: 'wallet',
    description: 'Шағын қоңыр былғары әмиян. Киім ауыстыратын бөлмеде жоғалған.'
  }
];

const main = document.querySelector('main');
const dialog = document.querySelector('#detail');
const toast = document.querySelector('#toast');
const storageKey = 'findit-posts-v1';
const statuses = { lost: 'Жоғалған', found: 'Табылған' };
const pages = {
  home: 'Басты бет',
  lost: 'Жоғалған заттар',
  found: 'Табылған заттар',
  add: 'Хабарландыру қосу',
  mine: 'Менің хабарландыруларым',
  messages: 'Хаттар',
  account: 'Аккаунт',
  edit: 'Хабарландыруды өңдеу'
};
let toastTimer;

function readPosts() {
  try {
    const posts = JSON.parse(localStorage.getItem(storageKey) || '[]');
    return Array.isArray(posts) ? posts : [];
  } catch {
    return [];
  }
}

const escapeHTML = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[character]));

const dateFormatter = new Intl.DateTimeFormat('kk-KZ', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC'
});
const formatDate = date => dateFormatter.format(new Date(date));
const categoryOptions = () => categories.map(category => `<option>${category}</option>`).join('');

function photo(item) {
  if (typeof item.image === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(item.image)) {
    return `<div class="photo uploaded"><img alt="Заттың суреті" src="${item.image}"></div>`;
  }

  if (samples.includes(item)) {
    return `<div aria-hidden="true" class="photo product ${item.photo}"></div>`;
  }

  return `<div class="photo" aria-hidden="true">${icon('box')}</div>`;
}

const badge = item => `<span class="badge ${item.type}">${statuses[item.type]}</span>`;
const meta = (name, value) => `<div class="meta">${icon(name)}<span>${escapeHTML(value)}</span></div>`;

function card(item) {
  return `
    <button type="button" class="card" data-id="${escapeHTML(item.id)}">
      ${photo(item)}
      ${badge(item)}
      <div class="card-copy">
        <div class="category">${escapeHTML(item.category)}</div>
        <h3>${escapeHTML(item.title)}</h3>
        ${meta('pin', item.location)}
        ${meta('calendar', formatDate(item.date))}
      </div>
    </button>`;
}

function filters() {
  return `
    <div class="filters">
      <label class="search">
        <span>${icon('search')}</span>
        <input type="search" id="query" aria-label="Заттарды іздеу"
          placeholder="Зат атауын немесе кампустағы орнын іздеңіз">
      </label>
      <select id="category" aria-label="Санатты таңдау">
        <option value="">Барлық санаттар</option>
        ${categoryOptions()}
      </select>
    </div>
    <div id="cards" class="cards" aria-live="polite"></div>`;
}

function metric(symbol, type, count, label) {
  return `
    <div class="metric">
      <span class="metric-icon ${type}">${icon(symbol)}</span>
      <div><strong>${count}</strong><span>${label}</span></div>
    </div>`;
}

function campusMap() {
  const buildings = Object.entries(campusBuildings).map(([id, name]) => `
    <button type="button" data-campus="${id}" aria-pressed="false" aria-controls="cards">
      ${icon('pin')} ${name}
    </button>`).join('');

  return `
    <section class="campus-map" aria-labelledby="campus-title">
      <h2 id="campus-title">Кампус картасы</h2>
      <p>Үлгі схема. Ғимаратты басып, сол жердегі хабарландыруларды қараңыз.</p>
      <div class="campus-plan" role="group" aria-label="Кампус ғимараттары">
        ${buildings}
      </div>
      <button class="button secondary" type="button" data-campus=""
        aria-pressed="true" aria-controls="cards">Барлық орындар</button>
    </section>`;
}

function matchesCampus(location, campusName) {
  if (!campusName) return true;

  const place = location.toLocaleLowerCase('kk').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const name = campusName.toLocaleLowerCase('kk');
  return place === name || place.startsWith(name + ' ');
}

function home(items) {
  return `
    <section class="hero">
      <div class="hero-content">
        <p class="eyebrow">${icon('pin')} УНИВЕРСИТЕТ КАМПУСЫ</p>
        <h1>Затыңызды бірге<br>табайық</h1>
        <p>Кампуста бір зат жоғалттыңыз ба? Хабарландыруларды қарап шығыңыз. Зат тауып алсаңыз, суретін және қай жерден алуға болатынын көрсетіңіз.</p>
        <div class="hero-actions">
          <a class="button secondary" href="#found">${icon('search')} Зат іздеу</a>
          <a class="button outline" href="#add">${icon('plus')} Хабарландыру қосу</a>
        </div>
      </div>
      <div class="hero-art" aria-hidden="true">
        <span class="orbit"></span>
        <span class="art-tile">${icon('search')}</span>
        <span class="art-mini one">${icon('pin')}</span>
        <span class="art-mini two">${icon('box')}</span>
        <span class="star one">✦</span>
        <span class="star two">✦</span>
        <span class="star three">✦</span>
      </div>
    </section>

    <section class="metrics" aria-label="Хабарландырулар саны">
      ${metric('search', 'lost', items.filter(item => item.type === 'lost').length, 'Жоғалған заттар')}
      ${metric('check', 'found', items.filter(item => item.type === 'found').length, 'Табылған заттар')}
      ${metric('layers', '', items.length, 'Барлық хабарландыру')}
    </section>

    ${campusMap()}

    <section aria-labelledby="recent">
      <div class="section-head">
        <div><h2 id="recent">Соңғы хабарландырулар</h2><p>Жоғалған және табылған заттарды шолыңыз.</p></div>
      </div>
      ${filters()}
    </section>`;
}

function formPage() {
  return `
    <div class="page-head">
      <h1>Хабарландыру қосу</h1>
      <p>Заттың қай жерде жоғалғанын немесе табылғанын көрсетіңіз.</p>
    </div>
    <form id="post-form">
      <label>Хабарландыру түрі
        <select name="type" required>
          <option value="lost">Жоғалған</option>
          <option value="found">Табылған</option>
        </select>
      </label>
      <label>Санат
        <select name="category" required>
          <option value="">Санатты таңдаңыз</option>${categoryOptions()}
        </select>
      </label>
      <label class="wide">Заттың атауы
        <input name="title" maxlength="80" required placeholder="Мысалы, көк рюкзак">
      </label>
      <label>Кампустағы орны
        <input name="location" maxlength="100" required placeholder="Мысалы, Бас корпус, 205-аудитория">
      </label>
      <label>Күні<input name="date" type="date" required></label>
      <label class="wide">Сипаттамасы
        <textarea name="description" maxlength="600" required placeholder="Түсін және ерекше белгілерін жазыңыз"></textarea>
      </label>
      <label class="wide">Заттың суреті (міндетті емес)
        <input type="file" name="image" accept="image/jpeg,image/png,image/webp" aria-describedby="image-help">
      </label>
      <p class="wide form-note" id="image-help">JPG, PNG немесе WebP, 5 МБ дейін.</p>
      <label class="wide">Кампустағы байланыс орны
        <input name="contact" maxlength="150" required placeholder="Мысалы, Кітапхана, қабылдау үстелі" aria-describedby="contact-help">
      </label>
      <p class="wide form-note" id="contact-help">Зат туралы сұрай алатын университет бөлімін немесе қабылдау орнын жазыңыз.</p>
      <p class="wide form-note">Хабарландыру осы браузерде сақталады.</p>
      <p class="wide form-error" role="alert"></p>
      <button class="button primary wide" type="submit">${icon('plus')} Хабарландыруды қосу</button>
    </form>`;
}

async function prepareImage(file) {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

  if (!allowedTypes.includes(file.type) || file.size > 5 * 1024 * 1024) {
    throw new Error('JPG, PNG немесе WebP форматындағы 5 МБ дейінгі суретті таңдаңыз.');
  }

  const url = URL.createObjectURL(file);

  try {
    const image = new Image();
    image.src = url;
    await image.decode();

    const scale = Math.min(1, 720 / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));

    const context = canvas.getContext('2d', { alpha: false });
    context.fillStyle = '#f8f7fc';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.78);
  } catch {
    throw new Error('Суретті ашу мүмкін болмады. Басқа файл таңдаңыз.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

function bindForm(editing = null) {
  const form = document.querySelector('#post-form');
  const fields = form.elements;
  const submit = form.querySelector('button[type=submit]');
  const error = form.querySelector('.form-error');
  const today = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Qyzylorda'
  }).format(new Date());

  fields.date.max = today;
  fields.date.value = editing?.date || today;

  if (editing) {
    for (const name of ['type', 'category', 'title', 'location', 'description', 'contact']) {
      fields[name].value = editing[name] || '';
    }
    submit.textContent = 'Өзгерістерді сақтау';
  }

  const notes = [...form.querySelectorAll('.form-note')];
  const storageNote = notes.at(-1);
  if (storageNote) {
    storageNote.textContent = editing && !editing.ownerId
      ? 'Бұл хабарландыру осы браузерде сақталады.'
      : 'Бұл хабарландыруды аккаунтқа кірген басқа адамдар көре алады.';
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;

    const cloud = window.findItCloud;
    const localEdit = editing && !editing.ownerId;

    error.replaceChildren();

    if (!localEdit && !cloud?.user) {
      const link = document.createElement('a');
      link.href = '#account';
      link.textContent = 'Аккаунтқа кіру';
      error.append('Жариялау үшін аккаунтқа кіріңіз. ', link);
      return;
    }

    const post = {
      id: editing?.id ?? crypto.randomUUID(),
      type: fields.type.value,
      category: fields.category.value,
      title: fields.title.value.trim(),
      location: fields.location.value.trim(),
      date: fields.date.value,
      description: fields.description.value.trim(),
      contact: fields.contact.value.trim()
    };

    if (!post.title || !post.location || !post.description || !post.contact) {
      error.textContent = 'Атауын, орнын, сипаттамасын және байланыс орнын толтырыңыз.';
      return;
    }

    submit.disabled = true;

    try {
      const file = fields.image.files[0];
      const image = file ? await prepareImage(file) : editing?.image;

      if (!form.isConnected) return;

      if (image) {
        if (!localEdit && image.length > 800000) {
          error.textContent = 'Сурет тым үлкен. Кішірек сурет таңдаңыз.';
          return;
        }
        post.image = image;
      }

      if (localEdit) {
        localStorage.setItem(storageKey, JSON.stringify(
          readPosts().map(item => item.id === post.id ? post : item)
        ));
      } else {
        await cloud.savePost(post);
      }

      if (!form.isConnected) return;

      location.hash = editing ? 'mine' : post.type;
      toast.textContent = editing ? 'Өзгерістер сақталды' : 'Хабарландыру жарияланды';
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { toast.textContent = ''; }, 4000);
    } catch {
      error.textContent = 'Сақтау орындалмады. Байланысты және сурет форматын тексеріңіз.';
    } finally {
      submit.disabled = false;
    }
  });
}

function bindFilters(items) {
  const query = document.querySelector('#query');
  const category = document.querySelector('#category');
  const cards = document.querySelector('#cards');
  const mapButtons = main.querySelectorAll('[data-campus]');
  let selectedCampus = '';

  function update() {
    const search = query.value.trim().toLocaleLowerCase('kk');
    const matching = items.filter(item =>
      matchesCampus(item.location, selectedCampus) &&
      (!category.value || item.category === category.value) &&
      [item.title, item.location, item.category, item.description]
        .some(value => value.toLocaleLowerCase('kk').includes(search))
    );

    cards.innerHTML = matching.length
      ? matching.map(card).join('')
      : '<p class="empty">Хабарландыру табылмады.</p>';
  }

  for (const button of mapButtons) {
    button.addEventListener('click', () => {
      selectedCampus = campusBuildings[button.dataset.campus] ?? '';

      for (const option of mapButtons) {
        option.setAttribute('aria-pressed', String(option === button));
      }

      update();
    });
  }

  query.addEventListener('input', update);
  category.addEventListener('change', update);

  cards.addEventListener('click', event => {
    const button = event.target.closest('button[data-id]');
    if (!button) return;

    const item = items.find(entry => entry.id === button.dataset.id);
    if (!item) return;

    document.querySelector('#detail-content').innerHTML = `
      ${photo(item)}
      ${badge(item)}
      <h2 id="detail-title">${escapeHTML(item.title)}</h2>
      ${meta('pin', item.location)}
      ${meta('calendar', formatDate(item.date))}
      <p class="description">${escapeHTML(item.description)}</p>
      ${item.contact ? `
        <div class="contact-panel">
          <strong>Байланыс орны</strong>
          ${meta('contact', item.contact)}
        </div>` : ''}
    `;

    dialog.setAttribute('aria-labelledby', 'detail-title');
        window.findItCloud?.addChatButton(item, document.querySelector('#detail-content'));
    dialog.showModal();
  });

  update();
}

function render() {
    const [requested, itemId] = location.hash.slice(1).split('?');
  const page = Object.hasOwn(pages, requested) ? requested : 'home';
  const cloud = window.findItCloud;
  const items = [...(cloud?.posts ?? []), ...readPosts(), ...samples];

  cloud?.stopChat();

  for (const link of document.querySelectorAll('nav a, .top-add')) {
    if (link.hash === '#' + page) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  }

  document.title = page === 'home' ? 'FindIt — Lost & Found' : pages[page] + ' | FindIt';

  if (cloud?.mount(page, itemId)) return;

  if (page === 'add') {
    main.innerHTML = formPage();
    bindForm();
  } else if (page === 'home') {
    main.innerHTML = home(items);
    bindFilters(items);
  } else {
    const description = page === 'lost'
      ? 'Жоғалған заттар туралы хабарландыруларды қараңыз.'
      : 'Мұнда иесін күтіп жүрген заттар бар.';

    main.innerHTML = `
      <div class="page-head"><h1>${pages[page]}</h1><p>${description}</p></div>
      ${filters()}`;
    bindFilters(items.filter(item => item.type === page));
  }
}

for (const node of document.querySelectorAll('[data-icon]')) {
  node.innerHTML = icon(node.dataset.icon);
}

dialog.querySelector('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});

window.addEventListener('hashchange', () => {
  if (dialog.open) dialog.close();
  render();
  window.scrollTo(0, 0);
});

render();