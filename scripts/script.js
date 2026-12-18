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