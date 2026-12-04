export interface JavaScriptTopic {
  title: string
  firstQuestion: number
  lastQuestion: number
  definition: string
  quickGuide: string
  example: string
}

export const javascriptTopics: JavaScriptTopic[] = [
  {
    title: 'Console',
    firstQuestion: 1,
    lastQuestion: 5,
    definition: 'The console is a place to print values while your code runs. console.log shows a value; it does not return a value from a function.',
    quickGuide: 'Print text and results so you can see what your code is doing.',
    example: "const name = 'Ava'\nconsole.log('Welcome,', name)",
  },
  {
    title: 'Variables',
    firstQuestion: 6,
    lastQuestion: 15,
    definition: 'A variable is a name that refers to a value. Use const when you will not assign it again, and let when its value needs to change.',
    quickGuide: 'Create variables with const or let, update let values, and return or print the value you made.',
    example: "const name = 'Ava'\nlet score = 0\nscore = score + 1",
  },
  {
    title: 'Data Types',
    firstQuestion: 16,
    lastQuestion: 23,
    definition: 'A data type describes what kind of value you have. Common types include strings, numbers, booleans, arrays, objects, and null.',
    quickGuide: 'Use typeof for basic types and Array.isArray(value) to check for an array.',
    example: "const name = 'Ava'  // string\nconst score = 10       // number\nconst ready = true     // boolean",
  },
  {
    title: 'Strings',
    firstQuestion: 24,
    lastQuestion: 33,
    definition: 'A string is text inside quotes. JavaScript provides properties and methods to count, search, trim, change, and combine text.',
    quickGuide: 'Try .length, .includes(), .trim(), .toUpperCase(), and template strings.',
    example: "const name = 'Ava'\nconst greeting = `Hello, ${name}!`\nconsole.log(greeting)",
  },
  {
    title: 'Numbers and Operators',
    firstQuestion: 34,
    lastQuestion: 43,
    definition: 'Numbers represent amounts. Operators such as +, -, *, /, and % calculate new values from numbers.',
    quickGuide: 'Break a calculation into clear steps and store useful results in variables.',
    example: 'const subtotal = 3 * 4\nconst total = subtotal + 2',
  },
  {
    title: 'Comparisons and Booleans',
    firstQuestion: 44,
    lastQuestion: 50,
    definition: 'A boolean is either true or false. Comparisons such as ===, >, and <= produce a boolean that code can use.',
    quickGuide: 'Use === for equality and combine checks with && or || when needed.',
    example: 'const oldEnough = age >= 18\nconst isWeekend = day === "Saturday" || day === "Sunday"',
  },
  {
    title: 'Conditions',
    firstQuestion: 51,
    lastQuestion: 60,
    definition: 'Conditions let a program choose what to do. if, else if, and else select a path based on whether a check is true.',
    quickGuide: 'Check the most specific cases first and make sure every path returns a clear answer.',
    example: "if (score >= 60) {\n  return 'Pass'\n} else {\n  return 'Try again'\n}",
  },
  {
    title: 'Functions',
    firstQuestion: 61,
    lastQuestion: 70,
    definition: 'A function is a reusable set of instructions. Parameters are its inputs, and return sends a result back to the code that called it.',
    quickGuide: 'Give each function one clear job, use its inputs, and return the answer.',
    example: 'function double(number) {\n  const result = number * 2\n  return result\n}',
  },
  {
    title: 'Arrays',
    firstQuestion: 71,
    lastQuestion: 80,
    definition: 'An array stores an ordered list of values. Items use zero-based indexes, so the first item is at index 0.',
    quickGuide: 'Use array.length for the size, [index] to read an item, and avoid changing the input when returning a new array.',
    example: "const colors = ['red', 'blue']\nconst firstColor = colors[0]",
  },
  {
    title: 'Array Methods',
    firstQuestion: 81,
    lastQuestion: 85,
    definition: 'Array methods help create new lists or combine list values. map transforms each item, filter keeps matching items, and reduce combines items.',
    quickGuide: 'Choose map to transform, filter to keep, and reduce to calculate one result.',
    example: 'const doubled = numbers.map((number) => number * 2)\nconst small = numbers.filter((number) => number < 10)',
  },
  {
    title: 'Loops',
    firstQuestion: 86,
    lastQuestion: 95,
    definition: 'A loop repeats instructions. A for loop repeats a set number of times; a while loop repeats as long as its condition is true.',
    quickGuide: 'Check the stopping condition and update the loop variable so the loop can finish.',
    example: 'let count = 1\nwhile (count <= 3) {\n  console.log(count)\n  count += 1\n}',
  },
  {
    title: 'Objects',
    firstQuestion: 96,
    lastQuestion: 100,
    definition: 'An object groups related values under named properties. Read a property with dot notation or bracket notation.',
    quickGuide: 'Use person.name for a known property and person[key] when the property name is stored in a variable.',
    example: "const person = { name: 'Ava', age: 12 }\nconsole.log(person.name)",
  },
  {
    title: 'Object Properties',
    firstQuestion: 101,
    lastQuestion: 110,
    definition: 'Objects store values under property names. Read a value with dot or bracket notation and make a copy when returning an updated object.',
    quickGuide: 'Check the property you need, then return the requested value or a new object.',
    example: "const student = { name: 'Ava', score: 8 }\nconst updated = { ...student, score: 9 }",
  },
  {
    title: 'Transforming Arrays',
    firstQuestion: 111,
    lastQuestion: 120,
    definition: 'Transforming an array means creating a new array where each original item has been changed in the same way.',
    quickGuide: 'Use map when every input item should produce one output item.',
    example: 'const doubled = numbers.map((number) => number * 2)',
  },
  {
    title: 'Filtering Arrays',
    firstQuestion: 121,
    lastQuestion: 130,
    definition: 'Filtering makes a new array containing only the items that pass a condition.',
    quickGuide: 'Use filter and return true for each item you want to keep.',
    example: 'const adults = ages.filter((age) => age >= 18)',
  },
  {
    title: 'Reducing Arrays',
    firstQuestion: 131,
    lastQuestion: 140,
    definition: 'Reducing combines many array items into one result, such as a total or a count.',
    quickGuide: 'Start with a useful initial value and return the updated total each time.',
    example: 'const total = prices.reduce((sum, price) => sum + price, 0)',
  },
  {
    title: 'More String Tools',
    firstQuestion: 141,
    lastQuestion: 150,
    definition: 'String methods can split text, join pieces, replace words, and check the beginning or end of text.',
    quickGuide: 'Remember that string methods return new text; they do not change the original string.',
    example: "const words = 'learn JavaScript'.split(' ')\nconst upper = words.join(' ').toUpperCase()",
  },
  {
    title: 'Logic and Conditions',
    firstQuestion: 151,
    lastQuestion: 160,
    definition: 'Logical operators combine true/false checks. Conditions use those checks to choose an answer.',
    quickGuide: 'Use && when both checks must pass and || when either check is enough.',
    example: 'const canJoin = age >= 13 && hasPermission',
  },
  {
    title: 'Number Tools',
    firstQuestion: 161,
    lastQuestion: 170,
    definition: 'The Math object provides common number tools for rounding, finding a minimum or maximum, and working with absolute values.',
    quickGuide: 'Use the Math method that describes the operation you need.',
    example: 'const rounded = Math.round(4.6)\nconst larger = Math.max(4, 9)',
  },
  {
    title: 'Functions with Inputs',
    firstQuestion: 171,
    lastQuestion: 180,
    definition: 'A function can accept several inputs, use them together, and return one clear result.',
    quickGuide: 'Read every parameter in the prompt and return the requested result.',
    example: 'function makeLabel(name, score) {\n  return `${name}: ${score}`\n}',
  },
  {
    title: 'Loop Patterns',
    firstQuestion: 181,
    lastQuestion: 190,
    definition: 'Loops can count, build strings, and collect values in a new array.',
    quickGuide: 'Set an initial value, update it each time, and stop at the right boundary.',
    example: 'const results = []\nfor (const item of items) results.push(item)',
  },
  {
    title: 'Looping Through Arrays',
    firstQuestion: 191,
    lastQuestion: 200,
    definition: 'A loop can inspect each array item and keep track of a total, a match, or a new list.',
    quickGuide: 'Use a counter or for...of loop and update the result for each item.',
    example: 'let total = 0\nfor (const price of prices) total += price',
  },
  {
    title: 'Objects and Arrays',
    firstQuestion: 201,
    lastQuestion: 210,
    definition: 'Arrays can contain objects. Combine array methods with property access to read and summarize records.',
    quickGuide: 'Use item.property inside a loop, map, filter, or reduce callback.',
    example: "const names = students.map((student) => student.name)",
  },
  {
    title: 'Working with Sentences',
    firstQuestion: 211,
    lastQuestion: 220,
    definition: 'Text can be divided into words and rebuilt with separators to create readable sentences.',
    quickGuide: 'Use split to make an array, then map, filter, or join the words.',
    example: "const words = sentence.split(' ')\nconst result = words.join('-')",
  },
  {
    title: 'Finding Array Values',
    firstQuestion: 221,
    lastQuestion: 230,
    definition: 'Array search methods help find a matching item, its position, or whether any/all items match a rule.',
    quickGuide: 'Use find for the item, findIndex for its position, some for any, and every for all.',
    example: 'const hasAdult = ages.some((age) => age >= 18)',
  },
  {
    title: 'Nested Data',
    firstQuestion: 231,
    lastQuestion: 240,
    definition: 'Nested data places arrays or objects inside another object. Follow each property to reach the value.',
    quickGuide: 'Read the data shape carefully and use the exact property path from the prompt.',
    example: "const firstCity = school.address.city",
  },
  {
    title: 'Everyday Mini Programs',
    firstQuestion: 241,
    lastQuestion: 250,
    definition: 'Small programs combine variables, conditions, arrays, objects, and functions to solve a practical task.',
    quickGuide: 'Break the task into steps, keep each step clear, and return the final answer.',
    example: 'const activeNames = users.filter((user) => user.active).map((user) => user.name)',
  },
]

export const javascriptQuestionCount = javascriptTopics[javascriptTopics.length - 1]?.lastQuestion ?? 0

export function getJavaScriptTopic(questionNumber: number): JavaScriptTopic | undefined {
  return javascriptTopics.find(
    ({ firstQuestion, lastQuestion }) => questionNumber >= firstQuestion && questionNumber <= lastQuestion
  )
}

export function getJavaScriptQuestionNumber(exerciseId: string): number | undefined {
  const match = /^js-(\d{3})-[A-Za-z][A-Za-z0-9]*$/.exec(exerciseId)
  if (!match) return undefined

  const questionNumber = Number(match[1])
  return getJavaScriptTopic(questionNumber) ? questionNumber : undefined
}
