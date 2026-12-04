export type WebCourseSlug = 'html' | 'css'
export type RubricCheck =
  | { kind: 'all'; checks: RubricCheck[] }
  | { kind: 'element'; selector: string }
  | { kind: 'text'; selector: string; expected: string }
  | { kind: 'attribute'; selector: string; name: string; expected: string }
  | { kind: 'style'; selector: string; property: string; expected: string }
  | { kind: 'rule-exists'; selector: string; media?: string }
  | { kind: 'rule'; selector: string; property: string; expected: string }
  | { kind: 'media-rule'; media: string; selector: string; property: string; expected: string }

export interface RubricCriterion {
  id: string
  label: string
  points: number
  check: RubricCheck
}

export interface WebCourseExercise {
  id: string
  questionNumber: number
  topic: string
  title: string
  prompt: string
  starterCode: string
  rubric: RubricCriterion[]
}

export interface WebCourseTopic {
  title: string
  firstQuestion: number
  lastQuestion: number
  definition: string
  example: string
}

interface HtmlPattern {
  topic: string
  slug: string
  title: string
  prompt: (sample: string) => string
  rubric: (sample: string) => Array<Omit<RubricCriterion, 'id'>>
}

interface CssPattern {
  topic: string
  slug: string
  title: string
  targetSelector: string
  checkSelector: string
  property: string
  values: string[]
  instruction: (value: string) => string
  checkKind?: 'rule' | 'media-rule'
  media?: string
  support?: { property: string; expected: string; label: string }
}

const textSamples = [
  'Welcome to CodePath',
  'My Learning Notes',
  'Practice makes progress',
  'Build one step at a time',
  'Today I learned HTML',
  'Create something useful',
  'Keep trying new ideas',
  'Learning through practice',
  'Small steps add up',
  'Make the web welcoming',
]

const textElement = (
  topic: string,
  slug: string,
  title: string,
  tag: string,
  selector: string,
  instruction: (sample: string) => string
): HtmlPattern => ({
  topic,
  slug,
  title,
  prompt: instruction,
  rubric: (sample) => [
    { label: `Add the required <${tag}> element`, points: 4, check: { kind: 'element', selector } },
    { label: `Include the requested text`, points: 6, check: { kind: 'text', selector, expected: sample } },
  ],
})

const attributedElement = (
  topic: string,
  slug: string,
  title: string,
  tag: string,
  selector: string,
  instruction: (sample: string) => string,
  attributes: (sample: string) => Array<{ name: string; expected: string; label: string }>,
  textSelector?: string
): HtmlPattern => ({
  topic,
  slug,
  title,
  prompt: instruction,
  rubric: (sample) => {
    const requiredAttributes = attributes(sample)
    const hasText = Boolean(textSelector)
    const attributePoints = hasText ? 3 : 6 / requiredAttributes.length
    return [
      { label: `Add the required <${tag}> element`, points: 4, check: { kind: 'element', selector } },
      ...(textSelector
        ? [{ label: 'Include the requested text', points: 3, check: { kind: 'text' as const, selector: textSelector, expected: sample } }]
        : []),
      ...requiredAttributes.map((attribute) => ({
        label: attribute.label,
        points: attributePoints,
        check: { kind: 'attribute' as const, selector, name: attribute.name, expected: attribute.expected },
      })),
    ]
  },
})

const htmlPatterns: HtmlPattern[] = [
  textElement('Main headings', 'main-heading', 'Add a main heading', 'h1', 'h1', (sample) =>
    `Add one <h1> heading with this exact text: "${sample}".`),
  textElement('Section headings', 'section-heading', 'Add a section heading', 'h2', 'h2', (sample) =>
    `Add an <h2> heading with this exact text: "${sample}".`),
  textElement('Paragraphs', 'paragraph', 'Write a paragraph', 'p', 'p', (sample) =>
    `Add a paragraph <p> with this exact text: "${sample}".`),
  textElement('Strong emphasis', 'strong-text', 'Emphasize important text', 'strong', 'strong', (sample) =>
    `Use <strong> for this important text: "${sample}".`),
  textElement('Italic emphasis', 'emphasis', 'Emphasize a phrase', 'em', 'em', (sample) =>
    `Use <em> to emphasize this phrase: "${sample}".`),
  textElement('Highlighting text', 'highlight', 'Highlight a phrase', 'mark', 'mark', (sample) =>
    `Use <mark> to highlight this phrase: "${sample}".`),
  textElement('Unordered lists', 'unordered-list', 'Create an unordered list', 'li', 'ul > li', (sample) =>
    `Create a <ul> list with one <li> whose text is "${sample}".`),
  textElement('Ordered lists', 'ordered-list', 'Create an ordered list', 'li', 'ol > li', (sample) =>
    `Create an <ol> list with one <li> whose text is "${sample}".`),
  attributedElement('Internal links', 'internal-link', 'Add an internal link', 'a', 'a', (sample) =>
    `Add a link with the text "${sample}" that points to #lesson.`,
  () => [{ name: 'href', expected: '#lesson', label: 'Set href to #lesson' }], 'a'),
  attributedElement('Image alternatives', 'image-alt-text', 'Describe an image', 'img', 'img', (sample) =>
    `Add an image with alt text "${sample}" and a data-image source.`,
  (sample) => [
    { name: 'alt', expected: sample, label: 'Provide the requested alternative text' },
    { name: 'src', expected: 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=', label: 'Use the supplied data image' },
  ]),
  textElement('Page headers', 'page-header', 'Add a page header', 'header', 'header', (sample) =>
    `Add a semantic <header> containing the text "${sample}".`),
  textElement('Main content', 'main-content', 'Mark the main content', 'main', 'main', (sample) =>
    `Add a semantic <main> element containing the text "${sample}".`),
  textElement('Content sections', 'content-section', 'Add a content section', 'section', 'section', (sample) =>
    `Add a <section> containing the text "${sample}".`),
  textElement('Articles', 'article', 'Add an article', 'article', 'article', (sample) =>
    `Add an <article> containing the text "${sample}".`),
  textElement('Table captions', 'table-caption', 'Caption a table', 'caption', 'table caption', (sample) =>
    `Add a <table> with a <caption> that says "${sample}".`),
  attributedElement('Form labels', 'name-label', 'Label a name field', 'label', 'label[for="student-name"]', (sample) =>
    `Add a <label> that says "${sample}" and is connected to the student-name input.`,
  () => [{ name: 'for', expected: 'student-name', label: 'Connect the label to student-name' }], 'label'),
  attributedElement('Email fields', 'email-input', 'Add an email input', 'input', 'input', () =>
    'Add an email input with id student-email and the required attribute.',
  () => [
    { name: 'type', expected: 'email', label: 'Set the input type to email' },
    { name: 'id', expected: 'student-email', label: 'Set the input id to student-email' },
    { name: 'required', expected: '', label: 'Make the email field required' },
  ]),
  attributedElement('Action buttons', 'action-button', 'Add a button', 'button', 'button', (sample) =>
    `Add a button with the text "${sample}" and type="button".`,
  () => [{ name: 'type', expected: 'button', label: 'Set the button type to button' }], 'button'),
  textElement('Expandable content', 'details-summary', 'Add expandable details', 'summary', 'details > summary', (sample) =>
    `Add <details> with a <summary> that says "${sample}".`),
  attributedElement('Dates and time', 'time-element', 'Mark a date or time', 'time', 'time', (sample) =>
    `Add a <time> element containing "${sample}" with datetime="2026-01-15".`,
  () => [{ name: 'datetime', expected: '2026-01-15', label: 'Provide a machine-readable datetime' }], 'time'),
]

const cssColors = ['#e0f2fe', '#dcfce7', '#fef3c7', '#fae8ff', '#fee2e2', '#cffafe', '#fce7f3', '#ede9fe', '#d1fae5', '#ffedd5']
const cssTextColors = ['#1d4ed8', '#047857', '#b45309', '#7e22ce', '#be123c', '#0e7490', '#9d174d', '#4338ca', '#166534', '#c2410c']

const cssPatterns: CssPattern[] = [
  { topic: 'Card backgrounds', slug: 'card-background', title: 'Color a card background', targetSelector: '.card', checkSelector: '.card', property: 'background-color', values: cssColors, instruction: (value) => `Set the .card background-color to ${value}.` },
  { topic: 'Text colors', slug: 'heading-color', title: 'Set a heading color', targetSelector: '.title', checkSelector: '.title', property: 'color', values: cssTextColors, instruction: (value) => `Set the .title text color to ${value}.` },
  { topic: 'Text size', slug: 'heading-size', title: 'Choose a heading size', targetSelector: '.title', checkSelector: '.title', property: 'font-size', values: ['20px', '22px', '26px', '28px', '30px', '32px', '34px', '36px', '38px', '40px'], instruction: (value) => `Set the .title font-size to ${value}.` },
  { topic: 'Text alignment', slug: 'heading-alignment', title: 'Align a heading', targetSelector: '.title', checkSelector: '.title', property: 'text-align', values: ['center', 'right', 'justify', 'end', 'center', 'right', 'justify', 'end', 'center', 'right'], instruction: (value) => `Set the .title text-align to ${value}.` },
  { topic: 'Font weight', slug: 'heading-weight', title: 'Change font weight', targetSelector: '.title', checkSelector: '.title', property: 'font-weight', values: ['500', '700', '800', '900', '600', '500', '700', '800', '900', '600'], instruction: (value) => `Set the .title font-weight to ${value}.` },
  { topic: 'Margins', slug: 'card-margin', title: 'Add outside spacing', targetSelector: '.card', checkSelector: '.card', property: 'margin', values: ['8px', '12px', '16px', '20px', '24px', '10px', '14px', '18px', '22px', '28px'], instruction: (value) => `Set the .card margin to ${value}.` },
  { topic: 'Padding', slug: 'card-padding', title: 'Add inside spacing', targetSelector: '.card', checkSelector: '.card', property: 'padding', values: ['16px', '20px', '24px', '28px', '32px', '12px', '18px', '22px', '26px', '30px'], instruction: (value) => `Set the .card padding to ${value}.` },
  { topic: 'Borders', slug: 'card-border-width', title: 'Set a border width', targetSelector: '.card', checkSelector: '.card', property: 'border-width', values: ['1px', '2px', '3px', '4px', '5px', '2px', '3px', '1px', '4px', '5px'], instruction: (value) => `Set the .card border-style to solid and border-width to ${value}.`, support: { property: 'border-style', expected: 'solid', label: 'Set a visible solid border' } },
  { topic: 'Rounded corners', slug: 'card-radius', title: 'Round card corners', targetSelector: '.card', checkSelector: '.card', property: 'border-radius', values: ['4px', '8px', '12px', '16px', '20px', '6px', '10px', '14px', '18px', '24px'], instruction: (value) => `Set the .card border-radius to ${value}.` },
  { topic: 'Shadows', slug: 'card-shadow', title: 'Add a soft shadow', targetSelector: '.card', checkSelector: '.card', property: 'box-shadow', values: ['0 2px 4px #94a3b8', '0 4px 8px #94a3b8', '0 6px 12px #94a3b8', '0 3px 9px #64748b', '0 5px 15px #64748b', '0 2px 8px #64748b', '0 8px 16px #94a3b8', '0 4px 12px #64748b', '0 10px 20px #94a3b8', '0 6px 18px #64748b'], instruction: (value) => `Set the .card box-shadow to ${value}.` },
  { topic: 'Button colors', slug: 'button-background', title: 'Style a button background', targetSelector: '.button', checkSelector: '.button', property: 'background-color', values: cssTextColors, instruction: (value) => `Set the .button background-color to ${value}.` },
  { topic: 'Button shape', slug: 'button-radius', title: 'Round a button', targetSelector: '.button', checkSelector: '.button', property: 'border-radius', values: ['4px', '8px', '12px', '16px', '20px', '6px', '10px', '14px', '18px', '24px'], instruction: (value) => `Set the .button border-radius to ${value}.` },
  { topic: 'Hover styles', slug: 'button-hover', title: 'Add a hover style', targetSelector: '.button', checkSelector: '.button:hover', property: 'background-color', values: cssColors, checkKind: 'rule', instruction: (value) => `Add a .button:hover rule that changes background-color to ${value}.` },
  { topic: 'Flexbox', slug: 'row-flex', title: 'Turn a row into flexbox', targetSelector: '.row', checkSelector: '.row', property: 'display', values: ['flex', 'flex', 'flex', 'flex', 'flex', 'flex', 'flex', 'flex', 'flex', 'flex'], instruction: () => 'Set display: flex on .row so its children can line up.' },
  { topic: 'Flex alignment', slug: 'row-justify', title: 'Align flex items', targetSelector: '.row', checkSelector: '.row', property: 'justify-content', values: ['center', 'space-between', 'space-around', 'flex-end', 'space-evenly', 'center', 'space-between', 'space-around', 'flex-end', 'space-evenly'], instruction: (value) => `Set .row to display: flex and set justify-content to ${value}.`, support: { property: 'display', expected: 'flex', label: 'Turn .row into a flex container' } },
  { topic: 'Flex spacing', slug: 'row-gap', title: 'Space out flex items', targetSelector: '.row', checkSelector: '.row', property: 'gap', values: ['4px', '8px', '12px', '16px', '20px', '6px', '10px', '14px', '18px', '24px'], instruction: (value) => `Set .row to display: flex and set gap to ${value}.`, support: { property: 'display', expected: 'flex', label: 'Turn .row into a flex container' } },
  { topic: 'Grid layouts', slug: 'grid-display', title: 'Turn a container into a grid', targetSelector: '.grid', checkSelector: '.grid', property: 'display', values: ['grid', 'grid', 'grid', 'grid', 'grid', 'grid', 'grid', 'grid', 'grid', 'grid'], instruction: () => 'Set display: grid on .grid.' },
  { topic: 'Grid columns', slug: 'grid-columns', title: 'Create two grid columns', targetSelector: '.grid', checkSelector: '.grid', property: 'grid-template-columns', values: ['repeat(2, 1fr)', 'repeat(2, 1fr)', 'repeat(2, 1fr)', 'repeat(2, 1fr)', 'repeat(2, 1fr)', 'repeat(2, 1fr)', 'repeat(2, 1fr)', 'repeat(2, 1fr)', 'repeat(2, 1fr)', 'repeat(2, 1fr)'], checkKind: 'rule', instruction: () => 'Set .grid to display: grid with grid-template-columns: repeat(2, 1fr).', support: { property: 'display', expected: 'grid', label: 'Turn .grid into a grid container' } },
  { topic: 'Responsive design', slug: 'responsive-card', title: 'Add a small-screen rule', targetSelector: '.card', checkSelector: '.card', property: 'padding', values: ['12px', '14px', '16px', '18px', '20px', '10px', '13px', '15px', '17px', '19px'], checkKind: 'media-rule', media: '(max-width: 600px)', instruction: (value) => `Inside @media (max-width: 600px), set .card padding to ${value}.` },
  { topic: 'CSS variables', slug: 'accent-variable', title: 'Create an accent variable', targetSelector: ':root', checkSelector: ':root', property: '--accent', values: cssTextColors, checkKind: 'rule', instruction: (value) => `Create the CSS custom property --accent with the value ${value} on :root.` },
]

const htmlTopicDetails: Record<string, { definition: string; example: string }> = {
  'Main headings': { definition: 'A main heading introduces the page. Use an h1 for the most important heading.', example: '<h1>My page</h1>' },
  'Section headings': { definition: 'An h2 introduces a section below the page’s main heading.', example: '<h2>First section</h2>' },
  Paragraphs: { definition: 'Paragraphs group sentences into readable blocks of text.', example: '<p>Small steps make learning easier.</p>' },
  'Strong emphasis': { definition: 'The strong element marks text with strong importance.', example: '<strong>Important</strong>' },
  'Italic emphasis': { definition: 'The em element marks stress emphasis in a phrase.', example: '<em>Try this next</em>' },
  'Highlighting text': { definition: 'The mark element highlights text relevant to the current context.', example: '<mark>Key idea</mark>' },
  'Unordered lists': { definition: 'Use ul for a list where the order does not matter, with each item inside li.', example: '<ul>\n  <li>Read</li>\n  <li>Practice</li>\n</ul>' },
  'Ordered lists': { definition: 'Use ol when the order of the list items matters.', example: '<ol>\n  <li>Plan</li>\n  <li>Build</li>\n</ol>' },
  'Internal links': { definition: 'An anchor links to another page or to a matching section on the current page.', example: '<a href="#lesson">Open the lesson</a>' },
  'Image alternatives': { definition: 'The alt attribute describes an image for people who cannot see it or when it fails to load.', example: '<img src="photo.png" alt="A sunny garden">' },
  'Page headers': { definition: 'A header contains introductory content for a page or section.', example: '<header><h1>Site title</h1></header>' },
  'Main content': { definition: 'The main element contains the central content unique to the page.', example: '<main>Page content</main>' },
  'Content sections': { definition: 'A section groups related content, usually with a heading.', example: '<section><h2>Lessons</h2></section>' },
  Articles: { definition: 'An article is a self-contained piece of content that can stand on its own.', example: '<article><h2>Story</h2><p>Details...</p></article>' },
  'Table captions': { definition: 'A table caption gives a short explanation of the data in a table.', example: '<table><caption>Scores</caption></table>' },
  'Form labels': { definition: 'A label identifies a form control. Match its for value to the control’s id.', example: '<label for="name">Name</label>\n<input id="name">' },
  'Email fields': { definition: 'An email input provides a suitable keyboard and browser validation for email addresses.', example: '<input id="email" type="email" required>' },
  'Action buttons': { definition: 'Buttons trigger actions. Set type explicitly so a button inside a form does not submit by accident.', example: '<button type="button">Show answer</button>' },
  'Expandable content': { definition: 'Details and summary create a native disclosure that can open and close.', example: '<details><summary>Hint</summary>Try a variable.</details>' },
  'Dates and time': { definition: 'The time element can show readable text and a machine-readable datetime value.', example: '<time datetime="2026-01-15">January 15</time>' },
}

const cssTopicDetails: Record<string, { definition: string; example: string }> = {
  'Card backgrounds': { definition: 'background-color changes the fill behind an element.', example: '.card { background-color: #e0f2fe; }' },
  'Text colors': { definition: 'The color property changes the foreground color of text.', example: '.title { color: #1d4ed8; }' },
  'Text size': { definition: 'font-size controls how large text appears.', example: '.title { font-size: 28px; }' },
  'Text alignment': { definition: 'text-align controls how inline text is aligned inside its block.', example: '.title { text-align: center; }' },
  'Font weight': { definition: 'font-weight controls how bold or light text appears.', example: '.title { font-weight: 700; }' },
  Margins: { definition: 'Margins add space outside an element.', example: '.card { margin: 16px; }' },
  Padding: { definition: 'Padding adds space between an element’s content and its border.', example: '.card { padding: 20px; }' },
  Borders: { definition: 'Borders draw an edge around an element.', example: '.card { border: 2px solid #cbd5e1; }' },
  'Rounded corners': { definition: 'border-radius rounds an element’s corners.', example: '.card { border-radius: 12px; }' },
  Shadows: { definition: 'box-shadow adds depth around an element.', example: '.card { box-shadow: 0 4px 8px #94a3b8; }' },
  'Button colors': { definition: 'Buttons can use background and text colors to make actions visible.', example: '.button { background-color: #047857; }' },
  'Button shape': { definition: 'Shape and spacing help buttons look clear and easy to click.', example: '.button { border-radius: 8px; }' },
  'Hover styles': { definition: 'The :hover pseudo-class styles an element while a pointer is over it.', example: '.button:hover { background-color: #e0f2fe; }' },
  Flexbox: { definition: 'Flexbox lays items out along a row or column.', example: '.row { display: flex; }' },
  'Flex alignment': { definition: 'justify-content distributes items along the main flex axis.', example: '.row { display: flex; justify-content: space-between; }' },
  'Flex spacing': { definition: 'gap adds consistent space between flex items.', example: '.row { display: flex; gap: 12px; }' },
  'Grid layouts': { definition: 'CSS Grid arranges content in rows and columns.', example: '.grid { display: grid; }' },
  'Grid columns': { definition: 'grid-template-columns defines the columns in a grid.', example: '.grid { grid-template-columns: repeat(2, 1fr); }' },
  'Responsive design': { definition: 'Media queries apply styles when the screen matches a condition.', example: '@media (max-width: 600px) { .card { padding: 12px; } }' },
  'CSS variables': { definition: 'Custom properties store reusable values beginning with two dashes.', example: ':root { --accent: #1d4ed8; }' },
}

function slugify(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function createHtmlExercises(): { topics: WebCourseTopic[]; exercises: WebCourseExercise[] } {
  const topics = htmlPatterns.map((pattern, index) => {
    const details = htmlTopicDetails[pattern.topic] ?? {
      definition: 'Use the correct semantic HTML element and attributes to describe this content.',
      example: `<${pattern.slug}>Content</${pattern.slug}>`,
    }
    return {
      title: pattern.topic,
      firstQuestion: index * 10 + 1,
      lastQuestion: index * 10 + 10,
      ...details,
    }
  })

  const exercises = htmlPatterns.flatMap((pattern, patternIndex) =>
    textSamples.map((sample, sampleIndex) => {
      const questionNumber = patternIndex * 10 + sampleIndex + 1
      const revision = questionNumber > 3 ? '-v2' : ''
      const id = `html-${String(questionNumber).padStart(3, '0')}-${pattern.slug}-${slugify(sample)}${revision}`
      const focusPatternIndex = Math.max(2, patternIndex)
      const requiredPatterns = questionNumber <= 3
        ? [htmlPatterns[0]]
        : questionNumber <= 6
          ? htmlPatterns.slice(0, 2)
          : [htmlPatterns[0], htmlPatterns[1], htmlPatterns[focusPatternIndex]]
      const requirements = requiredPatterns.map((requiredPattern, index) => {
        const requirementSample = textSamples[(sampleIndex + index) % textSamples.length]
        return {
          sample: requirementSample,
          pattern: requiredPattern,
          checks: requiredPattern.rubric(requirementSample),
        }
      })
      const pointsPerPattern = Math.floor(10 / requirements.length)
      const pointsRemainder = 10 % requirements.length
      const rubric = requirements.map(({ checks }, index) => ({
        id: `${id}-rubric-${index + 1}`,
        label: checks.map(({ label }) => label).join(' · '),
        points: pointsPerPattern + (index < pointsRemainder ? 1 : 0),
        check: { kind: 'all' as const, checks: checks.map(({ check }) => check) },
      }))
      if (rubric.reduce((sum, criterion) => sum + criterion.points, 0) !== 10) {
        throw new Error(`The HTML rubric for question ${questionNumber} must total 10 points.`)
      }

      const prompt = requirements.length === 1
        ? requirements[0].pattern.prompt(requirements[0].sample)
        : `Build a small page using each requirement below:\n${requirements
            .map(({ pattern: requiredPattern, sample: requirementSample }) => `- ${requiredPattern.prompt(requirementSample)}`)
            .join('\n')}`
      const title = questionNumber <= 3
        ? `${htmlPatterns[0].title}: ${sample}`
        : questionNumber <= 20
          ? `Build a page with headings: ${sample}`
          : `Build a page: ${pattern.title} · ${sample}`

      return {
        id,
        questionNumber,
        topic: pattern.topic,
        title,
        prompt,
        starterCode: '<div class="page">\n  <!-- Add the requested HTML here -->\n</div>',
        rubric,
      }
    })
  )

  return { topics, exercises }
}

function createCssExercises(): { topics: WebCourseTopic[]; exercises: WebCourseExercise[] } {
  const topics = cssPatterns.map((pattern, index) => {
    const details = cssTopicDetails[pattern.topic] ?? {
      definition: 'Use a CSS rule to change the appearance of the matching page element.',
      example: `${pattern.targetSelector} { ${pattern.property}: ${pattern.values[0]}; }`,
    }
    return {
      title: pattern.topic,
      firstQuestion: index * 10 + 1,
      lastQuestion: index * 10 + 10,
      ...details,
    }
  })

  const exercises = cssPatterns.flatMap((pattern, patternIndex) =>
    pattern.values.map((value, sampleIndex) => {
      const questionNumber = patternIndex * 10 + sampleIndex + 1
      const id = `css-${String(questionNumber).padStart(3, '0')}-${pattern.slug}-${slugify(value)}`
      const check: RubricCheck = pattern.checkKind === 'media-rule'
        ? { kind: 'media-rule', media: pattern.media ?? '', selector: pattern.checkSelector, property: pattern.property, expected: value }
        : pattern.checkKind === 'rule'
          ? { kind: 'rule', selector: pattern.checkSelector, property: pattern.property, expected: value }
          : { kind: 'style', selector: pattern.checkSelector, property: pattern.property, expected: value }
      const rubric: RubricCriterion[] = [
        {
          id: `${id}-rubric-1`,
          label: `Write a CSS rule for ${pattern.checkSelector}`,
          points: pattern.support ? 2 : 3,
          check: {
            kind: 'rule-exists',
            selector: pattern.checkSelector,
            ...(pattern.checkKind === 'media-rule' ? { media: pattern.media } : {}),
          },
        },
        ...(pattern.support
          ? [{
              id: `${id}-rubric-support`,
              label: pattern.support.label,
              points: 3,
              check: {
                kind: 'style' as const,
                selector: pattern.targetSelector,
                property: pattern.support.property,
                expected: pattern.support.expected,
              },
            }]
          : []),
        {
          id: `${id}-rubric-${pattern.support ? '3' : '2'}`,
          label: pattern.instruction(value),
          points: pattern.support ? 5 : 7,
          check,
        },
      ]
      return {
        id,
        questionNumber,
        topic: pattern.topic,
        title: `${pattern.title}: ${value}`,
        prompt: pattern.instruction(value),
        starterCode: `/* Add your CSS for ${pattern.targetSelector} */`,
        rubric,
      }
    })
  )

  return { topics, exercises }
}

const htmlCourse = createHtmlExercises()
const cssCourse = createCssExercises()

if (htmlCourse.exercises.length !== 200 || cssCourse.exercises.length !== 200) {
  throw new Error('The HTML and CSS courses must each contain 200 exercises.')
}

if (
  new Set(htmlCourse.exercises.map(({ id }) => id)).size !== 200 ||
  new Set(cssCourse.exercises.map(({ id }) => id)).size !== 200
) {
  throw new Error('HTML and CSS exercise IDs must be unique within each course.')
}

export const webCourses: Record<WebCourseSlug, { title: string; topics: WebCourseTopic[]; exercises: WebCourseExercise[] }> = {
  html: { title: 'HTML Foundations', ...htmlCourse },
  css: { title: 'CSS Foundations', ...cssCourse },
}

export const cssPreviewHtml = `
<main class="card">
  <span class="badge">BEGINNER</span>
  <h1 class="title">CodePath Learning</h1>
  <p class="copy">Learn a small idea, then try it yourself.</p>
  <button class="button" type="button">Start learning</button>
  <div class="row"><span class="item">Read</span><span class="item">Practice</span></div>
  <div class="grid"><div class="tile">HTML</div><div class="tile">CSS</div></div>
</main>`
