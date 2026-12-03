import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const PALETTE_KEYS = ['blue', 'red', 'black', 'dark-1', 'dark-2', 'dark-3', 'white', 'light-1', 'light-2']
const HEX_COLOR_RE = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/
const CONTENT_ROUTE_RE = /^\/(blog|docs|archive)(?:\/|$)/
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function hasControlCharacter(value) {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i)
    if (code <= 0x1f || code === 0x7f) {
      return true
    }
  }
  return false
}

function hasForbiddenBodyControlChar(value) {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i)
    if (code === 0x0a || code === 0x0d) {
      continue
    }
    if (code <= 0x1f || code === 0x7f) {
      return true
    }
  }
  return false
}

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isFiniteNumberInRange(value, min, max) {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
}

function isIntegerInRange(value, min, max) {
  return isFiniteNumberInRange(value, min, max) && Number.isInteger(value)
}

function loadJsonFile(relativePath, errors) {
  const fullPath = resolve(process.cwd(), relativePath)
  let raw
  try {
    raw = readFileSync(fullPath, 'utf-8')
  } catch (error) {
    errors.push(`${relativePath}: cannot read file (${error instanceof Error ? error.message : String(error)})`)
    return null
  }

  try {
    return JSON.parse(raw)
  } catch (error) {
    errors.push(`${relativePath}: invalid JSON (${error instanceof Error ? error.message : String(error)})`)
    return null
  }
}

function validateAllowedKeys(obj, allowedKeys, context, errors) {
  const unknownKeys = Object.keys(obj).filter((key) => !allowedKeys.includes(key))
  if (unknownKeys.length > 0) {
    errors.push(`${context}: unknown key(s): ${unknownKeys.join(', ')}`)
  }
}

function validatePalette(errors) {
  const path = 'preferences/palette.json'
  const data = loadJsonFile(path, errors)
  if (data === null) {
    return
  }

  if (!isPlainObject(data)) {
    errors.push(`${path}: root value must be a JSON object`)
    return
  }

  validateAllowedKeys(data, PALETTE_KEYS, path, errors)

  for (const key of PALETTE_KEYS) {
    if (!(key in data)) {
      errors.push(`${path}: missing required key "${key}"`)
      continue
    }

    const value = data[key]
    if (typeof value !== 'string' || !HEX_COLOR_RE.test(value.trim())) {
      errors.push(`${path}: "${key}" must be a 3- or 6-digit hex color string (e.g. "#00ACDC"), got ${JSON.stringify(value)}`)
    }
  }
}

function validateDisplay(errors) {
  const path = 'preferences/display.json'
  const data = loadJsonFile(path, errors)
  if (data === null) {
    return
  }

  if (!isPlainObject(data)) {
    errors.push(`${path}: root value must be a JSON object`)
    return
  }

  validateAllowedKeys(data, ['hexagons', 'organizersCarousel'], path, errors)

  const hexagons = data.hexagons
  if (!isPlainObject(hexagons)) {
    errors.push(`${path}: "hexagons" must be an object`)
    return
  }

  validateAllowedKeys(
    hexagons,
    ['animationDurationSeconds', 'togglesPerSecond', 'heroCursor', 'heroPhotoShowcase'],
    `${path}.hexagons`,
    errors
  )

  if (!isFiniteNumberInRange(hexagons.animationDurationSeconds, 0, 30)) {
    errors.push(
      `${path}: "hexagons.animationDurationSeconds" must be a finite number in [0, 30], got ${JSON.stringify(hexagons.animationDurationSeconds)}`
    )
  }

  if (!isFiniteNumberInRange(hexagons.togglesPerSecond, 0, 60)) {
    errors.push(
      `${path}: "hexagons.togglesPerSecond" must be a finite number in [0, 60], got ${JSON.stringify(hexagons.togglesPerSecond)}`
    )
  }

  const heroCursor = hexagons.heroCursor
  if (!isPlainObject(heroCursor)) {
    errors.push(`${path}: "hexagons.heroCursor" must be an object`)
    return
  }

  validateAllowedKeys(heroCursor, ['minRadius', 'maxRadius', 'animationDurationSeconds'], `${path}.hexagons.heroCursor`, errors)

  const validMin = isIntegerInRange(heroCursor.minRadius, 0, 15)
  if (!validMin) {
    errors.push(
      `${path}: "hexagons.heroCursor.minRadius" must be an integer in [0, 15], got ${JSON.stringify(heroCursor.minRadius)}`
    )
  }

  const validMax = isIntegerInRange(heroCursor.maxRadius, 0, 20)
  if (!validMax) {
    errors.push(
      `${path}: "hexagons.heroCursor.maxRadius" must be an integer in [0, 20], got ${JSON.stringify(heroCursor.maxRadius)}`
    )
  }

  if (validMin && validMax && heroCursor.maxRadius < heroCursor.minRadius) {
    errors.push(
      `${path}: "hexagons.heroCursor.maxRadius" (${heroCursor.maxRadius}) must be >= "minRadius" (${heroCursor.minRadius})`
    )
  }

  if (!isFiniteNumberInRange(heroCursor.animationDurationSeconds, 0, 30)) {
    errors.push(
      `${path}: "hexagons.heroCursor.animationDurationSeconds" must be a finite number in [0, 30], got ${JSON.stringify(heroCursor.animationDurationSeconds)}`
    )
  }

  const heroPhotoShowcase = hexagons.heroPhotoShowcase
  if (!isPlainObject(heroPhotoShowcase)) {
    errors.push(`${path}: "hexagons.heroPhotoShowcase" must be an object`)
    return
  }

  validateAllowedKeys(
    heroPhotoShowcase,
    ['initialDelaySeconds', 'visibleDurationSeconds', 'closedDurationSeconds', 'transitionDurationSeconds'],
    `${path}.hexagons.heroPhotoShowcase`,
    errors
  )

  const showcaseRules = [
    ['initialDelaySeconds', 0, 60],
    ['visibleDurationSeconds', 0, 120],
    ['closedDurationSeconds', 0, 120],
    ['transitionDurationSeconds', 0, 30]
  ]

  for (const [field, min, max] of showcaseRules) {
    if (!isFiniteNumberInRange(heroPhotoShowcase[field], min, max)) {
      errors.push(
        `${path}: "hexagons.heroPhotoShowcase.${field}" must be a finite number in [${min}, ${max}], got ${JSON.stringify(heroPhotoShowcase[field])}`
      )
    }
  }

  const organizersCarousel = data.organizersCarousel
  if (!isPlainObject(organizersCarousel)) {
    errors.push(`${path}: "organizersCarousel" must be an object`)
    return
  }

  validateAllowedKeys(organizersCarousel, ['scrollSpeedPxPerSecond'], `${path}.organizersCarousel`, errors)

  if (!isFiniteNumberInRange(organizersCarousel.scrollSpeedPxPerSecond, 0, 500)) {
    errors.push(
      `${path}: "organizersCarousel.scrollSpeedPxPerSecond" must be a finite number in [0, 500], got ${JSON.stringify(organizersCarousel.scrollSpeedPxPerSecond)}`
    )
  }
}

function validateNavigationPath(rawPath, context, errors) {
  if (typeof rawPath !== 'string') {
    errors.push(`${context}.path: must be a non-empty string, got ${JSON.stringify(rawPath)}`)
    return null
  }

  const trimmed = rawPath.trim()
  if (!trimmed || hasControlCharacter(trimmed) || trimmed.includes('\\')) {
    errors.push(`${context}.path: invalid path ${JSON.stringify(rawPath)}`)
    return null
  }

  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//')) {
      errors.push(`${context}.path: protocol-relative path "${trimmed}" is not allowed`)
      return null
    }

    const withoutQueryOrHash = (trimmed.split(/[?#]/)[0] || '').replace(/\/+$/, '') || '/'
    if (withoutQueryOrHash.split('/').some((seg) => seg === '..' || seg === '.')) {
      errors.push(`${context}.path: path traversal segment in "${trimmed}" is not allowed`)
      return null
    }

    if (CONTENT_ROUTE_RE.test(withoutQueryOrHash)) {
      const rel = withoutQueryOrHash.slice(1)
      const directFile = resolve(process.cwd(), 'content', `${rel}.md`)
      const indexFile = resolve(process.cwd(), 'content', rel, 'index.md')
      if (!existsSync(directFile) && !existsSync(indexFile)) {
        errors.push(`${context}.path: target Markdown file not found for "${trimmed}" (checked content/${rel}.md and content/${rel}/index.md)`)
      }
    }

    return trimmed
  }

  const lower = trimmed.toLowerCase()
  if (lower.startsWith('http://') || lower.startsWith('https://')) {
    try {
      const parsed = new URL(trimmed)
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return trimmed
      }
    } catch {
      // fall through to error
    }
  }

  errors.push(`${context}.path: must start with "/" or be a valid http(s) URL, got ${JSON.stringify(rawPath)}`)
  return null
}

function validateNavigationLabel(rawLabel, context, errors) {
  if (typeof rawLabel === 'string') {
    if (rawLabel.trim().length === 0) {
      errors.push(`${context}.label: string label must not be empty`)
    }
    return
  }

  if (!isPlainObject(rawLabel)) {
    errors.push(`${context}.label: must be a non-empty string or an object with "pl"/"en" keys`)
    return
  }

  validateAllowedKeys(rawLabel, ['pl', 'en'], `${context}.label`, errors)

  let hasLocaleValue = false
  for (const localeKey of ['pl', 'en']) {
    if (localeKey in rawLabel && rawLabel[localeKey] !== undefined) {
      if (typeof rawLabel[localeKey] !== 'string' || rawLabel[localeKey].trim().length === 0) {
        errors.push(`${context}.label.${localeKey}: must be a non-empty string`)
      } else {
        hasLocaleValue = true
      }
    }
  }

  if (!hasLocaleValue) {
    errors.push(`${context}.label: must specify at least one non-empty "pl" or "en" translation`)
  }
}

function validateNavigation(errors) {
  const path = 'preferences/navigation.json'
  const data = loadJsonFile(path, errors)
  if (data === null) {
    return
  }

  if (!isPlainObject(data)) {
    errors.push(`${path}: root value must be a JSON object`)
    return
  }

  validateAllowedKeys(data, ['header', 'footer'], path, errors)

  for (const sectionName of ['header', 'footer']) {
    if (!(sectionName in data)) {
      errors.push(`${path}: missing required section "${sectionName}"`)
      continue
    }

    const section = data[sectionName]
    if (!Array.isArray(section)) {
      errors.push(`${path}.${sectionName}: must be an array`)
      continue
    }

    const seenPaths = new Set()
    section.forEach((item, index) => {
      const context = `${path}.${sectionName}[${index}]`
      if (!isPlainObject(item)) {
        errors.push(`${context}: must be an object`)
        return
      }

      validateAllowedKeys(item, ['path', 'label', 'external'], context, errors)

      const validPath = validateNavigationPath(item.path, context, errors)
      if (validPath !== null) {
        if (seenPaths.has(validPath)) {
          errors.push(`${context}.path: duplicate path "${validPath}" in ${sectionName}`)
        } else {
          seenPaths.add(validPath)
        }
      }

      if ('external' in item && item.external !== undefined && typeof item.external !== 'boolean') {
        errors.push(`${context}.external: must be a boolean if provided`)
      }

      if (!('label' in item)) {
        errors.push(`${context}: missing required key "label"`)
      } else {
        validateNavigationLabel(item.label, context, errors)
      }
    })
  }
}

function validateMailEmail(value, context, errors) {
  if (typeof value !== 'string') {
    errors.push(`${context}: must be a valid email string, got ${JSON.stringify(value)}`)
    return
  }

  const trimmed = value.trim()
  if (!trimmed || trimmed.length > 254 || hasControlCharacter(trimmed) || !EMAIL_RE.test(trimmed)) {
    errors.push(`${context}: must be a valid email address (<= 254 chars), got ${JSON.stringify(value)}`)
  }
}

function validateMailText(value, context, errors, options = {}) {
  const { allowNewlines = false, maxLength = 500 } = options
  if (typeof value !== 'string') {
    errors.push(`${context}: must be a non-empty string`)
    return
  }

  const trimmed = value.trim()
  const invalidControl = allowNewlines ? hasForbiddenBodyControlChar(trimmed) : hasControlCharacter(trimmed)
  if (!trimmed || trimmed.length > maxLength || invalidControl) {
    errors.push(`${context}: must be a non-empty valid string (<= ${maxLength} chars)`)
  }
}

function validateLocalizedMailText(rawValue, context, errors, options = {}) {
  if (typeof rawValue === 'string') {
    validateMailText(rawValue, context, errors, options)
    return
  }

  if (!isPlainObject(rawValue)) {
    errors.push(`${context}: must be a non-empty string or an object with "pl"/"en" keys`)
    return
  }

  validateAllowedKeys(rawValue, ['pl', 'en'], context, errors)

  let hasLocaleValue = false
  for (const localeKey of ['pl', 'en']) {
    if (localeKey in rawValue && rawValue[localeKey] !== undefined) {
      const beforeCount = errors.length
      validateMailText(rawValue[localeKey], `${context}.${localeKey}`, errors, options)
      if (errors.length === beforeCount) {
        hasLocaleValue = true
      }
    }
  }

  if (!hasLocaleValue) {
    errors.push(`${context}: must specify at least one non-empty "pl" or "en" translation`)
  }
}

function validateMail(errors) {
  const path = 'preferences/mail.json'
  const data = loadJsonFile(path, errors)
  if (data === null) {
    return
  }

  if (!isPlainObject(data)) {
    errors.push(`${path}: root value must be a JSON object`)
    return
  }

  validateAllowedKeys(data, ['from', 'fromName', 'contactForm'], path, errors)

  validateMailEmail(data.from, `${path}.from`, errors)
  validateMailText(data.fromName, `${path}.fromName`, errors, { maxLength: 120 })

  const contactForm = data.contactForm
  if (!isPlainObject(contactForm)) {
    errors.push(`${path}.contactForm: must be an object`)
    return
  }

  validateAllowedKeys(contactForm, ['to', 'organizer', 'confirmation'], `${path}.contactForm`, errors)
  validateMailEmail(contactForm.to, `${path}.contactForm.to`, errors)

  const organizer = contactForm.organizer
  if (!isPlainObject(organizer)) {
    errors.push(`${path}.contactForm.organizer: must be an object`)
  } else {
    validateAllowedKeys(
      organizer,
      ['subjectPrefix', 'heading', 'intro', 'footer'],
      `${path}.contactForm.organizer`,
      errors
    )
    validateMailText(organizer.subjectPrefix, `${path}.contactForm.organizer.subjectPrefix`, errors, { maxLength: 120 })
    validateMailText(organizer.heading, `${path}.contactForm.organizer.heading`, errors, { maxLength: 200 })
    validateMailText(organizer.intro, `${path}.contactForm.organizer.intro`, errors, {
      allowNewlines: true,
      maxLength: 1000
    })
    validateMailText(organizer.footer, `${path}.contactForm.organizer.footer`, errors, {
      allowNewlines: true,
      maxLength: 1000
    })
  }

  const confirmation = contactForm.confirmation
  if (!isPlainObject(confirmation)) {
    errors.push(`${path}.contactForm.confirmation: must be an object`)
  } else {
    validateAllowedKeys(
      confirmation,
      ['replyTo', 'subjectPrefix', 'heading', 'intro', 'summaryHeading', 'footer'],
      `${path}.contactForm.confirmation`,
      errors
    )
    if ('replyTo' in confirmation && confirmation.replyTo !== undefined) {
      validateMailEmail(confirmation.replyTo, `${path}.contactForm.confirmation.replyTo`, errors)
    }
    validateLocalizedMailText(confirmation.subjectPrefix, `${path}.contactForm.confirmation.subjectPrefix`, errors, {
      maxLength: 120
    })
    validateLocalizedMailText(confirmation.heading, `${path}.contactForm.confirmation.heading`, errors, {
      maxLength: 200
    })
    validateLocalizedMailText(confirmation.intro, `${path}.contactForm.confirmation.intro`, errors, {
      allowNewlines: true,
      maxLength: 1000
    })
    validateLocalizedMailText(
      confirmation.summaryHeading,
      `${path}.contactForm.confirmation.summaryHeading`,
      errors,
      { maxLength: 200 }
    )
    validateLocalizedMailText(confirmation.footer, `${path}.contactForm.confirmation.footer`, errors, {
      allowNewlines: true,
      maxLength: 1000
    })
  }
}

const errors = []
validatePalette(errors)
validateDisplay(errors)
validateNavigation(errors)
validateMail(errors)

if (errors.length > 0) {
  for (const err of errors) {
    console.error(`ERROR: ${err}`)
  }
  process.exit(1)
}

console.log(
  'Preferences validation passed: preferences/palette.json, preferences/display.json, preferences/navigation.json, and preferences/mail.json are valid.'
)
