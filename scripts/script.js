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

function buildFigure({ file, alt, caption }) {
    const figure = document.createElement("figure");
    const img = document.createElement("img");
    img.src = `/images/${file}`;
    img.alt = alt;
    img.loading = "lazy";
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
        if (photos.length === 0) return;   // nothing uploaded, keep the defaults
        container.replaceChildren(...photos.map(buildFigure));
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
        gallery.setAttribute("data-gallery", this.galleryName);
        document.querySelector(".OutreachExamplesContainer").append(example);
        fillImages();
        return example;
    }
    
}

new OutreachExample("Urban Rescue", "outreach.urbanrescue.body", "outreach.urbanRescue.logo", "outreach.urbanRescue.gallery", "./On-Site-images/urban-rescue-logo.png");
