/* ============================================================
   Ремонт квартир под ключ в Калининграде — интерактивность
   (меню, попапы, квиз, формы, слайдеры, мессенджеры, exit-popup)
   ============================================================ */

/* ---------- НАСТРОЙКИ (меняются при ребрендинге) ---------- */
var CFG = {
  brand: 'Аквадрат',
  phone: '+7 (952) 793-87-18',
  phoneHref: 'tel:+79527938718',
  telegram: 'https://t.me/GAkvadrat',
  whatsapp: 'https://wa.me/79527938718',
  max: 'https://web.max.ru/533399856',
  /* Куда отправлять заявки: PHP-приёмник на api.akvadrat-remont.ru → группа MAX «заявки тест». */
  leadWebhook: 'https://api.akvadrat-remont.ru/lead.php',
  thanksUrl: 'spasibo.html'
};

/* ---------- Вспомогательные ---------- */
function esc(s) {
  return String(s).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
  });
}
function fmt(n) { return Number(n).toLocaleString('ru-RU'); }

function maskPhone(input) {
  var d = input.value.replace(/\D/g, '');
  if (d.slice(0, 1) === '8' || d.slice(0, 1) === '7') d = d.slice(1);
  d = d.slice(0, 10);
  var res = '+7';
  if (d.length > 0) res += ' (' + d.slice(0, 3);
  if (d.length >= 4) res += ') ' + d.slice(3, 6);
  if (d.length >= 7) res += '-' + d.slice(6, 8);
  if (d.length >= 9) res += '-' + d.slice(8, 10);
  input.value = res;
}
function phoneDigits(v) {
  var d = v.replace(/\D/g, '');
  if (d.slice(0, 1) === '7' || d.slice(0, 1) === '8') d = d.slice(1);
  return d;
}

document.addEventListener('DOMContentLoaded', function () {
  initMenu();
  initMessenger();
  initQuiz();
  initCarousels();
  initCaseGalleries();
  initTabs();
  initFormatCards();
  initAnchors();
  try { initExitPopup(); } catch (_) { /* storage disabled */ }
});

/* ---------- Мобильное меню ---------- */
function initMenu() {
  var header = document.querySelector('.hd');
  var burger = header && header.querySelector('.hd__burger');
  var menu = document.getElementById('hd-menu');
  if (!burger || !menu) return;

  window.closeMenu = function () {
    header.classList.remove('is-open');
    menu.hidden = true;
    burger.setAttribute('aria-expanded', 'false');
  };
  window.openMenu = function () {
    header.classList.add('is-open');
    menu.hidden = false;
    burger.setAttribute('aria-expanded', 'true');
  };

  burger.addEventListener('click', function () {
    if (menu.hidden) openMenu(); else closeMenu();
  });
  menu.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', closeMenu);
  });
  window.addEventListener('resize', function () {
    if (window.innerWidth > 1023) closeMenu();
  });
}

/* ---------- Мессенджеры (FAB, мобильная панель, выбор) ---------- */
function initMessenger() {
  var fab = document.querySelector('.sg-fab');
  var mch = document.getElementById('sg-mch');
  var mbar = document.querySelector('.sg-mbar');
  var mbarW = document.querySelector('.sg-mbar__w');

  function openMch() {
    if (mch) mch.hidden = false;
    if (fab) { fab.classList.add('is-open'); fab.setAttribute('aria-expanded', 'true'); }
    if (mbarW) mbarW.setAttribute('aria-expanded', 'true');
  }
  function closeMch() {
    if (mch) mch.hidden = true;
    if (fab) { fab.classList.remove('is-open'); fab.setAttribute('aria-expanded', 'false'); }
    if (mbarW) mbarW.setAttribute('aria-expanded', 'false');
  }
  window.toggleMessengerChooser = function () {
    if (mch && mch.hidden) openMch(); else closeMch();
  };

  if (fab) fab.addEventListener('click', window.toggleMessengerChooser);
  if (mbarW) mbarW.addEventListener('click', window.toggleMessengerChooser);

  document.addEventListener('click', function (e) {
    if (mch && !mch.hidden &&
        !e.target.closest('#sg-mch') &&
        !e.target.closest('.sg-fab') &&
        !e.target.closest('.sg-mbar__w') &&
        !e.target.closest('[data-open="messenger"]')) closeMch();
  });

  function onScroll() {
    var on = window.scrollY > 400;
    if (fab) fab.classList.toggle('is-on', on);
    if (mbar) mbar.classList.toggle('is-on', on);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

function messengerLinkFor(el) {
  var ch = el.getAttribute('data-ch');
  if (ch === 'Telegram') return CFG.telegram;
  if (ch === 'MAX') return CFG.max;
  if (ch === 'WhatsApp') return CFG.whatsapp;
  if (el.classList.contains('hd__mi--tg') || el.classList.contains('kn__mi--tg') || el.classList.contains('is-tg')) return CFG.telegram;
  if (el.classList.contains('hd__mi--mx') || el.classList.contains('is-mx')) return CFG.max;
  if (el.classList.contains('hd__mi--wa') || el.classList.contains('kn__mi--wa') || el.classList.contains('is-wa')) return CFG.whatsapp;
  return null;
}

/* ---------- Модальное окно (оффер) ---------- */
var OFFERS = {
  call: {
    badge: 'Перезвоним за 10 минут',
    title: 'Заказать обратный звонок',
    lead: 'Оставьте номер — менеджер проектов перезвонит, ответит на вопросы и сориентирует по бюджету и срокам.',
    gifts: [['Консультация по цене и срокам', 'бесплатно'], ['Чек-лист «17 скрытых переплат»', 'бесплатно']],
    btn: 'Перезвоните мне'
  },
  smeta: {
    badge: 'Смета за 24 часа',
    title: 'Смета с фиксированной ценой за м²',
    lead: 'Инженер посчитает стоимость по 3 вариантам, зафиксирует цену в договоре и пришлёт график платежей.',
    gifts: [['Расчёт сметы в 3 вариантах', 'бесплатно'], ['Чек-лист «17 скрытых переплат»', 'бесплатно'], ['Выезд инженера на замер', 'бесплатно']],
    btn: 'Получить смету'
  },
  similar: {
    badge: 'Подборка объектов',
    title: 'Покажем квартиры, похожие на вашу',
    lead: 'Пришлём фото и сметы сданных объектов с вашей площадью и бюджетом, чтобы вы оценили результат заранее.',
    gifts: [['Подборка сданных квартир', 'бесплатно'], ['Экскурсия на объект', 'бесплатно']],
    btn: 'Получить подборку'
  },
  formats: {
    badge: 'Расчёт по 3 форматам',
    title: 'Посчитаем ваш ремонт по 3 форматам',
    lead: 'Чистовой, All Inclusive и Премиум под ключ — покажем разницу в цене и составе работ для вашей квартиры.',
    gifts: [['Сравнение 3 форматов', 'бесплатно'], ['Чек-лист «17 скрытых переплат»', 'бесплатно']],
    btn: 'Посчитать мой вариант'
  },
  mebel: {
    badge: 'Мебель по цене фабрики',
    title: 'Мебель со скидкой до 25 %',
    lead: 'Работаем с фабриками напрямую и передаём мебель по оптовой себестоимости — без наценки салонов.',
    gifts: [['Подбор мебели по проекту', 'бесплатно'], ['Скидка до 25 %', 'в подарок']],
    btn: 'Узнать цену мебели'
  },
  cams: {
    badge: 'Контроль каждую неделю',
    title: 'Видеоотчёты каждые 3 дня',
    lead: 'Видеоотчёты с объекта каждые 3 дня на Яндекс Диске — контролируйте ремонт из любого города.',
    gifts: [['Пример видеоотчёта', 'бесплатно'], ['Чек-лист «17 скрытых переплат»', 'бесплатно']],
    btn: 'Получить пример отчёта'
  },
  garantii: {
    badge: 'Гарантии в договоре',
    title: 'Гарантия 1 год на все работы',
    lead: 'Пришлём образец договора с фиксированной ценой, графиком платежей и гарантией 1 год на работы.',
    gifts: [['Образец договора', 'бесплатно'], ['График платежей', 'бесплатно']],
    btn: 'Получить образец договора'
  },
  control: {
    badge: '3 уровня контроля',
    title: 'Разберём контроль на вашем объекте',
    lead: 'Покажем, как работают прораб, технадзор и авторский надзор — и как это исключает переделки.',
    gifts: [['Консультация инженера', 'бесплатно'], ['Экскурсия на стройку', 'бесплатно']],
    btn: 'Записаться на разбор'
  },
  visit: {
    badge: 'Экскурсия на объект',
    title: 'Экскурсия на действующий объект',
    lead: 'Покажем стройку вживую: скрытые работы, материалы и качество до подписания договора.',
    gifts: [['Экскурсия на объект', 'бесплатно'], ['Подборка похожих квартир', 'бесплатно']],
    btn: 'Записаться на экскурсию'
  },
  office: {
    badge: 'Встреча в офисе',
    title: 'Забронировать время встречи',
    lead: '45 минут с архитектором: планировка, бюджет и образцы материалов — ни к чему не обязывает.',
    gifts: [['Планировка с архитектором', 'бесплатно'], ['Расчёт бюджета', 'бесплатно']],
    btn: 'Забронировать встречу'
  },
  design: {
    badge: 'Консультация дизайнера',
    title: 'Консультация главного дизайнера',
    lead: 'Обсудим вашу планировку, стиль и бюджет — после замера пришлём 3D-планировку.',
    gifts: [['Консультация дизайнера', 'бесплатно'], ['3D-планировка', 'после замера']],
    btn: 'Получить консультацию'
  }
};

var modal = null;
function ensureModal() {
  if (modal) return modal;
  modal = document.createElement('div');
  modal.className = 'sg-modal';
  modal.id = 'sgModal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.innerHTML =
    '<div class="sg-modal__box">' +
      '<button class="sg-modal__close" type="button" aria-label="Закрыть">×</button>' +
      '<div class="sg-modal__body"></div>' +
    '</div>';
  document.body.appendChild(modal);
  modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
  modal.querySelector('.sg-modal__close').addEventListener('click', closeModal);
  return modal;
}
function openModal() {
  var m = ensureModal();
  m.classList.add('is-open');
  document.body.style.overflow = 'hidden';
}
function closeModal() {
  if (!modal) return;
  modal.classList.remove('is-open');
  document.body.style.overflow = '';
}
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') closeModal();
});

function formMarkup(quiz) {
  return '' +
    '<input name="hp" type="text" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0;pointer-events:none">' +
    (quiz ? '' : '<label class="of__l">Как к вам обращаться (необязательно)</label>' +
    '<input class="of__field of__field--s" aria-label="Имя" name="name" type="text" autocomplete="name" placeholder="Имя">') +
    '<label class="of__l">Телефон</label>' +
    '<input class="of__field" aria-label="Телефон" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+7 (___) ___-__-__">' +
    '<p class="of__l">Выберите способ связи:</p>' +
    '<div class="sg-chips of__ch" role="radiogroup">' +
      '<label class="is-ph"><input type="radio" name="ch" value="Телефон" checked><span>Телефон</span></label>' +
      '<label class="is-tg"><input type="radio" name="ch" value="Telegram"><span>Telegram</span></label>' +
      '<label class="is-mx"><input type="radio" name="ch" value="MAX"><span>MAX</span></label>' +
    '</div>' +
    '<div class="sg-err" aria-live="polite"></div>' +
    '<button class="sg-btn of__btn" type="submit">Отправить</button>' +
    '<label class="sg-consent"><input type="checkbox" name="consent" checked><span>Я принимаю условия обработки персональных данных согласно <a href="privacy.html' + esc(window.location.search) + '">политике конфиденциальности</a></span></label>';
}

function renderOffer(cfg, product) {
  var gifts = (cfg.gifts || []).map(function (g) {
    return '<li><span class="g-x">' + esc(g[0]) + '</span><em>' + esc(g[1]) + '</em></li>';
  }).join('');
  var prod = product ? '<p class="of__prod">' + esc(product) + '</p>' : '';
  return '' +
    '<div class="of">' +
      '<div class="of__side"><div class="of__in">' +
        '<span class="of__k">' + esc(cfg.badge) + '</span>' +
        '<p class="of__t">' + cfg.title + '</p>' +
        '<p class="of__lead">' + cfg.lead + '</p>' +
        '<p class="of__gt">Что мы вам дарим:</p>' +
        '<ul class="sg-offer__gifts">' + gifts + '</ul>' +
      '</div></div>' +
      '<div class="of__main">' + prod +
        '<form class="of__form" novalidate>' +
          '<p class="of__l" style="font-size:20px;color:#191919;margin:0 0 14px;">' + esc(cfg.btn) + '</p>' +
          formMarkup() +
        '</form>' +
      '</div>' +
    '</div>';
}

function openOffer(key, product) {
  var m = ensureModal();
  var cfg = OFFERS[key] || OFFERS.call;
  m.querySelector('.sg-modal__body').innerHTML = renderOffer(cfg, product || '');
  openModal();
}

/* ---------- Общая обработка кнопок data-open ---------- */
document.addEventListener('click', function (e) {
  var opener = e.target.closest('[data-open]');
  if (!opener) return;
  var key = opener.getAttribute('data-open');

  if (key === 'quiz') {
    var el = document.querySelector('#raschet');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (window.closeMenu) window.closeMenu();
    return;
  }
  if (key === 'messenger') {
    var link = messengerLinkFor(opener);
    if (link) { window.open(link, '_blank', 'noopener'); if (window.toggleMessengerChooser && !document.getElementById('sg-mch').hidden) window.toggleMessengerChooser(); }
    else window.toggleMessengerChooser();
    return;
  }
  openOffer(key, opener.getAttribute('data-product') || '');
  if (window.closeMenu) window.closeMenu();
});

/* ---------- Формы (делегирование) ---------- */
document.addEventListener('submit', function (e) {
  var form = e.target;
  if (!form.classList || (!form.classList.contains('of__form') && !form.classList.contains('lf__form'))) return;
  e.preventDefault();

  if (form.dataset.sending === 'yes') return;
  var phone = form.querySelector('[name="phone"]');
  var consent = form.querySelector('[name="consent"]');
  var err = form.querySelector('.sg-err');
  var digits = phone ? phoneDigits(phone.value) : '';
  var msg = '';

  if (!phone || digits.length < 10) {
    if (phone) phone.classList.add('is-error');
    msg = 'Укажите корректный номер телефона';
  } else if (phone) {
    phone.classList.remove('is-error');
  }
  if (consent && !consent.checked) {
    msg = msg || 'Необходимо согласие на обработку персональных данных';
    var c = consent.closest('.sg-consent'); if (c) c.style.color = 'var(--c-error)';
  }
  if (msg) { if (err) err.textContent = msg; return; }
  if (err) err.textContent = '';

  var btn = form.querySelector('button[type="submit"]');
  if (btn) { btn.dataset.orig = btn.innerHTML; btn.innerHTML = 'Отправляем…'; btn.disabled = true; }

  // Собираем заявку, при наличии вебхука отправляем её в CRM/группу,
  // и только после этого переводим пользователя на страницу «Спасибо».
  var lead = collectLead(form);
  form.dataset.sending = 'yes';
  var controller = new AbortController();
  var timer = setTimeout(function () { controller.abort(); }, 20000);
  fetch(CFG.leadWebhook, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(lead),
    signal: controller.signal,
    keepalive: true
  }).then(async function (response) {
    if (!response.ok || response.redirected) throw new Error('HTTP');
    var body = (await response.text()).trim();
    if (response.status !== 204 && !/^ok$/i.test(body)) {
      var result = JSON.parse(body);
      if (!result || result.error || result.delivered === false || result.ok === false || result.success === false ||
          !(result.ok === true || result.success === true || result.status === 'ok' || result.status === 'success')) {
        throw new Error('Lead not confirmed');
      }
    }
    window.location.assign(CFG.thanksUrl + window.location.search);
  }).catch(function () {
    delete form.dataset.sending;
    if (btn) { btn.innerHTML = btn.dataset.orig; btn.disabled = false; }
    if (err) err.textContent = 'Не удалось подтвердить отправку. Проверьте соединение или свяжитесь с нами по телефону +7 (952) 793-87-18.';
  }).finally(function () { clearTimeout(timer); });
});

function collectLead(form) {
  var name = form.querySelector('[name="name"]');
  var phone = form.querySelector('[name="phone"]');
  var hp = form.querySelector('[name="hp"]');
  var ch = form.querySelector('[name="ch"]:checked');
  var extra = form.classList.contains("qz__form") && window.AK_LEAD_EXTRA && typeof window.AK_LEAD_EXTRA === 'object' ? window.AK_LEAD_EXTRA : {};
  var lead = {
    source: document.title,
    page: window.location.href,
    name: name ? name.value.trim() : '',
    phone: phone ? phone.value.trim() : '',
    hp: hp ? hp.value.trim() : '',
    channel: ch ? ch.value : '',
    createdAt: new Date().toISOString()
  };
  Object.keys(extra).forEach(function (k) { if (extra[k]) lead[k] = extra[k]; });
  return lead;
}

document.addEventListener('focus', function (e) {
  var t = e.target;
  if (t && t.name === 'phone' && t.value === '') t.value = '+7 ';
}, true);
document.addEventListener('input', function (e) {
  var t = e.target;
  if (t && t.name === 'phone') maskPhone(t);
});

/* ---------- Квиз ---------- */
function initQuiz() {
  var root = document.querySelector('[data-quiz]');
  if (!root) return;
  var card = root.querySelector('.qz__card');
  if (!card) return;

  var QUIZ = {
    questions: [
      { t: '01. Какой у вас объект в Калининграде или области?', img: true, opts: [
        { img: 'assets/img/quiz-3738.webp', l: 'Новостройка (серый ключ)' },
        { img: 'img/54e3e74cc40b-20261022_001247_upload_d7978951.webp', l: 'Квартира во вторичке' },
        { img: 'assets/img/quiz-3866.webp', l: 'Частный дом или коттедж' },
        { img: 'assets/img/quiz-6233.webp', l: 'Жду сдачи дома' }
      ] },
      { t: '02. Какая площадь квартиры?', img: false, opts: [
        { l: 'До 40 м²' }, { l: '40–70 м²' }, { l: '70–120 м²' }, { l: '120 м² и больше' }
      ] },
      { t: '03. Какой формат ремонта вам нужен?', img: false, opts: [
        { l: 'Чистовой по моему проекту' }, { l: 'Под ключ с материалами' }, { l: 'Премиум с мебелью и техникой' }
      ] },
      { t: '04. Когда планируете начать ремонт?', img: false, opts: [
        { l: 'В течение месяца' }, { l: 'Через 1–3 месяца' }, { l: 'Пока выбираю подрядчика' }
      ] },
      { t: '05. Уточните, какой у вас примерный бюджет на ремонт?', budget: true }
    ]
  };

  var BUDGET = {
    question: 'Уточните, какой у вас примерный бюджет на ремонт?',
    info: 'От чего зависит цена?',
    options: [
      { l: 'До 20 000 ₽ / м²', low: true },
      { l: '20–25 000 ₽ / м²' },
      { l: '25–30 000 ₽ / м²' },
      { l: 'От 30 000 ₽ / м²' },
      { l: 'Не знаю' }
    ],
    categories: [
      { k: '20–25 000 ₽ / м²', d: 'чистовой ремонт без излишеств: ровно, аккуратно, практично. Подойдёт, если важно привести квартиру в порядок и уложиться в бюджет' },
      { k: '25–30 000 ₽ / м²', d: 'качественный ремонт с продуманной логикой: хорошие материалы, удобная планировка, аккуратные примыкания и детали, которые реально ощущаются в жизни' },
      { k: '30–40 000 ₽ / м²', d: 'как у дизайнеров: современные решения, скрытые элементы, визуальная целостность' },
      { k: 'от 40 000 ₽ / м²', d: 'интерьер с характером: нестандартные решения, сложные узлы, дорогие материалы и тот самый вау-эффект' }
    ],
    lowTeaserTitle: 'Извините, ремонт до 20&nbsp;000&nbsp;₽ за м² мы не&nbsp;делаем',
    lowTeaserText: 'Такой бюджет не&nbsp;позволяет сделать ремонт, за&nbsp;который не&nbsp;стыдно 👇',
    lowWhyTitle: 'Мы не делаем ремонт дешевле 20&nbsp;000&nbsp;₽ за м², потому что:',
    lowWhyText:
      '<p><b>Причина №1. Есть минимальный уровень, ниже которого ремонт не работает</b></p>' +
      '<p>Ровные стены, нормальные углы, аккуратная плитка, розетки и выключатели, которые не болтаются. Это не «люкс», а обычный нормальный ремонт, с которым удобно жить. Если просят убрать этапы или взять совсем дешёвые материалы — мы за такие объекты не берёмся: результат потом не радует ни клиента, ни нас.</p>' +
      '<p><b>Причина №2. От материалов зависит, как долго проживёт ремонт</b></p>' +
      '<p>Дешёвые смеси трескаются, слабая гидроизоляция не держит воду, экономия на электрике вылезает проблемами. Снаружи сначала всё выглядит одинаково — разница появляется со временем. Мы делаем так, чтобы через 10+ лет ремонт выглядел так же, как после сдачи.</p>' +
      '<p><b>Причина №3. Дешёвый ремонт часто приходится переделывать</b></p>' +
      '<p>К нам часто приходят после ремонта «подешевле»: поначалу всё нормально, а потом начинаются трещины, вздутия и переделки. В итоге люди тратят больше, чем если бы сделали нормально сразу. Мы работаем так, чтобы ремонт был один раз и надолго.</p>' +
      '<p><b>Цена ремонта — это не цифра с потолка.</b> Она складывается из конкретных вещей: материалы, размеры, пожелания, удобство, стиль.</p>'
  };

  var LAST = QUIZ.questions.length - 1;
  var state = { i: 0, answers: [], busy: false };

  function showLoading() {
    state.busy = true;
    card.innerHTML =
      '<div class="qz__top"><span class="qz__badge">Расчёт готов</span><span>Готовим расчёт…</span></div>' +
      '<div class="qz__bar"><i style="width:100%"></i></div>' +
      '<div class="qz__load"><div class="qz__spin"></div>' +
        '<p class="qz__ls">Готовим расчёт стоимости…</p></div>';
    setTimeout(renderFinal, 900);
  }

  function goNext(i) {
    if (i < LAST) {
      state.i = i + 1;
      renderQuestion(state.i);
    } else {
      showLoading();
    }
  }

  function renderReject() {
    state.busy = true;
    card.innerHTML =
      '<div class="qz__top"><span class="qz__badge">Уточнение</span><span>Спасибо за ответ</span></div>' +
      '<div class="qz__bar"><i style="width:100%"></i></div>' +
      '<div class="qz__rej">' +
        '<p class="qz__rej__t">Извините, мы не&nbsp;работаем со&nbsp;вторичным жильём</p>' +
        '<p class="qz__rej__x">Мы ремонтируем новостройки и&nbsp;частные дома. Выберите другой вариант&nbsp;— или напишите нам, подскажем проверенного подрядчика.</p>' +
        '<button type="button" class="sg-btn qz__rej__back">Выбрать другой вариант</button>' +
      '</div>';
    card.querySelector('.qz__rej__back').addEventListener('click', function () {
      state.busy = false;
      state.answers[0] = null;
      renderQuestion(0);
    });
  }

  function renderBudget() {
    state.busy = false;
    var pct = 80;
    var opts = BUDGET.options.map(function (o, k) {
      return '<button type="button" class="qz__opt" data-k="' + k + '" role="radio" aria-checked="false">' +
        '<i></i><span>' + esc(o.l) + '</span></button>';
    }).join('');
    card.innerHTML =
      '<div class="qz__top"><span class="qz__badge">Рассчитать стоимость ремонта БЕСПЛАТНО</span><span>Вопрос 5 из 5 · готово ' + pct + ' %</span></div>' +
      '<div class="qz__bar"><i style="width:' + pct + '%"></i></div>' +
      '<p class="qz__q" tabindex="-1">' + esc(BUDGET.question) + '</p>' +
      '<div class="qz__opts">' + opts + '</div>' +
      '<button type="button" class="qz__info">' + esc(BUDGET.info) + '</button>' +
      '<div class="qz__nav">' +
        '<button type="button" class="qz__back">Назад</button>' +
        '<button type="button" class="sg-btn qz__next" disabled>Получить расчёт</button>' +
      '</div>';

    card.querySelectorAll('.qz__opt').forEach(function (b) {
      b.addEventListener('click', function () {
        if (state.busy) return;
        var k = parseInt(b.dataset.k, 10);
        var o = BUDGET.options[k];
        if (o.low) { renderLowTeaser(); return; }
        state.answers[4] = o.l;
        state.busy = true;
        card.querySelectorAll('.qz__opt').forEach(function (x) {
          var on = x === b;
          x.classList.toggle('is-on', on);
          x.setAttribute('aria-checked', on ? 'true' : 'false');
        });
        var nb = card.querySelector('.qz__next');
        if (nb) nb.disabled = false;
        setTimeout(function () { if (b.isConnected) goNext(4); }, 180);
      });
    });
    card.querySelector('.qz__info').addEventListener('click', function () {
      if (state.busy) return;
      renderCategories();
    });
    card.querySelector('.qz__back').addEventListener('click', function () {
      state.i = 3;
      renderQuestion(3);
    });
    card.querySelector('.qz__next').addEventListener('click', function () {
      if (state.answers[4] == null || state.busy) return;
      state.busy = true;
      goNext(4);
    });
  }

  function renderCategories() {
    state.busy = false;
    var items = BUDGET.categories.map(function (c) {
      return '<div class="qz__cat"><b>' + esc(c.k) + '</b><span>' + esc(c.d) + '</span></div>';
    }).join('');
    card.innerHTML =
      '<div class="qz__top"><span class="qz__badge">От чего складывается цена</span><span></span></div>' +
      '<div class="qz__bar"><i style="width:80%"></i></div>' +
      '<p class="qz__q">Ремонт, который мы делаем, можно разделить на категории 👇</p>' +
      '<div class="qz__cats">' + items + '</div>' +
      '<button type="button" class="sg-btn qz__why-btn">Понятно, выбрать бюджет</button>';
    card.querySelector('.qz__why-btn').addEventListener('click', renderBudget);
  }

  function renderLowTeaser() {
    state.busy = true;
    card.innerHTML =
      '<div class="qz__top"><span class="qz__badge">Уточнение</span><span>Спасибо за ответ</span></div>' +
      '<div class="qz__bar"><i style="width:80%"></i></div>' +
      '<div class="qz__rej">' +
        '<p class="qz__rej__t">' + BUDGET.lowTeaserTitle + '</p>' +
        '<p class="qz__rej__x">' + BUDGET.lowTeaserText + '</p>' +
        '<button type="button" class="sg-btn qz__why-btn">Почему?</button>' +
      '</div>';
    card.querySelector('.qz__why-btn').addEventListener('click', renderLowWhy);
  }

  function renderLowWhy() {
    state.busy = true;
    card.innerHTML =
      '<div class="qz__top"><span class="qz__badge">От чего складывается цена</span><span></span></div>' +
      '<div class="qz__bar"><i style="width:80%"></i></div>' +
      '<div class="qz__why">' +
        '<p class="qz__rej__t">' + BUDGET.lowWhyTitle + '</p>' +
        '<div class="qz__why__x">' + BUDGET.lowWhyText + '</div>' +
        '<button type="button" class="sg-btn qz__why-btn">' + BUDGET.info + '</button>' +
      '</div>';
    card.querySelector('.qz__why-btn').addEventListener('click', renderCategories);
  }

  function renderQuestion(i, initial) {
    state.busy = false;
    var q = QUIZ.questions[i];
    if (q.budget) { renderBudget(); return; }
    var pct = Math.round(i / QUIZ.questions.length * 100);
    var opts = q.opts.map(function (o, k) {
      var sel = state.answers[i] === k;
      var img = o.img ? '<img src="' + o.img + '" alt="" width="300" height="200" loading="eager" decoding="async">' : '';
      return '<button type="button" class="qz__opt' + (sel ? ' is-on' : '') + '" data-k="' + k + '" role="radio" aria-checked="' + (sel ? 'true' : 'false') + '">' +
        img + '<i></i><span>' + esc(o.l) + '</span></button>';
    }).join('');
    var nextLabel = i === LAST ? 'Получить расчёт' : 'Следующий вопрос';
    if (!initial || card.querySelectorAll('.qz__opt').length !== q.opts.length) card.innerHTML =
      '<div class="qz__top"><span class="qz__badge">Рассчитать стоимость ремонта БЕСПЛАТНО</span><span>Вопрос ' + (i + 1) + ' из ' + QUIZ.questions.length + ' · готово ' + pct + ' %</span></div>' +
      '<div class="qz__bar"><i style="width:' + pct + '%"></i></div>' +
      '<p class="qz__q" tabindex="-1">' + esc(q.t) + '</p>' +
      '<div class="qz__opts' + (q.img ? ' qz__opts--img' : '') + '" role="radiogroup">' + opts + '</div>' +
      '<div class="qz__nav">' +
        '<button type="button" class="qz__back"' + (i === 0 ? ' hidden' : '') + '>Назад</button>' +
        '<button type="button" class="sg-btn qz__next"' + (state.answers[i] == null ? ' disabled' : '') + '>' + nextLabel + '</button>' +
      '</div>';

    card.querySelectorAll('.qz__opt').forEach(function (b) {
      b.addEventListener('click', function () {
        if (state.busy) return;
        var k = parseInt(b.dataset.k, 10);
        // Отсекаем заявки по вторичному жилью — клиент с ними не работает.
        if (q.opts[k] && q.opts[k].reject) { renderReject(); return; }
        state.busy = true;
        state.answers[i] = k;
        card.querySelectorAll('.qz__opt').forEach(function (x) {
          var on = x === b;
          x.classList.toggle('is-on', on);
          x.setAttribute('aria-checked', on ? 'true' : 'false');
        });
        var nb = card.querySelector('.qz__next');
        if (nb) nb.disabled = false;
        // Выбор ответа сразу перелистывает вопрос, кнопка «Следующий вопрос» тоже работает.
        setTimeout(function () { if (b.isConnected) goNext(i); }, 180);
      });
    });
    card.querySelector('.qz__back').addEventListener('click', function () {
      if (i > 0) { state.i = i - 1; renderQuestion(state.i); }
    });
    card.querySelector('.qz__next').addEventListener('click', function () {
      if (state.answers[i] == null || state.busy) return;
      state.busy = true;
      goNext(i);
    });
  }

  function renderFinal() {
    // Ответы квиза попадут в заявку вместе с телефоном.
    window.AK_LEAD_EXTRA = {
      quiz_object: state.answers[0] != null && QUIZ.questions[0].opts[state.answers[0]] ? QUIZ.questions[0].opts[state.answers[0]].l : '',
      quiz_area: state.answers[1] != null && QUIZ.questions[1].opts[state.answers[1]] ? QUIZ.questions[1].opts[state.answers[1]].l : '',
      quiz_format: state.answers[2] != null && QUIZ.questions[2].opts[state.answers[2]] ? QUIZ.questions[2].opts[state.answers[2]].l : '',
      quiz_start: state.answers[3] != null && QUIZ.questions[3].opts[state.answers[3]] ? QUIZ.questions[3].opts[state.answers[3]].l : '',
      quiz_budget: state.answers[4] != null ? state.answers[4] : ''
    };
    card.innerHTML =
      '<div class="qz__top"><span class="qz__badge">Расчёт готов</span><span>Готово 100 %</span></div>' +
      '<div class="qz__bar"><i style="width:100%"></i></div>' +
      '<div class="qz__fin">' +
        '<p class="qz__ft">Готовим точный расчёт стоимости</p>' +
        '<p class="qz__gift-tag">+ дизайн-проект в подарок</p>' +
        '<form class="qz__form of__form" novalidate>' + formMarkup(true) + '</form>' +
      '</div>';
    var btn = card.querySelector('button[type="submit"]');
    if (btn) btn.innerHTML = 'Получить смету и дизайн-проект в подарок';
  }

  renderQuestion(0, true);
}

/* ---------- Галереи кейсов (свайп + стрелки + точки) ---------- */
function initCaseGalleries() {
  document.querySelectorAll('[data-gal]').forEach(function (gal) {
    var track = gal.querySelector('.cs__track');
    if (!track) return;
    var imgs = track.querySelectorAll('img');
    if (!imgs.length) return;
    var dotsBox = gal.querySelector('.cs__dots');
    var count = gal.querySelector('.cs__count');

    if (dotsBox) {
      dotsBox.innerHTML = Array.prototype.map.call(imgs, function (_, i) {
        return '<i' + (i === 0 ? ' class="is-on"' : '') + '></i>';
      }).join('');
    }

    function current() {
      var w = track.clientWidth || 1;
      return Math.max(0, Math.min(imgs.length - 1, Math.round(track.scrollLeft / w)));
    }
    function update() {
      var i = current();
      if (dotsBox) {
        dotsBox.querySelectorAll('i').forEach(function (d, k) {
          d.classList.toggle('is-on', k === i);
        });
      }
      if (count) count.textContent = (i + 1) + ' / ' + imgs.length;
    }

    gal.querySelectorAll('.cs__arr').forEach(function (a) {
      a.addEventListener('click', function () {
        track.scrollBy({ left: (+a.dataset.dir) * track.clientWidth, behavior: 'smooth' });
      });
    });
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  });
}

/* ---------- Слайдеры (sc) ---------- */
function initCarousels() {
  document.querySelectorAll('.sc').forEach(function (sc) {
    var track = sc.querySelector('.sc__track');
    if (!track) return;
    var dots = sc.querySelectorAll('.sc__dots i');
    var arrs = sc.querySelectorAll('.sc__arr');

    function step() {
      var first = track.firstElementChild;
      if (!first) return 300;
      var gap = parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap || 0) || 0;
      return first.getBoundingClientRect().width + gap;
    }
    function update() {
      var max = track.scrollWidth - track.clientWidth;
      var x = track.scrollLeft;
      sc.classList.toggle('is-start', x <= 4);
      sc.classList.toggle('is-end', x >= max - 4);
      if (dots.length) {
        var idx = Math.round(x / step());
        idx = Math.max(0, Math.min(dots.length - 1, idx));
        dots.forEach(function (d, i) { d.classList.toggle('is-on', i === idx); });
      }
    }
    arrs.forEach(function (a) {
      a.addEventListener('click', function () {
        track.scrollBy({ left: (+a.dataset.dir) * step(), behavior: 'smooth' });
      });
    });
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  });
}

/* ---------- Табы (ps) ---------- */
function initTabs() {
  document.querySelectorAll('.ps').forEach(function (ps) {
    var tabs = ps.querySelectorAll('.ps__tab');
    var panels = ps.querySelectorAll('.ps__panel');
    function activate(tab) {
      tabs.forEach(function (t, i) {
        var on = t === tab;
        t.classList.toggle('is-on', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.setAttribute('tabindex', on ? '0' : '-1');
        if (panels[i]) panels[i].hidden = !on;
      });
    }
    tabs.forEach(function (t) {
      t.addEventListener('click', function () { activate(t); });
      t.addEventListener('keydown', function (e) {
        var idx = Array.prototype.indexOf.call(tabs, t);
        var next = null;
        if (e.key === 'ArrowRight') next = tabs[idx + 1] || tabs[0];
        if (e.key === 'ArrowLeft') next = tabs[idx - 1] || tabs[tabs.length - 1];
        if (next) { e.preventDefault(); next.focus(); activate(next); }
      });
    });
  });
}

/* ---------- Карточки форматов (cn) ---------- */
function initFormatCards() {
  document.querySelectorAll('[data-cn]').forEach(function (cn) {
    var items = cn.querySelectorAll('.cn__i');
    items.forEach(function (item) {
      item.addEventListener('click', function () {
        items.forEach(function (o) { o.classList.toggle('is-on', o === item); });
      });
    });
  });
}

/* ---------- Exit-popup (попап на выходе) ---------- */
function initExitPopup() {
  if (sessionStorage.getItem('ak_exit')) return;
  var armed = false;
  setTimeout(function () { armed = true; }, 12000);
  function fire() {
    if (sessionStorage.getItem('ak_exit')) return;
    if (modal && modal.classList.contains('is-open')) return;
    sessionStorage.setItem('ak_exit', '1');
    openOffer('call', '');
  }
  document.addEventListener('mouseout', function (e) {
    if (!armed) return;
    if (!e.relatedTarget && e.clientY <= 0) fire();
  });
}

/* ---------- Якоря ---------- */
function initAnchors() {
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href="#top"]');
    if (a) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  });
}

if (location.search) document.querySelectorAll('a[href="privacy.html"]').forEach(function(a){ a.search=location.search; });
