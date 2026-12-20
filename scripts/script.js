//this places all content from the database into its html element.
fetch("/api/content")
    .then(res => res.json())
    .then(content => {
        document.querySelectorAll("[data-content]").forEach(element => {
            const text = content[element.dataset.content];
            if (text !== undefined) element.textContent = text;
        });
    })
    .catch(() => {});   // on failure, the default text in the HTML stays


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
autoTyperLoop();
