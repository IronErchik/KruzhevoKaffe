"use strict";

const select = (query, root = document) => root.querySelector(query);
const all = (query, root = document) => [...root.querySelectorAll(query)];
const cycle = (index, length) => (index + length) % length;

// На узких экранах навигация открывается под шапкой.
const burger = select(".burger");
const nav = select("nav");
function showNav(open) {
  nav.classList.toggle("open", open);
  burger.setAttribute("aria-expanded", String(open));
  burger.setAttribute("aria-label", open ? "Закрыть навигацию" : "Открыть навигацию");
}
burger.addEventListener("click", () => showNav(!nav.classList.contains("open")));
document.addEventListener("click", event => {
  if (!burger.contains(event.target) && nav.classList.contains("open")) showNav(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    showNav(false);
    burger.focus();
  }
});
matchMedia("(max-width: 800px)").addEventListener("change", () => showNav(false));

// Порядок слайдов совпадает с порядком категорий меню.
const scenes = all(".scene");
const dots = all(".dots button");
const leads = [
  select("#lead").textContent,
  "Утром достаём из печи румяные ватрушки с творогом и северной брусникой.",
  "Согрейтесь после прогулки чаем с клюквой, апельсином и веточкой розмарина."
];
const tabs = all('[role="tab"]');
const panels = all('[role="tabpanel"]');
const menuPhoto = select(".menu-photo");
const menuImages = [
  [menuPhoto.getAttribute("src"), menuPhoto.alt],
  [scenes[1].getAttribute("src"), "Ватрушка с брусникой на фарфоровой тарелке"],
  [scenes[2].getAttribute("src"), "Клюквенный чай с розмарином в стеклянной кружке"]
];
let slide = 0;
function showSlide(index) {
  slide = cycle(index, scenes.length);
  scenes.forEach((image, i) => {
    image.classList.toggle("current", i === slide);
    dots[i].setAttribute("aria-pressed", String(i === slide));
  });
  select("#lead").textContent = leads[slide];
}
select(".switcher .prev").addEventListener("click", () => showSlide(slide - 1));
select(".switcher .next").addEventListener("click", () => showSlide(slide + 1));
dots.forEach((dot, i) => dot.addEventListener("click", () => showSlide(i)));

function showCategory(index) {
  tabs.forEach((tab, i) => {
    tab.setAttribute("aria-selected", String(i === index));
    tab.tabIndex = i === index ? 0 : -1;
    panels[i].hidden = i !== index;
  });
  [menuPhoto.src, menuPhoto.alt] = menuImages[index];
}
tabs.forEach((tab, i) => {
  tab.addEventListener("click", () => showCategory(i));
  tab.addEventListener("keydown", event => {
    const keys = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: tabs.length - 1 };
    if (!Object.hasOwn(keys, event.key)) return;
    event.preventDefault();
    const next = cycle(keys[event.key], tabs.length);
    tabs[next].focus();
    showCategory(next);
  });
});
select(".hero-action").addEventListener("click", () => showCategory(slide));

// Галерея с поддержкой клавиатуры и жестов.
const gallery = select("dialog");
const thumbs = all(".grid img");
const largePhoto = select(".large-photo");
let activePhoto = 0;
function viewPhoto(index) {
  activePhoto = cycle(index, thumbs.length);
  const photo = thumbs[activePhoto];
  largePhoto.src = photo.src;
  largePhoto.alt = photo.alt;
  select("figcaption", gallery).textContent = photo.alt;
}
thumbs.forEach((photo, i) => {
  const button = photo.parentElement;
  button.setAttribute("aria-label", "Увеличить — " + photo.alt);
  button.setAttribute("aria-haspopup", "dialog");
  button.insertAdjacentHTML("beforeend", '<svg class="icon" aria-hidden="true"><use href="#enlarge"/></svg>');
  button.addEventListener("click", () => {
    viewPhoto(i);
    gallery.showModal();
  });
});
select(".close", gallery).addEventListener("click", () => gallery.close());
select(".prev", gallery).addEventListener("click", () => viewPhoto(activePhoto - 1));
select(".next", gallery).addEventListener("click", () => viewPhoto(activePhoto + 1));
gallery.addEventListener("click", event => {
  if (event.target === gallery) gallery.close();
});
gallery.addEventListener("keydown", event => {
  if (event.key === "ArrowRight") viewPhoto(activePhoto + 1);
  if (event.key === "ArrowLeft") viewPhoto(activePhoto - 1);
});
function onSwipe(area, change) {
  let start;
  area.addEventListener("touchstart", event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  area.addEventListener("touchend", event => {
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) change(dx < 0 ? 1 : -1);
    start = null;
  }, { passive: true });
}
onSwipe(gallery, step => viewPhoto(activePhoto + step));
onSwipe(select(".hero"), step => showSlide(slide + step));

// Форма не хранит данные. Письмо отправляет сам посетитель в почтовом приложении.
const form = select("form");
const fields = form.elements;
const prepared = select(".prepared");
const copy = select(".copy");
const fallback = select(".fallback");
function validate(field) {
  const value = field.value.trim();
  let error = "";
  if (!value) error = "Заполните это поле.";
  else if (field.type === "email" && (!value.includes("@") || field.validity.typeMismatch)) {
    error = "Введите email с символом @, например name@example.ru.";
  }
  field.setCustomValidity(error);
}
all("input, textarea[required]", form).forEach(field => {
  field.addEventListener("input", () => {
    validate(field);
    prepared.hidden = true;
  });
  field.addEventListener("invalid", () => validate(field));
});
form.addEventListener("submit", event => {
  event.preventDefault();
  const person = fields.namedItem("name").value.trim();
  const email = fields.namedItem("email").value.trim();
  const message = fields.namedItem("message").value.trim();
  const subject = "Вопрос для кофейни «Кружево»";
  const body = message + "\r\n\r\n" + person + "\r\nEmail для ответа: " + email;
  fallback.value = body;
  fallback.hidden = true;
  prepared.hidden = false;
  copy.textContent = "Скопировать текст";
  location.href = form.getAttribute("action") + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
});
copy.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(fallback.value);
    copy.textContent = "Текст скопирован";
  } catch {
    fallback.hidden = false;
    fallback.focus();
    fallback.select();
    copy.textContent = "Выделить текст";
  }
});
