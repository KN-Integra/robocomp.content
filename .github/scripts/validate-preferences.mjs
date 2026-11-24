import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const PALETTE_KEYS = ['blue', 'red', 'black', 'dark-1', 'dark-2', 'dark-3', 'white', 'light-1', 'light-2']
const HEX_COLOR_RE = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/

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

  validateAllowedKeys(data, ['hexagons'], path, errors)

  const hexagons = data.hexagons
  if (!isPlainObject(hexagons)) {
    errors.push(`${path}: "hexagons" must be an object`)
    return
  }

  validateAllowedKeys(hexagons, ['animationDurationSeconds', 'togglesPerSecond', 'heroCursor'], `${path}.hexagons`, errors)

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
}

const errors = []
validatePalette(errors)
validateDisplay(errors)

if (errors.length > 0) {
  for (const err of errors) {
    console.error(`ERROR: ${err}`)
  }
  process.exit(1)
}

console.log('Preferences validation passed: preferences/palette.json and preferences/display.json are valid.')
