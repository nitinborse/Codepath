export interface SourceValidationResult {
  valid: boolean
  message?: string
}

const voidElements = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
])

const rawTextElements = new Set(['script', 'style', 'textarea', 'title'])

function findTagEnd(source: string, start: number): number {
  let quote = ''
  for (let index = start; index < source.length; index += 1) {
    const character = source[index]
    if (quote) {
      if (character === quote) quote = ''
    } else if (character === '"' || character === "'") {
      quote = character
    } else if (character === '>') {
      return index
    }
  }
  return -1
}

export function validateHtmlMarkup(source: string): SourceValidationResult {
  const stack: string[] = []
  let cursor = 0

  while (cursor < source.length) {
    const open = source.indexOf('<', cursor)
    if (open === -1) break

    if (source.startsWith('<!--', open)) {
      const commentEnd = source.indexOf('-->', open + 4)
      if (commentEnd === -1) return { valid: false, message: 'Close the HTML comment with -->.' }
      cursor = commentEnd + 3
      continue
    }

    if (source.startsWith('<!', open) || source.startsWith('<?', open)) {
      const declarationEnd = findTagEnd(source, open + 2)
      if (declarationEnd === -1) return { valid: false, message: 'Finish the HTML declaration with >.' }
      cursor = declarationEnd + 1
      continue
    }

    const next = source[open + 1]
    if (next !== '/' && !/[A-Za-z]/.test(next ?? '')) {
      cursor = open + 1
      continue
    }

    const tagEnd = findTagEnd(source, open + 1)
    if (tagEnd === -1) return { valid: false, message: 'Finish the HTML tag with >.' }
    const tagText = source.slice(open, tagEnd + 1)
    const closingMatch = /^<\/\s*([a-z][a-z0-9:-]*)\s*>$/i.exec(tagText)

    if (closingMatch) {
      const tagName = closingMatch[1].toLowerCase()
      const expected = stack.pop()
      if (expected !== tagName) {
        return {
          valid: false,
          message: expected
            ? `Close <${expected}> before </${tagName}>.`
            : `There is a closing </${tagName}> without a matching opening tag.`,
        }
      }
      cursor = tagEnd + 1
      continue
    }

    const openingMatch = /^<([a-z][a-z0-9:-]*)(?:\s+[^<>]*?)?\s*\/?>$/i.exec(tagText)
    if (!openingMatch) return { valid: false, message: `Check the HTML syntax near ${tagText.slice(0, 40)}.` }

    const tagName = openingMatch[1].toLowerCase()
    if (voidElements.has(tagName)) {
      cursor = tagEnd + 1
      continue
    }

    stack.push(tagName)
    cursor = tagEnd + 1

    if (rawTextElements.has(tagName)) {
      const closingTag = new RegExp(`<\\/\\s*${tagName}\\s*>`, 'ig')
      closingTag.lastIndex = cursor
      const match = closingTag.exec(source)
      if (!match) return { valid: false, message: `Add the closing </${tagName}> tag.` }
      cursor = match.index
    }
  }

  if (stack.length) {
    return { valid: false, message: `Add the closing </${stack[stack.length - 1]}> tag.` }
  }

  return { valid: true }
}

export function validateCssSyntax(source: string): SourceValidationResult {
  const openBlocks: number[] = []
  let quote = ''
  let commentOpen = false
  let escaped = false

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index]
    const next = source[index + 1]

    if (commentOpen) {
      if (character === '*' && next === '/') {
        commentOpen = false
        index += 1
      }
      continue
    }

    if (quote) {
      if (escaped) escaped = false
      else if (character === '\\') escaped = true
      else if (character === quote) quote = ''
      continue
    }

    if (character === '/' && next === '*') {
      commentOpen = true
      index += 1
    } else if (character === '"' || character === "'") {
      quote = character
    } else if (character === '{') {
      openBlocks.push(index)
    } else if (character === '}') {
      if (!openBlocks.length) return { valid: false, message: 'There is a } without a matching {.' }
      openBlocks.pop()
    }
  }

  if (commentOpen) return { valid: false, message: 'Close the CSS comment with */.' }
  if (quote) return { valid: false, message: 'Close the CSS string with a matching quote.' }
  if (openBlocks.length) return { valid: false, message: 'Close every CSS rule with }.' }
  return { valid: true }
}
