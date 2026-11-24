<!-- DO NOT EDIT ANYTHING BELOW THIS LINE -->

# robocomp.content

This repository contains the content of the [AGH Integra Science Club](knintegra.vercel.app) website.

## Important information

- Every pull request which doesn't have the required preamble will be **automatically rejected by CI**.

- The `lastmod` field is updated automatically by the CI pipeline on every push — no action needed from you.

## Requirements

- [Git](https://git-scm.com/) — to clone the repository

## Preparing the environment

1. Clone this repository

## CI validation pipeline

Every time a commit that touches one or more `content/**/*.md` files is pushed,
the **Validate and update lastmod** GitHub Actions workflow
(`.github/workflows/update-lastmod.yml`) runs the following steps **in order**:

1. **Lint** — runs [markdownlint](https://github.com/DavidAnson/markdownlint) on every
   changed file using the rules defined in `.markdownlint.yml`.
   **This check is mandatory — the push is rejected if any linting error is found.**
2. **Preamble check** — verifies that every changed file has the required YAML
   front-matter (see [What should be in the page](#what-should-be-in-the-page)).
   **This check is mandatory — the push is rejected if any required field is missing.**
3. **Draft check** — scans every changed file for `draft: true` in the preamble and
   emits a **warning** for each draft found.
   This check is **non-blocking**: drafts are frowned upon but accepted, because a draft
   page will not appear on the live website. The warning is visible in the GitHub Actions
   UI so that reviewers can make an informed decision.
4. **Update `lastmod`** — replaces the `lastmod` value with the current UTC timestamp
   (`YYYY-MM-DDTHH:MM:SSZ`) and commits the result back automatically.

| Check | Severity | Effect |
|---|---|---|
| Lint (`markdownlint`) | **Mandatory** | Hard fail — push is blocked |
| Required preamble fields | **Mandatory** | Hard fail — push is blocked |
| Draft documents (`draft: true`) | **Warning** | Soft warning — push is accepted |

No installation of any tool is required — the workflow runs entirely on
GitHub-hosted runners using only standard shell utilities and Node.js (pre-installed).

## Suggested extensions for VSCode

- [GitHub Markdown Preview](https://marketplace.visualstudio.com/items?itemName=bierner.github-markdown-preview)
- [markdownlint](https://marketplace.visualstudio.com/items?itemName=DavidAnson.vscode-markdownlint)
- [file-tree-generator](https://marketplace.visualstudio.com/items?itemName=Shinotatwu-DS.file-tree-generator)

## How to add new page

For image storage use [PostIMG](https://postimg.cc/)

To add new page you need to create new file in the `content` directory. File name should be the same as page name.
For example if you want to add page named `about` you need to create file named `about.md`.
When you want to create a subpage you need to create a directory with the same name as subpage name and create
a new page in that directory. For example if you want to add subpage named `about` you need to create directory
named `about` and create file named `index.md` in this directory.

## How to write content

To write content you need to use the markdown syntax. You can find more information about the markdown syntax
[here](https://www.markdownguide.org/).

## I want special functionality on my page

We have a few components that you can use to add special functionality to your page.
If you want something that is not in the list below, please contact
[Iwo Strzeboński](https://github.com/iwo-strzebonski) or add an issue to this repository.

Components are using the Nuxt MDC syntax.
You can find more information [here](https://content.nuxtjs.org/guide/writing/mdc/).

Example components for requests can be found [here](https://flowbite.com/blocks/marketing/content/).

### Academic year

More info about the Academic Year component can be found [here](docs/components/academic-year.md).

To add the current academic year to your page you need to use the following snippet:

```markdown
:academic-year
```

Why do we need this snippet? Because the academic year changes every year and
we don't want to update the year manually every year.

### Image carousel

More info about the Image Carousel component can be found [here](docs/components/image-carousel.md).

## What should be in the page

Every page should have the following YAML preamble at the top of the file:

```yaml
---
lastmod: <page last modification date - ISO-8601 UTC (YYYY-MM-DDTHH:mm:ssZ)>
head:
  meta:
    - name: keywords
      content: <page keywords>
    - name: robots
      content: index follow archive
    - name: author
      content: <author name>
    - name: copyright
      content: © 2023 KN Integra
    - name: createdAt
      content: <page creation date - ISO-8601 UTC (YYYY-MM-DDTHH:mm:ssZ)>
---
```

This snippet is used to store information about the page. You can change the content of this snippet to your needs.

**Note:** You **must** use the provided snippet and update the `lastmod` key every time you change the page.

**Every pull request which doesn't update the `lastmod` key and
doesn't have the provided snippet at the top of the file will be rejected.**

## How to add a new article

To add a new article you need to create a new file in the `content/blog/articles` directory.
File name should be the same as article name (with the `.md` extension),
but in lowercase, in the kebab case and in English.
For example if you want to add article named `How to write a new article`
you need to create file named `how-to-write-a-new-article.md`.

## How to add new image

To add new image you need to use the image storage such as [PostIMG](https://postimg.cc/) and copy the link to the image.
Then you can use this link in your markdown file.

## Translations (PL / EN)

Pages support Polish (`pl`) and English (`en`) localization with automatic bidirectional fallback (`pl` ↔ `en`) when
one language is omitted.

1. **Page metadata (`title` and `description`)** — add an optional `i18n` block to the YAML preamble:

   ```yaml
   i18n:
     pl:
       title: Polski tytuł strony
       description: Polski opis strony
     en:
       title: English page title
       description: English page description
   ```

2. **Bilingual sections** — use `::lang` with `#pl` and `#en` slots (if one slot is omitted, the available one is
   shown):

   ```markdown
   ::lang
   #pl
   ## Polski nagłówek

   Treść po polsku.

   #en
   ## English heading

   Content in English.
   ::
   ```

3. **Single-language blocks** — show a section only for one locale using `::lang{pl}` or `::lang{en}`:

   ```markdown
   ::lang{pl}
   Ten fragment wyświetli się wyłącznie w języku polskim.
   ::
   ```

4. **Inline text** — translate a short phrase inside a heading or paragraph using `:lang`:

   ```markdown
   :lang{pl="Tekst po polsku" en="Text in English"}
   ```

## Reusable snippets

Use snippets to share longer headings, notices, or recurring Markdown blocks (including `::lang` sections) across
multiple pages without duplicating content.

1. **Create a snippet file** inside `content/_snippets/<name>.md` (for example `content/_snippets/main-notice.md`).
   - You can also place edition-specific overrides in `content/archive/<year>/_snippets/<name>.md`; archive pages check
     their year folder first and fall back to the global snippet if none exists.
   - Snippets may use subdirectories (e.g. `headers/event-intro`), letters, digits, `-`, and `_`, but segment names
     cannot start with `_`, and `..`, `\`, spaces, or special characters are rejected.

2. **Embed the snippet** in any `.md` file using `::content-snippet`:

   ```markdown
   <!-- markdownlint-disable MD003 MD007 -->
   ::content-snippet{name="main-notice"}
   ::
   <!-- markdownlint-enable MD003 MD007 -->
   ```

   An optional `#fallback` slot can be provided inside `::content-snippet` in case the target snippet is missing:

   ```markdown
   ::content-snippet{name="main-notice"}
   #fallback
   Fallback text if the snippet is unavailable.
   ::
   ```

3. **Validation, routing, and safety rules**:
   - Snippet files are treated as partials (`_partial: true`): they do **not** create public page URLs and are excluded
     from `/sitemap` and `/sitemap.xml`.
   - In CI, files under `content/_snippets/*` (and `content/archive/<year>/_snippets/*`) do **not** require the SEO
     preamble or `lastmod` updates, while `markdownlint` still runs using `content/_snippets/.markdownlint.yml` (`MD041`
     and `MD025` are disabled for fragments).
   - Cyclic references between snippets are blocked, and nesting is limited to a maximum depth of `5`.

## What you shouldn't do

- You shouldn't edit nor remove any file in the `root` and `docs` directory.
  This directory is used to store information about the website.
- You shouldn't edit nor remove the `README.md` file.
  This file is used to store instructions about the writing content for the website.
- You shouldn't edit nor remove the `index.md` file.
  This file is used to store information about the website.
- You shouldn't edit nor remove any file which is a page for HTTP method.
  This pages are used to display information about HTTP methods (eg. GET, POST, etc.).
- You shouldn't edit nor remove the `teapot.md` file.
  This file is used to store information about the HTTP 418 status code (**INCREDIBLY IMPORTANT**).
  - Really, don't remove this file. It's important.
- You **shouldn't push draft pages** (`draft: true` in the preamble).
  Drafts are accepted by CI with a warning, but they are strongly discouraged.
  A draft page will not appear on the live website.
  Only use `draft: true` for work-in-progress content that is actively being developed
  and must not yet be visible — and remove it before the page is considered finished.
