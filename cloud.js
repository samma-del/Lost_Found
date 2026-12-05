import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';

import {
  getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut
} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';

import {
  getFirestore, collection, doc, query, where, orderBy, limitToLast,
  onSnapshot, setDoc, addDoc, serverTimestamp
} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';

const firebaseConfig = {
  apiKey: "AIzaSyDrMjy-_VsiVLg4wA7eBI5sEFDfDQhPLxw",
  authDomain: "lost-found-dfd1c.firebaseapp.com",
  projectId: "lost-found-dfd1c",
  appId: "1:378467562822:web:90f60813e18ca3b3832147"
};

const firebaseApp = initializeApp(firebaseConfig);
const auth = getAuth(firebaseApp);
const db = getFirestore(firebaseApp);

const posts = collection(db, 'posts');
const threads = collection(db, 'threads');
const phonePattern = /^\+[1-9][0-9]{7,14}$/;

let sharedPosts = [];
let activeThread = '';
let stopPosts = () => {};
let stopThreads = () => {};
let stopMessages = () => {};
let postsError = '';

function stopChat() {
  stopThreads();
  stopMessages();
  stopThreads = () => {};
  stopMessages = () => {};
}

function ownPosts() {
  return [
    ...sharedPosts.filter(item => item.ownerId === auth.currentUser?.uid),
    ...readPosts()
  ];
}

function page(title, content) {
  main.innerHTML = `
    <div class="page-head"><h1>${title}</h1></div>
    ${content}
  `;
}

function signInPrompt(title) {
  page(title, '<a class="button primary" href="#account">Аккаунтқа кіру</a>');
}

function renderAccount() {
  const user = auth.currentUser;

  page('Аккаунт', `
    <p>${user ? escapeHTML(user.displayName || 'Аккаунт ашық') : 'Google арқылы кіріңіз.'}</p>
    <p><button class="button primary" type="button" id="account-action">
      ${user ? 'Шығу' : 'Google арқылы кіру'}
    </button></p>
    <p id="account-error" role="alert"></p>
  `);

  const button = main.querySelector('#account-action');
  const error = main.querySelector('#account-error');

  button.addEventListener('click', async () => {
    button.disabled = true;
    error.textContent = '';

    try {
      if (user) {
        await signOut(auth);
      } else {
        await signInWithPopup(auth, new GoogleAuthProvider());
      }
    } catch (problem) {
      error.textContent = `Аккаунт әрекеті орындалмады (${problem.code || 'қате'}).`;
      button.disabled = false;
    }
  });
}

function renderMine() {
  const items = ownPosts();

  page('Менің хабарландыруларым', `
    <p><a class="button primary" href="#add">Хабарландыру қосу</a></p>
    ${!auth.currentUser ? '<p>Ортақ хабарландыруларыңызды көру үшін <a href="#account">аккаунтқа кіріңіз</a>.</p>' : ''}
    ${postsError ? '<p role="alert">Ортақ хабарландырулар жүктелмеді.</p>' : ''}
    ${items.length ? items.map(item => `
      <article class="contact-panel">
        <h2>${escapeHTML(item.title)}</h2>
        <p>${escapeHTML(item.location)}</p>
        ${!item.ownerId ? '<p>Осы браузерде сақталған</p>' : ''}
        <a class="button secondary" href="#edit?${encodeURIComponent(item.id)}">Өңдеу</a>
      </article>
    `).join('') : '<p>Әзірге хабарландыру жоқ.</p>'}
  `);
}

function renderEditor(encodedId) {
  const item = ownPosts().find(post => encodeURIComponent(post.id) === encodedId);

  if (!item) {
    page('Хабарландыруды өңдеу', `
      <p>Хабарландыру қолжетімсіз немесе әлі жүктеліп жатыр.</p>
      <a class="button secondary" href="#mine">Менің хабарландыруларым</a>
    `);
    return;
  }

  main.innerHTML = formPage();
  main.querySelector('h1').textContent = 'Хабарландыруды өңдеу';
  bindForm(item);
}

async function savePost(post) {
  const user = auth.currentUser;
  if (!user) throw new Error('Аккаунтқа кіріңіз.');

  const { id, ...fields } = post;
  await setDoc(doc(posts, id), {
    ...fields,
    ownerId: user.uid,
    updatedAt: serverTimestamp()
  });
}

function addChatButton(item, container) {
  const user = auth.currentUser;
  if (!user || !item.ownerId || item.ownerId === user.uid || item.type !== 'found') return;

  const button = document.createElement('button');
  button.className = 'button primary';
  button.type = 'button';
  button.textContent = 'Тапқан адамға жазу';

  const error = document.createElement('p');
  error.setAttribute('role', 'alert');
  container.append(button, error);

  button.addEventListener('click', async () => {
    button.disabled = true;
    error.textContent = '';

    try {
      const id = `${item.id}_${user.uid}`;
      await setDoc(doc(threads, id), {
        postId: item.id,
        members: [user.uid, item.ownerId]
      });

      activeThread = id;
      if (dialog.open) dialog.close();

      if (location.hash === '#messages') {
        render();
      } else {
        location.hash = 'messages';
      }
    } catch {
      error.textContent = 'Чат ашылмады. Қайта көріңіз.';
      button.disabled = false;
    }
  });
}

function openThread(id, title, panel) {
  stopMessages();
  activeThread = id;
  const userId = auth.currentUser.uid;
  const messages = collection(doc(threads, id), 'messages');

  panel.innerHTML = `
    <h2>${escapeHTML(title)}</h2>
    <p id="chat-error" role="alert"></p>
    <div id="chat-history" role="log" aria-label="Хаттар"></div>
    <form id="chat-form">
      <label class="wide">Хат
        <textarea name="message" maxlength="1000" placeholder="Хатыңызды жазыңыз"></textarea>
      </label>
      <button class="button primary wide" type="submit" value="text">Жіберу</button>
      <label class="wide">Телефон нөмірі
        <input name="phone" type="tel" maxlength="24" placeholder="+7 700 123 45 67">
      </label>
      <p class="wide form-note">Нөмірді бөліссеңіз, оны осы чаттағы адам көреді.</p>
      <button class="button secondary wide" type="submit" value="phone">Нөмірімді бөлісу</button>
    </form>
  `;

  const history = panel.querySelector('#chat-history');
  const error = panel.querySelector('#chat-error');

  stopMessages = onSnapshot(
    query(messages, orderBy('createdAt'), limitToLast(100)),
    snapshot => {
      history.innerHTML = snapshot.empty
        ? '<p>Әзірге хат жоқ.</p>'
        : snapshot.docs.map(entry => {
          const message = entry.data();
          const mine = message.senderId === userId;
          const call = !mine && message.kind === 'phone' && phonePattern.test(message.body)
            ? `<a class="button secondary" href="tel:${message.body}">Қоңырау шалу</a>`
            : '';

          return `<div class="contact-panel">
            <strong>${mine ? 'Сіз' : 'Чаттағы адам'}</strong>
            <p>${escapeHTML(message.body)}</p>
            ${call}
          </div>`;
        }).join('');
    },
    () => { error.textContent = 'Хаттар жүктелмеді.'; }
  );

  const form = panel.querySelector('#chat-form');
  form.addEventListener('submit', async event => {
    event.preventDefault();

    const buttons = [...form.querySelectorAll('button[type="submit"]')];
    if (buttons.some(button => button.disabled)) return;

    const kind = event.submitter?.value === 'phone' ? 'phone' : 'text';
    const field = form.elements[kind === 'phone' ? 'phone' : 'message'];
    let body = field.value.trim();

    if (kind === 'phone') {
      body = body.replace(/[ ()-]/g, '');
      if (!phonePattern.test(body)) {
        error.textContent = 'Нөмірді +77001234567 форматында жазыңыз.';
        return;
      }
    } else if (!body) {
      error.textContent = 'Алдымен хат жазыңыз.';
      return;
    }

    error.textContent = '';
    buttons.forEach(button => { button.disabled = true; });

    try {
      await addDoc(messages, { kind, body, senderId: userId, createdAt: serverTimestamp() });
      field.value = '';
    } catch {
      error.textContent = 'Хат жіберілмеді. Қайта көріңіз.';
    } finally {
      buttons.forEach(button => { button.disabled = false; });
    }
  });
}

function renderMessages() {
  const user = auth.currentUser;
  if (!user) {
    signInPrompt('Хаттар');
    return;
  }

  page('Хаттар', `
    <div id="thread-list"></div>
    <section id="chat-panel" aria-label="Жеке чат"><p>Чатты таңдаңыз.</p></section>
  `);

  const list = main.querySelector('#thread-list');
  const panel = main.querySelector('#chat-panel');
  let openedId = '';

  stopThreads = onSnapshot(
    query(threads, where('members', 'array-contains', user.uid)),
    snapshot => {
      list.replaceChildren();

      if (snapshot.empty) {
        list.textContent = 'Әзірге чат жоқ.';
        return;
      }

      for (const thread of snapshot.docs) {
        const post = sharedPosts.find(item => item.id === thread.data().postId);
        const title = post?.title || 'Зат туралы чат';

        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'button secondary';
        button.textContent = title;
        button.addEventListener('click', () => {
          openedId = thread.id;
          openThread(thread.id, title, panel);
        });
        list.append(button);

        if (thread.id === activeThread && openedId !== activeThread) {
          openedId = thread.id;
          openThread(thread.id, title, panel);
        }
      }
    },
    () => { list.textContent = 'Чаттар жүктелмеді.'; }
  );
}

window.findItCloud = {
  get user() { return auth.currentUser; },
  get posts() { return sharedPosts; },
  savePost,
  addChatButton,
  stopChat,
  mount(pageName, itemId) {
    if (pageName === 'account') renderAccount();
    else if (pageName === 'mine') renderMine();
    else if (pageName === 'messages') renderMessages();
    else if (pageName === 'edit') renderEditor(itemId);
    else return false;
    return true;
  }
};

onAuthStateChanged(auth, user => {
  stopPosts();
  stopChat();
  activeThread = '';
  sharedPosts = [];
  postsError = '';
  render();

  if (!user) return;

  stopPosts = onSnapshot(query(posts, orderBy('updatedAt', 'desc')), snapshot => {
    sharedPosts = snapshot.docs.map(entry => ({ ...entry.data(), id: entry.id }));
    const route = location.hash.slice(1).split('?')[0];

    if (['', 'home', 'lost', 'found', 'mine'].includes(route)) render();
    if (route === 'edit' && !main.querySelector('#post-form')) render();
    if (route === 'messages' && !main.querySelector('#chat-form')) render();
  }, () => {
    postsError = 'Ортақ хабарландырулар жүктелмеді.';
    if (location.hash === '#mine') render();
  });
});