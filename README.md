# Screenplay Writer

A standalone HTML, CSS, and JavaScript editor for writing, formatting, and printing a screenplay. Drafts save to the current browser and site address. Use the editable download to move a draft to another browser or back it up before clearing site data.

## Preview locally

From this folder, run the following command with Python 3 installed.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open [Screenplay Writer on localhost](http://127.0.0.1:8000/). The page also opens directly from `index.html`, but a local HTTP server gives browser storage a consistent origin.

## Write and back up a draft

Open **Quick syntax guide** for the supported [Fountain syntax](https://fountain.io/syntax/), or choose **Use example** to load a short scene. Fill in **Title page** if you want a cover. **Download editable draft** saves the script and title-page fields in a UTF-8 `.fountain` file. **Import draft** restores them.

Choose **Print / Save as PDF** to open the browser print dialog. Select **Save as PDF** for a file. Turn off **Headers and footers** in the printer settings if your browser adds the date or URL. The print stylesheet uses US Letter paper and flows the script across pages.

## Deploy to Vercel

1. Push this folder to a Git repository and import it as a new Vercel project. Select this folder as the Root Directory if it is inside a larger repository.
2. Select **Other** as the Framework Preset, leave the Build Command blank, and serve the project root (`.`) as the Output Directory.
3. Select **Deploy**. [Vercel static build instructions](https://vercel.com/docs/builds#skipping-the-build-step)
