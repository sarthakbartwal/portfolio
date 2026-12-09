const root = document.documentElement;
const nav = document.querySelector(".navigation");
const reduceMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;

/* Small helper to create the extra elements */
function createElement(tag, className, parent) {
  const element = document.createElement(tag);
  element.className = className;
  parent.appendChild(element);
  return element;
}

/* ---------- Dark / light mode ---------- */
const menu = document.querySelector(".pills");
if (menu) {
  const item = createElement("li", "list-inline", menu);
  const toggle = createElement("button", "theme-toggle", item);
  toggle.type = "button";

  const setTheme = (theme) => {
    root.dataset.theme = theme;
    toggle.textContent = theme === "dark" ? "☀" : "☾";
    toggle.setAttribute(
      "aria-label",
      theme === "dark" ? "Switch to light mode" : "Switch to dark mode",
    );
  };

  let saved = null;
  try {
    saved = localStorage.getItem("theme");
  } catch (error) {}
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  setTheme(saved || (prefersDark ? "dark" : "light"));

  toggle.addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    setTheme(next);
    try {
      localStorage.setItem("theme", next);
    } catch (error) {}
  });
}

/* ---------- Highlight the current page ---------- */
document.querySelectorAll(".navigation .link").forEach((link) => {
  const clean = (url) => url.split(/[?#]/)[0].replace(/index\.html$/, "");
  if (clean(link.href) === clean(window.location.href)) {
    link.setAttribute("aria-current", "page");
  }
});

/* ---------- Scroll bar, shrinking nav, back-to-top ---------- */
const progress = createElement("div", "scroll-progress", document.body);
const toTop = createElement("button", "to-top", document.body);
toTop.type = "button";
toTop.textContent = "↑";
toTop.setAttribute("aria-label", "Back to top");
toTop.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
});

function onScroll() {
  const max = root.scrollHeight - window.innerHeight;
  const ratio = max > 0 ? window.scrollY / max : 0;
  progress.style.transform = `scaleX(${ratio})`;
  if (nav) nav.classList.toggle("is-scrolled", window.scrollY > 20);
  toTop.classList.toggle("is-visible", window.scrollY > 400);
}
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

/* ---------- Reveal cards while scrolling ---------- */
if ("IntersectionObserver" in window && !reduceMotion) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 },
  );
  document.querySelectorAll(".section").forEach((section) => {
    section.classList.add("reveal");
    observer.observe(section);
  });
}

/* ---------- 3D tilt and glow on cards ---------- */
if (!reduceMotion && window.matchMedia("(hover: hover)").matches) {
  document.querySelectorAll(".container").forEach((card) => {
    card.addEventListener("mousemove", (event) => {
      const box = card.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      card.style.setProperty("--x", `${x}px`);
      card.style.setProperty("--y", `${y}px`);
      const tiltX = (0.5 - y / box.height) * 5;
      const tiltY = (x / box.width - 0.5) * 5;
      card.style.transform = `perspective(900px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) translateY(-4px)`;
    });
    card.addEventListener("mouseleave", () => {
      card.style.transform = "";
    });
  });
}

/* ---------- Button ripple ---------- */
document.querySelectorAll(".button").forEach((button) => {
  button.addEventListener("pointerdown", (event) => {
    const box = button.getBoundingClientRect();
    const ripple = createElement("span", "ripple", button);
    ripple.style.left = `${event.clientX - box.left}px`;
    ripple.style.top = `${event.clientY - box.top}px`;
    setTimeout(() => ripple.remove(), 600);
  });
});

/* ---------- Project search (Projects page only) ---------- */
const grid = document.querySelector(".project-grid");
if (grid) {
  const search = document.createElement("input");
  search.type = "search";
  search.className = "project-search";
  search.placeholder = "Search projects...";
  search.setAttribute("aria-label", "Search projects");
  grid.before(search);

  const empty = document.createElement("p");
  empty.className = "no-results";
  empty.textContent = "No projects found.";
  empty.hidden = true;
  grid.after(empty);

  search.addEventListener("input", () => {
    const query = search.value.trim().toLowerCase();
    let matches = 0;
    grid.querySelectorAll(".section").forEach((card) => {
      const text =
        card.querySelector(".quik").textContent +
        card.querySelector("p").textContent;
      card.hidden = !text.toLowerCase().includes(query);
      if (!card.hidden) matches++;
    });
    empty.hidden = matches > 0;
  });
}

/* ---------- Blog posts ---------- */
const article = document.querySelector(".all");
if (article) {
  const cards = article.querySelectorAll(".hone, .htwo, .hthree, .hfour");
  const make = (tag, className) => {
    const element = document.createElement(tag);
    element.className = className;
    return element;
  };

  /* title inside the cover banner */
  const cover = document.querySelector(".navigation + .hero");
  if (cover) {
    const title = make("h1", "post-title");
    title.textContent = document.title.split(" | ")[0];
    cover.appendChild(title);
  }

  /* topic bar */
  const topics = make("div", "post-topics");
  cards.forEach((card, index) => {
    if (!card.id) card.id = `topic-${index + 1}`;
    const link = make("a", "");
    link.href = `#${card.id}`;
    link.textContent = card.querySelector("h3").textContent;
    topics.appendChild(link);
  });
  article.before(topics);
  topics.style.maxWidth = "1040px";
  topics.style.marginInline = "auto";

  /* enlarged picture viewer */
  const lightbox = make("dialog", "post-lightbox");
  const bigImage = document.createElement("img");
  lightbox.appendChild(bigImage);
  document.body.appendChild(lightbox);
  lightbox.addEventListener("click", () => lightbox.close());

  /* put each picture in a frame, beside the text if its shape allows */
  let sideCount = 0;
  cards.forEach((card) => {
    const image = card.querySelector(".hero-img");
    if (!image) return;
    const holder = image.closest(".hero") || image;

    const text = make("div", "post-text");
    [...card.children].forEach((child) => {
      if (child !== holder) text.appendChild(child);
    });

    const figure = make("figure", "post-figure");
    const zoom = make("button", "post-zoom");
    zoom.type = "button";
    zoom.setAttribute("aria-label", `Enlarge picture: ${image.alt}`);
    const caption = make("figcaption", "");
    caption.textContent = `${image.alt} (click to enlarge)`;
    zoom.appendChild(image);
    figure.append(zoom, caption);
    if (holder !== image) holder.remove();
    card.append(text, figure);

    zoom.addEventListener("click", () => {
      bigImage.src = image.src;
      bigImage.alt = image.alt;
      lightbox.showModal();
    });

    /* very wide pictures stay full width so they remain readable */
    const arrange = () => {
      if (image.naturalWidth / image.naturalHeight <= 2) {
        card.classList.add("is-side");
        if (sideCount++ % 2) card.classList.add("is-flipped");
      }
    };
    if (image.complete && image.naturalWidth) arrange();
    else image.addEventListener("load", arrange, { once: true });
  });

  /* reveal on scroll */
  if ("IntersectionObserver" in window && !reduceMotion) {
    const cardObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          cardObserver.unobserve(entry.target);
        }
      });
    });
    cards.forEach((card) => {
      card.classList.add("reveal");
      cardObserver.observe(card);
    });
  }
}
