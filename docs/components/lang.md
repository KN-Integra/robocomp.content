# How to use the Lang component

## Description

The `Lang` component enables bilingual (`pl` and `en`) content inside a single Markdown file with automatic
bidirectional fallback whenever one language version is missing.

## Usage — Block sections (`::lang` with `#pl` / `#en` slots)

Use `::lang` with `#pl` and `#en` slots for multi-paragraph sections, headings, and lists:

```markdown
::lang
#pl

# Kontakt

Opis po polsku.

#en

# Contact

Description in English.
::
```

## Usage — Inline labels (`:lang{pl="..." en="..."}`)

Use `:lang` inline next to shared links, names, emails, or phone numbers so shared data is not duplicated:

```markdown
- **:lang{pl="Kontakt Główny" en="Main Contact"}**: [kontakt@robocomp.info](mailto:kontakt@robocomp.info)
```

Inside raw HTML tags (such as `<a href="...">` or `<address>`), use the HTML element form:

```html
<a href="../docs/pdf/Regulamin.pdf" target="_blank">
  <lang pl="Regulamin Główny" en="Main Regulations"></lang>
</a>
```

## Usage — Single-language block (`::lang{pl}` / `::lang{en}`)

To show a block only when a specific language is active (without fallback):

```markdown
::lang{pl}
Treść widoczna wyłącznie w języku polskim.
::
```
