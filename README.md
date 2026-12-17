# Unit Price

Compare shelf prices by package size. Enter the price and the amount, and the tool shows the price per ounce, fluid ounce, or item. The cheaper package in each group is marked **Better buy**.

Weight, volume, and count stay in separate groups. A pound of apples is not compared with a fluid ounce of milk.

The list stays in this browser.

## Link to share

https://chio-llc.github.io/unit-price/

Send that URL. People open it and use the tool. The **Donate** button is in the header.

## Deploy to GitHub Pages for free

GitHub's free plan serves Pages sites from **public** repositories. This project publishes the built site on a `gh-pages` branch.

1. Push this project to a public GitHub repository.
2. Build with the repository name as the base path. For this repo the name is `unit-price`:

   ```bash
   npm install
   BASE_PATH=/unit-price/ npm run build
   ```

   If your repository name is different, change that path to `/your-repository-name/`.

3. From the `dist` folder, publish that build to the `gh-pages` branch:

   ```bash
   cd dist
   git init -b gh-pages
   git add -A
   git commit -m "Publish site"
   git remote add origin https://github.com/OWNER/REPO.git
   git push -u origin gh-pages --force
   ```

   Replace `OWNER/REPO` with your repository. `--force` replaces the previous Pages build.

4. Open **Settings → Pages**.
5. Under **Build and deployment**, choose **Deploy from a branch**.
6. Set the branch to **gh-pages** and the folder to **/ (root)**, then save.
7. Wait until the Pages deployment at the top of that settings page turns green.
8. Share `https://<username>.github.io/<repository>/`.

For this repository that link is https://chio-llc.github.io/unit-price/.

## Donate button

The header button opens the URL in `donateUrl` inside `src/config.ts`. It currently points at GitHub Sponsors for `chio-llc`. Change that one line for Ko-fi, PayPal, or another page, then push to `main`. If GitHub says Sponsors is not set up, enable it in the account's Sponsors settings.

## Run it locally

```bash
npm install
npm test
npm run dev
```

The dev server uses `/` as the base path. The Pages build sets the base path to the repository name.
