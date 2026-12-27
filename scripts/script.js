//this places all content from the database into its html element.
fetch("/api/content")
    .then(res => res.ok ? res.json() : {})
    .catch(() => ({}))
    .then(content => {
        document.querySelectorAll("[data-content]").forEach(element => {
            const text = content[element.dataset.content];
            if (text !== undefined) element.textContent = text;
        });

        document.querySelectorAll("[data-counter]").forEach(counter => {
            buildCounter(counter, content[counter.dataset.counter] || counter.dataset.fallback);
        });
});

const galleryCache = new Map();

// One request per gallery name, even if several elements use it
function getGallery(name) {
    if (!galleryCache.has(name)) {
        galleryCache.set(name,
            fetch(`/api/images?gallery=${encodeURIComponent(name)}`)
                .then(res => res.ok ? res.json() : [])
                .catch(() => [])
        );
    }
    return galleryCache.get(name);
}

function buildFigure({ file, alt, caption }, index) {
    const figure = document.createElement("figure");
    const img = document.createElement("img");
    const url = `/images/${file}`;
    if (index < 4) img.src = url;      // first few load now
    else img.dataset.src = url;        // the rest load when the deck reaches them
    img.alt = alt;
    figure.append(img);

    if (caption) {
        const cap = document.createElement("figcaption");
        cap.textContent = caption;
        figure.append(cap);
    }
    return figure;
}

function fillImages() {
    // Fill every gallery container with all of its photos
    document.querySelectorAll("[data-gallery]").forEach(async (container) => {
    const photos = await getGallery(container.dataset.gallery);
    if (photos.length > 0) container.replaceChildren(...photos.map(buildFigure));
    initDeck(container);
});

    // Single image spots: the first photo in the gallery
    document.querySelectorAll("[data-image]").forEach(async (img) => {
        const [photo] = await getGallery(img.dataset.image);
        if (!photo) return;
        img.src = `/images/${photo.file}`;
        if (photo.alt) img.alt = photo.alt;
    });
}
fillImages();

let autoTyperSayings = [
    "the oldest team in Louisiana.",
    "bringing STEM to everyone.",
    "from the heart of New Orleans.",
    "innovating for the future.",
    "Men of faith and Men for others.",
    "Go Jays!"
];

let autoTyperIndex = Math.floor((autoTyperSayings.length-1) * Math.random());
let curCharIndex = 0;
let pauseAfterTyping = true;

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function autoTyperLoop(){
    const autoTyperBox = document.querySelector(".autoTyper");

    const atEndOfSaying = autoTyperSayings[autoTyperIndex].length <= curCharIndex;
    const isEmpty = autoTyperBox.textContent.trim() === "";
    
    if (!atEndOfSaying){
        pauseAfterTyping = true;
        autoTyperBox.append(autoTyperSayings[autoTyperIndex].charAt(curCharIndex));
        curCharIndex++;
        await sleep(40*Math.random() + 70);// Adjust the speed of the typing effect
    } else {
        if (pauseAfterTyping){
            pauseAfterTyping = false;
            autoTyperBox.classList.remove("typing");
            await sleep(500*Math.random() + 1400);
            autoTyperBox.classList.add("typing");
        }
        autoTyperBox.textContent = autoTyperBox.textContent.slice(0, -1);
        
        if (isEmpty){
        curCharIndex = 0; 
        autoTyperIndex === autoTyperSayings.length-1 ? autoTyperIndex = 0: autoTyperIndex++;
        }
        await sleep(20*Math.random() + 30);
    }
    requestAnimationFrame(autoTyperLoop);
}
if (document.querySelector(".autoTyper") != null) autoTyperLoop();


const DIGITS = "0 1 2 3 4 5 6 7 8 9";

function buildCounter(counter, rawValue) {
    const digits = String(rawValue).replace(/\D/g, "").slice(0, 6);   // digits only, max 6 places
    if (!digits) return;

    counter.setAttribute("role", "img");
    counter.setAttribute("aria-label", digits);

    counter.replaceChildren(...[...digits].map(() => {
    const cell = document.createElement("div");
    cell.className = "DrumDigit";
    cell.setAttribute("aria-hidden", "true");

    const slide = document.createElement("div");
    slide.className = "DrumSlide";
    slide.textContent = DIGITS;

        cell.append(slide);
        return cell;
        }));

    void counter.offsetWidth;   // let the browser register the starting position (0) so the roll animates

    const observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        counter.querySelectorAll(".DrumSlide").forEach((slide, i) => {
            slide.style.setProperty("--digit", digits[i]);
        });
        observer.disconnect();
    }, { threshold: 0.5 });

    observer.observe(counter);
}

const TILTS = [-2.5, 3, -4, 2, -1.5, 4, -3, 1.5];
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

function makeButton(label, ariaLabel, onClick) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "deckBtn";
    button.textContent = label;
    button.setAttribute("aria-label", ariaLabel);
    button.addEventListener("click", onClick);
    return button;
}

function initDeck(deck) {
    if (deck.dataset.deckReady) return;
    const cards = [...deck.querySelectorAll(":scope > figure")];
    const n = cards.length;
    if (n === 0) { deck.hidden = true; return; }   // nothing to show
    deck.dataset.deckReady = "true";

    cards.forEach((card, i) => card.style.setProperty("--tilt", TILTS[i % TILTS.length]));

    let top = 0;            // index of the card on top
    let leaving = null;     // card currently flying off
    let busy = false;
    let count, status;

    function load(card) {
        const img = card.querySelector("img");
        if (img && img.dataset.src) {
            img.src = img.dataset.src;
            delete img.dataset.src;
        }
    }

    function layout() {
        cards.forEach((card, i) => {
            if (card === leaving) return;
            const pos = (i - top + n) % n;      // 0 = top of the deck
            card.style.setProperty("--pos", Math.min(pos, 3));
            card.toggleAttribute("data-deep", pos >= 3);
            card.setAttribute("aria-hidden", pos !== 0);
            if (pos <= 3 || pos === n - 1) load(card);
        });
        if (count) {
            count.textContent = `${top + 1} / ${n}`;
            const alt = cards[top].querySelector("img")?.alt;
            status.textContent = `Photo ${top + 1} of ${n}` + (alt ? `: ${alt}` : "");
        }
    }

    function go(dir) {
        if (busy || n < 2) return;
        busy = true;

        if (dir > 0) {
            // top card flies off, then goes to the back of the deck
            leaving = cards[top];
            leaving.classList.add("flyOut");
            top = (top + 1) % n;
            layout();
            setTimeout(() => {
                const card = leaving;
                card.classList.add("noAnim");
                card.classList.remove("flyOut");
                leaving = null;
                layout();
                void card.offsetWidth;
                card.classList.remove("noAnim");
                busy = false;
            }, reduceMotion.matches ? 0 : 350);
        } else {
            // the card at the back slides in from the side onto the top
            const incoming = cards[(top - 1 + n) % n];
            incoming.classList.add("noAnim", "flyOut");
            incoming.style.setProperty("--pos", 0);
            incoming.removeAttribute("data-deep");
            load(incoming);
            void incoming.offsetWidth;
            incoming.classList.remove("noAnim");
            top = (top - 1 + n) % n;
            layout();
            incoming.classList.remove("flyOut");
            setTimeout(() => { busy = false; }, reduceMotion.matches ? 0 : 400);
        }
    }

    if (n > 1) {
        const controls = document.createElement("div");
        controls.className = "deckControls";
        count = document.createElement("span");
        count.className = "deckCount";
        count.setAttribute("aria-hidden", "true");
        status = document.createElement("span");
        status.className = "srOnly";
        status.setAttribute("aria-live", "polite");
        controls.append(
            makeButton("‹", "Previous photo", () => go(-1)),
            count,
            makeButton("›", "Next photo", () => go(1)),
            status
        );
        deck.append(controls);

        deck.tabIndex = 0;
        deck.setAttribute("role", "group");

        deck.addEventListener("keydown", (e) => {
            if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
            if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
        });

        // click or tap advances; swipe left or right moves either way
        let startX = null;
        deck.addEventListener("pointerdown", (e) => {
            if (e.target.closest(".deckControls")) return;
            startX = e.clientX;
        });
        deck.addEventListener("pointerup", (e) => {
            if (startX === null) return;
            const dx = e.clientX - startX;
            startX = null;
            if (dx < -40) go(1);
            else if (dx > 40) go(-1);
            else if (Math.abs(dx) < 10) go(1);
        });
        deck.addEventListener("pointercancel", () => { startX = null; });
    }

    layout();
}

class OutreachExample{
    constructor(title, content, logo, galleryName, onsitelogo){
        this.title = title;
        this.content = content;
        this.logo = logo;
        this.galleryName = galleryName;
        this.onsitelogo = onsitelogo;

        this.element = this.createElement();
    }

    createElement(){    
        const template = document.querySelector("#OutreachExampleTemplate");
        const example = template.content.cloneNode(true).querySelector(".Example");
        const logo = example.querySelector(".OutreachExample img");
        const title = example.querySelector("#ExampleTitle");
        const content = example.querySelector(".OutreachExample div");
        const gallery = example.querySelector(".gallery");

        title.textContent = this.title;
        logo.setAttribute("src", this.onsitelogo);
        logo.setAttribute("data-image", this.logo);
        content.setAttribute("data-content", this.content);
        example.querySelector(".deck").dataset.gallery = this.galleryName;
        document.querySelector(".OutreachExamplesContainer").append(example);
        fillImages();
        return example;
    }
    
}

new OutreachExample("Urban Rescue", "outreach.urbanrescue.body", "outreach.urbanRescue.logo", "outreach.urbanRescue.gallery", "./On-Site-images/urban-rescue-logo.png");
