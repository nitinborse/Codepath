import { getJavaScriptTopic } from './javascriptTopics'

type TestDefinition = unknown[]
type ExerciseDefinition = [
  title: string,
  functionName: string,
  parameters: string,
  prompt: string,
  tests: TestDefinition[],
  outputMode?: 'return' | 'console',
]

export interface JavaScriptExercise {
  id: string
  questionNumber: number
  topic: string
  outputMode: 'return' | 'console'
  difficulty: 'Easy' | 'Medium'
  title: string
  functionName: string
  prompt: string
  starterCode: string
  tests: Array<{ id: string; input: unknown[]; expected: unknown }>
}

const test = (input: unknown[], expected: unknown): TestDefinition => [input, expected]

const definitions: ExerciseDefinition[] = [
  ['Print a welcome message', 'printWelcome', 'name', 'Use console.log to display "Welcome, {name}!". Returning the message also works.', [test(['Ava'], 'Welcome, Ava!'), test(['Jordan'], 'Welcome, Jordan!')], 'console'],
  ['Print a number', 'printNumber', 'number', 'Use console.log to display the given number.', [test([7], 7), test([0], 0)], 'console'],
  ['Print a sum', 'printSum', 'a, b', 'Add a and b, then use console.log to display the answer.', [test([2, 3], 5), test([10, 4], 14)], 'console'],
  ['Print a square', 'printSquare', 'number', 'Multiply number by itself and use console.log to display the result.', [test([4], 16), test([-3], 9)], 'console'],
  ['Print a greeting', 'printGreeting', 'name', 'Use console.log to display "Hello, {name}!".', [test(['Mina'], 'Hello, Mina!'), test(['Sam'], 'Hello, Sam!')], 'console'],

  ['Build a welcome message with a variable', 'makeWelcome', 'name', 'Create a const variable named greeting with the text "Welcome, {name}!", then return greeting.', [test(['Ava'], 'Welcome, Ava!'), test(['Jordan'], 'Welcome, Jordan!')]],
  ['Create a months variable', 'yearsToMonths', 'years', 'Create a const variable named months with the number of months in the given years, then return months.', [test([2], 24), test([7], 84)]],
  ['Create an area variable', 'rectangleArea', 'width, height', 'Create a const variable named area for width multiplied by height, then return area.', [test([4, 6], 24), test([9, 3], 27)]],
  ['Create a starting score', 'createScore', '', 'Create a const variable named score with the value 0, then return score.', [test([], 0)]],
  ['Update a score with let', 'increaseScore', 'score', 'Create a let variable named updatedScore from score, add 1 to it, then return it.', [test([4], 5), test([0], 1)]],
  ['Decrease a score with let', 'decreaseScore', 'score', 'Create a let variable named updatedScore from score, subtract 1, then return it.', [test([4], 3), test([0], -1)]],
  ['Save text in a variable', 'makeLabel', 'name', 'Create a const variable named label with "Player: {name}", then return label.', [test(['Ava'], 'Player: Ava'), test(['Deepak'], 'Player: Deepak')]],
  ['Update a total with let', 'addBonus', 'score, bonus', 'Create a let variable named total from score, add bonus to it, then return total.', [test([10, 5], 15), test([2, 3], 5)]],
  ['Create a minutes variable', 'calculateMinutes', 'hours, minutes', 'Create a const variable named totalMinutes from hours and minutes, then return it.', [test([2, 15], 135), test([1, 0], 60)]],
  ['Create a student record variable', 'makeStudentRecord', 'name, grade', 'Create a const variable named student with name and grade properties, then return student.', [test(['Ava', 6], { name: 'Ava', grade: 6 }), test(['Sam', 5], { name: 'Sam', grade: 5 })]],

  ['Find a value type', 'getValueType', 'value', 'Return the JavaScript type of value using typeof.', [test(['hello'], 'string'), test([42], 'number'), test([true], 'boolean')]],
  ['Check for text', 'isString', 'value', 'Return true when value is a string and false otherwise.', [test(['hello'], true), test([42], false)]],
  ['Check for a number', 'isNumber', 'value', 'Return true when value is a number and false otherwise.', [test([42], true), test(['42'], false)]],
  ['Check for a boolean', 'isBoolean', 'value', 'Return true when value is true or false and false otherwise.', [test([true], true), test([0], false)]],
  ['Check for null', 'isNull', 'value', 'Return true only when value is null.', [test([null], true), test([0], false)]],
  ['Check for an array', 'isArray', 'value', 'Use Array.isArray to check whether value is an array.', [test([[1, 2]], true), test([{ name: 'Ava' }], false)]],
  ['Convert a value to text', 'valueAsText', 'value', 'Return value converted to a string.', [test([42], '42'), test([true], 'true')]],
  ['Check for an object', 'isObject', 'value', 'Return true for a non-null object (arrays count) and false for other values.', [test([{ name: 'Ava' }], true), test([null], false), test([[1]], true)]],

  ['Count characters', 'countCharacters', 'text', 'Return the number of characters in text using its length.', [test(['hello'], 5), test([''], 0)]],
  ['Make text uppercase', 'makeUppercase', 'text', 'Return text with every letter converted to uppercase.', [test(['hello'], 'HELLO'), test(['Code Path'], 'CODE PATH')]],
  ['Check for a word', 'containsText', 'text, part', 'Return true when text contains part; otherwise return false.', [test(['JavaScript basics', 'basics'], true), test(['JavaScript basics', 'Python'], false)]],
  ['Make text lowercase', 'makeLowercase', 'text', 'Return text with every letter converted to lowercase.', [test(['HELLO'], 'hello'), test(['Code Path'], 'code path')]],
  ['Trim extra spaces', 'trimText', 'text', 'Return text with spaces removed from the beginning and end.', [test(['  hello  '], 'hello'), test([' Code Path '], 'Code Path')]],
  ['Get the first character', 'firstCharacter', 'text', 'Return the first character of text, or an empty string when text is empty.', [test(['Ava'], 'A'), test([''], '')]],
  ['Get the last character', 'lastCharacter', 'text', 'Return the last character of text, or an empty string when text is empty.', [test(['Ava'], 'a'), test([''], '')]],
  ['Repeat text', 'repeatText', 'text, count', 'Return text repeated count times.', [test(['ha', 3], 'hahaha'), test(['x', 0], '')]],
  ['Replace spaces with dashes', 'replaceSpaces', 'text', 'Return text with every space replaced by a dash.', [test(['JavaScript basics'], 'JavaScript-basics'), test(['one two three'], 'one-two-three')]],
  ['Join a full name', 'makeFullName', 'firstName, lastName', 'Return the first and last names separated by one space.', [test(['Sam', 'Lee'], 'Sam Lee'), test(['Mina', 'Patel'], 'Mina Patel')]],

  ['Add two numbers', 'addNumbers', 'a, b', 'Return a plus b.', [test([4, 3], 7), test([-2, 5], 3)]],
  ['Multiply two numbers', 'multiplyNumbers', 'a, b', 'Return a multiplied by b.', [test([4, 3], 12), test([5, 0], 0)]],
  ['Find a remainder', 'findRemainder', 'total, groupSize', 'Return the remainder after total is divided by groupSize.', [test([17, 5], 2), test([20, 4], 0)]],
  ['Subtract two numbers', 'subtractNumbers', 'a, b', 'Return a minus b.', [test([9, 4], 5), test([3, 8], -5)]],
  ['Divide two numbers', 'divideNumbers', 'a, b', 'Return a divided by b. The examples will not divide by zero.', [test([12, 3], 4), test([5, 2], 2.5)]],
  ['Square a number', 'squareNumber', 'number', 'Return number multiplied by itself.', [test([4], 16), test([-3], 9)]],
  ['Find the average', 'averageNumbers', 'a, b', 'Return the average of a and b.', [test([4, 8], 6), test([3, 4], 3.5)]],
  ['Convert Celsius to Fahrenheit', 'celsiusToFahrenheit', 'celsius', 'Convert Celsius to Fahrenheit with (celsius * 9 / 5) + 32.', [test([0], 32), test([20], 68)]],
  ['Convert hours to seconds', 'hoursToSeconds', 'hours', 'Return the number of seconds in the given hours.', [test([1], 3600), test([2], 7200)]],
  ['Add a percentage tax', 'addTax', 'price, taxPercent', 'Return the price after adding taxPercent percent.', [test([100, 8], 108), test([200, 5], 210)]],

  ['Check for an even number', 'isEven', 'number', 'Return true when number is even and false otherwise.', [test([14], true), test([-3], false)]],
  ['Check for a positive number', 'isPositive', 'number', 'Return true only when number is greater than zero.', [test([4], true), test([0], false)]],
  ['Check if a number is at least another', 'isAtLeast', 'number, minimum', 'Return true when number is greater than or equal to minimum.', [test([5, 5], true), test([4, 5], false)]],
  ['Check if two values are equal', 'areEqual', 'first, second', 'Return whether first and second are strictly equal using ===.', [test(['yes', 'yes'], true), test([1, '1'], false)]],
  ['Check if a number is in a range', 'isInRange', 'number, low, high', 'Return true when number is between low and high, including both ends.', [test([5, 1, 5], true), test([6, 1, 5], false)]],
  ['Check voting age', 'canVote', 'age', 'Return true when age is at least 18.', [test([18], true), test([17], false)]],
  ['Check a passing score', 'hasPassingScore', 'score', 'Return true when score is 60 or higher.', [test([60], true), test([59], false)]],

  ['Classify a day', 'dayType', 'day', 'Return "weekend" for Saturday or Sunday, and "weekday" for other days.', [test(['Sunday'], 'weekend'), test(['Tuesday'], 'weekday')]],
  ['Label a temperature', 'temperatureLabel', 'temperature', 'Return "cold" below 10 and "warm" otherwise.', [test([5], 'cold'), test([10], 'warm')]],
  ['Give a letter grade', 'getGrade', 'score', 'Return A for 90+, B for 80+, C for 70+, and F for anything lower.', [test([95], 'A'), test([82], 'B'), test([65], 'F')]],
  ['Calculate a simple shipping cost', 'shippingCost', 'total', 'Return 0 when total is at least 50; otherwise return 5.', [test([50], 0), test([20], 5)]],
  ['Choose a ticket price', 'ticketPrice', 'age', 'Return 8 when age is under 13; otherwise return 12.', [test([10], 8), test([13], 12)]],
  ['Describe a number sign', 'getSign', 'number', 'Return "positive", "negative", or "zero" based on number.', [test([4], 'positive'), test([-2], 'negative'), test([0], 'zero')]],
  ['Choose a sign-in message', 'loginMessage', 'isLoggedIn', 'Return "Welcome back" when isLoggedIn is true; otherwise return "Please sign in".', [test([true], 'Welcome back'), test([false], 'Please sign in')]],
  ['Label a time of day', 'getTimeOfDay', 'hour', 'Return "morning" before 12, "afternoon" before 18, and "evening" from 18 onward.', [test([9], 'morning'), test([12], 'afternoon'), test([18], 'evening')]],
  ['Check an age discount', 'hasSeniorDiscount', 'age', 'Return true when age is 65 or higher.', [test([65], true), test([64], false)]],
  ['Check entry requirements', 'canEnter', 'age, hasTicket', 'Return true only when age is at least 18 and hasTicket is true.', [test([18, true], true), test([18, false], false)]],

  ['Double a number in a function', 'doubleNumber', 'number', 'Create a function that returns number multiplied by 2.', [test([4], 8), test([-3], -6)]],
  ['Make a product label', 'productLabel', 'name, price', 'Return a label in the format "{name} - ${price}".', [test(['Book', 12], 'Book - $12'), test(['Pen', 3], 'Pen - $3')]],
  ['Make a greeting', 'makeGreeting', 'name', 'Return "Hello, {name}!" using a template string.', [test(['Ava'], 'Hello, Ava!'), test(['Sam'], 'Hello, Sam!')]],
  ['Apply a discount', 'applyDiscount', 'price, discountPercent', 'Return the price after subtracting the given percentage discount.', [test([100, 10], 90), test([80, 25], 60)]],
  ['Find a rectangle perimeter', 'rectanglePerimeter', 'width, height', 'Return two times the sum of width and height.', [test([4, 6], 20), test([2, 3], 10)]],
  ['Find a cube volume', 'cubeVolume', 'side', 'Return side multiplied by itself three times.', [test([3], 27), test([2], 8)]],
  ['Add three numbers', 'sumThree', 'a, b, c', 'Return the sum of a, b, and c.', [test([1, 2, 3], 6), test([4, 0, 5], 9)]],
  ['Keep a number inside limits', 'clampNumber', 'number, low, high', 'Return low when number is too small, high when it is too large, or number otherwise.', [test([2, 3, 8], 3), test([5, 3, 8], 5), test([10, 3, 8], 8)]],
  ['Check for long text', 'isLongText', 'text', 'Return true when text has more than 10 characters.', [test(['JavaScript is fun'], true), test(['short'], false)]],
  ['Wrap text in brackets', 'makeTag', 'text', 'Return text surrounded by square brackets, like [hello].', [test(['hello'], '[hello]'), test(['JS'], '[JS]')]],

  ['Get the first array item', 'getFirstItem', 'items', 'Return the first item, or null when the array is empty.', [test([[1, 2, 3]], 1), test([[]], null)]],
  ['Get the last array item', 'getLastItem', 'items', 'Return the last item, or null when the array is empty.', [test([[1, 2, 3]], 3), test([[]], null)]],
  ['Count array items', 'countItems', 'items', 'Return how many items are in the array.', [test([[1, 2, 3]], 3), test([[]], 0)]],
  ['Get an item by its position', 'getItemAt', 'items, index', 'Return the item at index. Array indexes start at 0.', [test([[10, 20, 30], 1], 20), test([[10, 20, 30], 0], 10)]],
  ['Check whether an array is empty', 'isEmpty', 'items', 'Return true when the array has no items.', [test([[1]], false), test([[]], true)]],
  ['Add an item to an array', 'appendItem', 'items, item', 'Return a new array with item added to the end. Do not change the original array.', [test([[1, 2], 3], [1, 2, 3]), test([[], 'a'], ['a'])]],
  ['Remove the first array item', 'removeFirstItem', 'items', 'Return a new array without its first item.', [test([[1, 2, 3]], [2, 3]), test([['only'], []], [])]],
  ['Copy an array', 'copyArray', 'items', 'Return a new array with the same items.', [test([[1, 2]], [1, 2]), test([[]], [])]],
  ['Find an item position', 'findItemIndex', 'items, item', 'Return the index of item, or -1 when it is not present.', [test([[4, 8, 12], 8], 1), test([[4, 8], 5], -1)]],
  ['Join words into a sentence', 'joinWords', 'words', 'Join the words with one space between them.', [test([['JavaScript', 'is', 'fun']], 'JavaScript is fun'), test([['Hello']], 'Hello')]],

  ['Keep long words', 'getLongWords', 'words', 'Use filter to return words with 5 or more characters.', [test([['code', 'loops', 'variables']], ['loops', 'variables']), test([['a', 'learning']], ['learning'])]],
  ['Make every word uppercase', 'uppercaseWords', 'words', 'Use map to return a new array with every word in uppercase.', [test([['hi', 'code']], ['HI', 'CODE']), test([[]], [])]],
  ['Keep positive numbers', 'getPositiveNumbers', 'numbers', 'Use filter to return only numbers greater than zero.', [test([[-2, 0, 4, 7]], [4, 7]), test([[0, 3]], [3])]],
  ['Double every array number', 'getDoubledNumbers', 'numbers', 'Use map to return a new array with each number doubled.', [test([[1, 3]], [2, 6]), test([[]], [])]],
  ['Add up array numbers', 'sumNumbers', 'numbers', 'Use reduce to return the sum of all numbers. An empty array sums to 0.', [test([[1, 2, 3]], 6), test([[]], 0)]],

  ['Add numbers up to n', 'sumToN', 'n', 'Use a while loop to return 1 + 2 + ... + n. Return 0 when n is less than 1.', [test([5], 15), test([1], 1), test([0], 0)]],
  ['Build a countdown', 'countdown', 'n', 'Use a while loop to return n down to 1 joined by commas. Return an empty string when n is less than 1.', [test([4], '4,3,2,1'), test([1], '1'), test([0], '')]],
  ['Count up from 1', 'countUp', 'n', 'Use a loop to return an array of numbers from 1 to n. Return an empty array when n is less than 1.', [test([3], [1, 2, 3]), test([1], [1]), test([0], [])]],
  ['Count even numbers', 'countEvenNumbers', 'numbers', 'Use a loop to count how many numbers are even.', [test([[1, 2, 4, 7]], 2), test([[3, 5]], 0)]],
  ['Multiply using a loop', 'multiplyUsingLoop', 'number, times', 'Use a loop to add number to itself times times. Return 0 when times is 0.', [test([3, 4], 12), test([7, 0], 0)]],
  ['Find the largest number', 'findLargestUsingLoop', 'numbers', 'Use a loop to return the largest number. The array will contain at least one number.', [test([[2, 9, 4]], 9), test([[-5, -2, -8]], -2)]],
  ['Repeat a message with a loop', 'repeatMessageUsingLoop', 'message, times', 'Use a loop to return message repeated times, joined with a space.', [test(['Hi', 3], 'Hi Hi Hi'), test(['Go', 1], 'Go'), test(['No', 0], '')]],
  ['Reverse text with a loop', 'reverseTextUsingLoop', 'text', 'Use a loop to return the characters in reverse order.', [test(['code'], 'edoc'), test(['a'], 'a'), test([''], '')]],
  ['Count matching values', 'countMatches', 'items, target', 'Use a loop to count how many times target appears in items.', [test([[1, 2, 1, 1], 1], 3), test([[2, 3], 5], 0)]],
  ['Add only positive numbers', 'sumPositiveNumbers', 'numbers', 'Use a loop to add only numbers greater than zero.', [test([[-2, 3, 4]], 7), test([[-1, 0]], 0)]],

  ['Read a person name', 'getPersonName', 'person', 'Return the name property from person.', [test([{ name: 'Ava', age: 12 }], 'Ava'), test([{ name: 'Sam', age: 10 }], 'Sam')]],
  ['List object property names', 'getObjectKeys', 'person', 'Return an array of the property names in person using Object.keys.', [test([{ name: 'Ava', age: 12 }], ['name', 'age']), test([{ city: 'Pune' }], ['city'])]],
  ['Add one year to a person', 'addAge', 'person', 'Return a new object with the same properties and age increased by 1.', [test([{ name: 'Ava', age: 12 }], { name: 'Ava', age: 13 }), test([{ name: 'Sam', age: 10 }], { name: 'Sam', age: 11 })]],
  ['Check for a property', 'hasProperty', 'person, key', 'Return true when person has its own property named key.', [test([{ name: 'Ava' }, 'name'], true), test([{ name: 'Ava' }, 'age'], false)]],
  ['Format a person description', 'formatPerson', 'person', 'Return a sentence in the format "{name} is {age} years old."', [test([{ name: 'Ava', age: 12 }], 'Ava is 12 years old.'), test([{ name: 'Sam', age: 10 }], 'Sam is 10 years old.')]],
]

function extraExercise(
  title: string,
  functionName: string,
  parameters: string,
  prompt: string,
  cases: Array<[unknown[], unknown]>
): ExerciseDefinition {
  return [title, functionName, parameters, prompt, cases.map(([input, expected]) => test(input, expected))]
}

const additionalDefinitions: ExerciseDefinition[] = [
  extraExercise('Read a student score', 'getStudentScore', 'student', 'Return the score property from student.', [
    [[{ name: 'Ava', score: 8 }], 8], [[{ name: 'Sam', score: 10 }], 10],
  ]),
  extraExercise('Read a student city', 'getStudentCity', 'student', 'Return the city property from student.', [
    [[{ city: 'Pune' }], 'Pune'], [[{ city: 'Mumbai' }], 'Mumbai'],
  ]),
  extraExercise('Make a team label', 'makeTeamLabel', 'team', 'Return "Team: {name}" using the name property.', [
    [[{ name: 'Tigers' }], 'Team: Tigers'], [[{ name: 'Comets' }], 'Team: Comets'],
  ]),
  extraExercise('Read a book title', 'getBookTitle', 'book', 'Return the title property from book.', [
    [[{ title: 'The Web' }], 'The Web'], [[{ title: 'Code Steps' }], 'Code Steps'],
  ]),
  extraExercise('Read a setting by key', 'getSetting', 'settings, key', 'Use bracket notation to return the setting stored at key.', [
    [[{ theme: 'dark', size: 'large' }, 'theme'], 'dark'], [[{ theme: 'light', size: 'small' }, 'size'], 'small'],
  ]),
  extraExercise('Increase a student score', 'increaseStudentScore', 'student, points', 'Return a new student object with points added to score.', [
    [[{ name: 'Ava', score: 8 }, 2], { name: 'Ava', score: 10 }], [[{ name: 'Sam', score: 3 }, 4], { name: 'Sam', score: 7 }],
  ]),
  extraExercise('Add a city to a profile', 'addCityToProfile', 'profile, city', 'Return a new object containing the profile properties and the given city.', [
    [[{ name: 'Ava' }, 'Pune'], { name: 'Ava', city: 'Pune' }], [[{ name: 'Sam', active: true }, 'Delhi'], { name: 'Sam', active: true, city: 'Delhi' }],
  ]),
  extraExercise('Check if a book is available', 'isBookAvailable', 'book', 'Return the available property from book.', [
    [[{ title: 'Web Basics', available: true }], true], [[{ title: 'Loops', available: false }], false],
  ]),
  extraExercise('Make a product summary', 'productSummary', 'product', 'Return "{name} costs {price} rupees." using the product properties.', [
    [[{ name: 'Pen', price: 5 }], 'Pen costs 5 rupees.'], [[{ name: 'Book', price: 40 }], 'Book costs 40 rupees.'],
  ]),
  extraExercise('Count a person’s object properties', 'countPersonProperties', 'person', 'Return the number of own properties in person.', [
    [[{ name: 'Ava', age: 12 }], 2], [[{ city: 'Pune' }], 1],
  ]),

  extraExercise('Add one to each number', 'addOneToEach', 'numbers', 'Use map to return a new array with 1 added to every number.', [
    [[[1, 4, 8]], [2, 5, 9]], [[[-2, 0]], [-1, 1]],
  ]),
  extraExercise('Find each word length', 'wordLengths', 'words', 'Use map to return the length of every word.', [
    [[['cat', 'elephant']], [3, 8]], [[['hi', 'code']], [2, 4]],
  ]),
  extraExercise('Make price labels', 'priceLabels', 'prices', 'Use map to return each price as a string ending in rupees.', [
    [[[5, 12]], ['5 rupees', '12 rupees']], [[[1, 9]], ['1 rupees', '9 rupees']],
  ]),
  extraExercise('Square every number', 'squareEachNumber', 'numbers', 'Use map to return every number multiplied by itself.', [
    [[[2, 3, 4]], [4, 9, 16]], [[[-2, 5]], [4, 25]],
  ]),
  extraExercise('Make greeting messages', 'greetingMessages', 'names', 'Use map to return "Hello, {name}!" for each name.', [
    [[['Ava', 'Sam']], ['Hello, Ava!', 'Hello, Sam!']], [[['Mina']], ['Hello, Mina!']],
  ]),
  extraExercise('Convert minutes to seconds', 'minutesToSecondsList', 'minutes', 'Use map to convert each number of minutes to seconds.', [
    [[[1, 2, 5]], [60, 120, 300]], [[[0, 3]], [0, 180]],
  ]),
  extraExercise('Add tax to each price', 'taxedPrices', 'prices, taxPercent', 'Use map to return each price after adding taxPercent percent.', [
    [[[100, 50], 10], [110, 55]], [[[20], 5], [21]],
  ]),
  extraExercise('Make full names', 'fullNames', 'people', 'Use map to make a full name from each person’s firstName and lastName.', [
    [[[{ firstName: 'Ava', lastName: 'Shah' }, { firstName: 'Sam', lastName: 'Lee' }]], ['Ava Shah', 'Sam Lee']],
    [[[{ firstName: 'Mina', lastName: 'Patel' }]], ['Mina Patel']],
  ]),
  extraExercise('Get first letters', 'firstLetters', 'words', 'Use map to return the first letter of each non-empty word.', [
    [[['apple', 'berry', 'cherry']], ['a', 'b', 'c']], [[['code', 'loop']], ['c', 'l']],
  ]),
  extraExercise('Add a label to each score', 'scoreLabels', 'scores', 'Use map to return each score as "Score: {score}".', [
    [[[8, 10]], ['Score: 8', 'Score: 10']], [[[0]], ['Score: 0']],
  ]),

  extraExercise('Keep short words', 'keepShortWords', 'words', 'Use filter to keep words with fewer than 5 characters.', [
    [[['cat', 'house', 'sun']], ['cat', 'sun']], [[['longword', 'hi']], ['hi']],
  ]),
  extraExercise('Keep adult ages', 'keepAdultAges', 'ages', 'Use filter to keep ages that are 18 or higher.', [
    [[[12, 18, 25]], [18, 25]], [[[17, 16]], []],
  ]),
  extraExercise('Keep prices under ten', 'keepAffordablePrices', 'prices', 'Use filter to keep prices less than 10.', [
    [[[5, 10, 3]], [5, 3]], [[[12, 20]], []],
  ]),
  extraExercise('Keep words starting with a', 'keepAWords', 'words', 'Use filter to keep words that start with the lowercase letter a.', [
    [[['apple', 'berry', 'avocado']], ['apple', 'avocado']], [[['orange', 'apricot']], ['apricot']],
  ]),
  extraExercise('Keep odd numbers', 'keepOddNumbers', 'numbers', 'Use filter to keep odd numbers.', [
    [[[1, 2, 3, 4]], [1, 3]], [[[6, 8]], []],
  ]),
  extraExercise('Keep active users', 'keepActiveUsers', 'users', 'Use filter to keep objects whose active property is true.', [
    [[[{ active: true, name: 'Ava' }, { active: false, name: 'Sam' }]], [{ active: true, name: 'Ava' }]],
    [[[{ active: false }]], []],
  ]),
  extraExercise('Keep passing scores', 'keepPassingScores', 'scores', 'Use filter to keep scores that are at least 60.', [
    [[[45, 60, 82]], [60, 82]], [[[59, 20]], []],
  ]),
  extraExercise('Keep non-empty words', 'keepNonEmptyWords', 'words', 'Use filter to remove empty strings from words.', [
    [[['hi', '', 'code']], ['hi', 'code']], [[['', 'learn']], ['learn']],
  ]),
  extraExercise('Keep numbers in a range', 'keepNumbersInRange', 'numbers, low, high', 'Use filter to keep numbers from low to high, including both ends.', [
    [[[1, 3, 5, 8], 3, 5], [3, 5]], [[[2, 9], 3, 7], []],
  ]),
  extraExercise('Keep available books', 'keepAvailableBooks', 'books', 'Use filter to keep books whose available property is true.', [
    [[[{ title: 'HTML', available: true }, { title: 'CSS', available: false }]], [{ title: 'HTML', available: true }]],
    [[[{ title: 'JS', available: true }]], [{ title: 'JS', available: true }]],
  ]),

  extraExercise('Add up prices', 'totalPrices', 'prices', 'Use reduce to return the sum of all prices. An empty array totals 0.', [
    [[[10, 15, 5]], 30], [[[],], 0],
  ]),
  extraExercise('Count long words', 'countLongWords', 'words', 'Use reduce to count words with 6 or more characters.', [
    [[['school', 'cat', 'garden']], 2], [[['hi', 'code']], 0],
  ]),
  extraExercise('Multiply all numbers', 'multiplyAllNumbers', 'numbers', 'Use reduce to multiply all numbers. An empty array returns 1.', [
    [[[2, 3, 4]], 24], [[[],], 1],
  ]),
  extraExercise('Find the smallest number', 'smallestNumber', 'numbers', 'Use reduce to find the smallest number. The array has at least one item.', [
    [[[5, 2, 9]], 2], [[[-4, -1, -8]], -8],
  ]),
  extraExercise('Join names with a comma', 'joinNames', 'names', 'Use reduce to join names with ", " between them.', [
    [[['Ava', 'Sam', 'Mina']], 'Ava, Sam, Mina'], [[['Deepak']], 'Deepak'],
  ]),
  extraExercise('Count numbers above ten', 'countAboveTen', 'numbers', 'Use reduce to count numbers greater than 10.', [
    [[[5, 11, 20, 10]], 2], [[[1, 2]], 0],
  ]),
  extraExercise('Add only even numbers', 'sumEvenNumbers', 'numbers', 'Use reduce to add only even numbers.', [
    [[[1, 2, 4, 7]], 6], [[[3, 5]], 0],
  ]),
  extraExercise('Count completed tasks', 'countCompletedTasks', 'tasks', 'Use reduce to count tasks whose done property is true.', [
    [[[{ done: true }, { done: false }, { done: true }]], 2], [[[{ done: false }]], 0],
  ]),
  extraExercise('Find the longest word length', 'longestWordLength', 'words', 'Use reduce to return the length of the longest word. Empty input returns 0.', [
    [[['cat', 'elephant', 'dog']], 8], [[[],], 0],
  ]),
  extraExercise('Count positive numbers', 'countPositiveNumbers', 'numbers', 'Use reduce to count numbers greater than zero.', [
    [[[-2, 0, 3, 5]], 2], [[[0, -1]], 0],
  ]),

  extraExercise('Split a sentence into words', 'splitWords', 'sentence', 'Return an array of words by splitting sentence at each space.', [
    [['learn JavaScript'], ['learn', 'JavaScript']], [['one two three'], ['one', 'two', 'three']],
  ]),
  extraExercise('Join words with dashes', 'joinWithDashes', 'words', 'Join words with a dash between each word.', [
    [[['learn', 'code']], 'learn-code'], [[['one', 'two', 'three']], 'one-two-three'],
  ]),
  extraExercise('Check the start of a word', 'startsWithCode', 'text', 'Return true when text starts with "Code".', [
    [['CodePath'], true], [['My Code'], false],
  ]),
  extraExercise('Check the end of a word', 'endsWithDot', 'text', 'Return true when text ends with a period.', [
    [['Done.'], true], [['Continue'], false],
  ]),
  extraExercise('Replace a word', 'replaceFirstCat', 'text', 'Replace the first occurrence of "cat" with "dog".', [
    [['cat nap'], 'dog nap'], [['cat and cat'], 'dog and cat'],
  ]),
  extraExercise('Repeat a word with a separator', 'repeatWithComma', 'word, count', 'Return word repeated count times with commas between copies.', [
    [['go', 3], 'go,go,go'], [['hi', 1], 'hi'],
  ]),
  extraExercise('Make a sentence from names', 'makeSentenceFromNames', 'names', 'Join names with " and " between them.', [
    [[['Ava', 'Sam']], 'Ava and Sam'], [[['Mina', 'Deepak', 'Sharda']], 'Mina and Deepak and Sharda'],
  ]),
  extraExercise('Remove dash separators', 'removeDashes', 'text', 'Replace every dash with a space.', [
    [['learn-code'], 'learn code'], [['one-two-three'], 'one two three'],
  ]),
  extraExercise('Check for a file ending', 'isJavaScriptFile', 'fileName', 'Return true when fileName ends with ".js".', [
    [['app.js'], true], [['index.html'], false],
  ]),
  extraExercise('Get the second word', 'getSecondWord', 'sentence', 'Return the second word in a sentence. The sentence has at least two words.', [
    [['learn JavaScript today'], 'JavaScript'], [['hello world'], 'world'],
  ]),

  extraExercise('Check a ticket and age', 'canUseTicket', 'age, hasTicket', 'Return true only when age is at least 13 and hasTicket is true.', [
    [[13, true], true], [[18, false], false],
  ]),
  extraExercise('Check a username length', 'isValidUsername', 'username', 'Return true when username has at least 4 characters.', [
    [['ava1'], true], [['sam'], false],
  ]),
  extraExercise('Check a score range', 'isPassingRange', 'score', 'Return true when score is from 60 through 100.', [
    [[60], true], [[101], false],
  ]),
  extraExercise('Choose a greeting by hour', 'greetingByHour', 'hour', 'Return "Good morning" before 12 and "Good afternoon" from 12 onward.', [
    [[9], 'Good morning'], [[12], 'Good afternoon'],
  ]),
  extraExercise('Choose a discount', 'discountForMember', 'isMember, total', 'Return true when the shopper is a member or total is at least 100.', [
    [[true, 20], true], [[false, 50], false],
  ]),
  extraExercise('Check if a number is outside a range', 'isOutsideRange', 'number, low, high', 'Return true when number is below low or above high.', [
    [[2, 3, 8], true], [[5, 3, 8], false],
  ]),
  extraExercise('Describe a score result', 'scoreResult', 'score', 'Return "pass" for 50 or more, otherwise return "retry".', [
    [[50], 'pass'], [[49], 'retry'],
  ]),
  extraExercise('Check a password length', 'isLongPassword', 'password', 'Return true when password has 8 or more characters.', [
    [['learn123'], true], [['short'], false],
  ]),
  extraExercise('Choose a weekend message', 'weekendMessage', 'day', 'Return "Rest day" for Saturday or Sunday, otherwise return "School day".', [
    [['Saturday'], 'Rest day'], [['Monday'], 'School day'],
  ]),
  extraExercise('Check a safe temperature', 'isSafeTemperature', 'temperature', 'Return true when temperature is at least 18 and at most 28.', [
    [[18], true], [[29], false],
  ]),

  extraExercise('Round a number', 'roundNumber', 'number', 'Return number rounded to the nearest whole number using Math.round.', [
    [[4.6], 5], [[4.2], 4],
  ]),
  extraExercise('Round down a number', 'floorNumber', 'number', 'Use Math.floor to round number down to a whole number.', [
    [[4.9], 4], [[-1.2], -2],
  ]),
  extraExercise('Round up a number', 'ceilNumber', 'number', 'Use Math.ceil to round number up to a whole number.', [
    [[4.1], 5], [[-1.8], -1],
  ]),
  extraExercise('Find the larger value', 'largerValue', 'a, b', 'Use Math.max to return the larger number.', [
    [[4, 9], 9], [[12, 3], 12],
  ]),
  extraExercise('Find the smaller value', 'smallerValue', 'a, b', 'Use Math.min to return the smaller number.', [
    [[4, 9], 4], [[12, 3], 3],
  ]),
  extraExercise('Find the distance from zero', 'distanceFromZero', 'number', 'Use Math.abs to return the non-negative distance from zero.', [
    [[-7], 7], [[3], 3],
  ]),
  extraExercise('Find the remainder for pairs', 'remainders', 'values, divisor', 'Use map to return the remainder for each value divided by divisor.', [
    [[[10, 14, 17], 4], [2, 2, 1]], [[[5, 8], 3], [2, 2]],
  ]),
  extraExercise('Convert days to hours', 'daysToHours', 'days', 'Return the number of hours in days.', [
    [[2], 48], [[7], 168],
  ]),
  extraExercise('Calculate a sale price', 'salePrice', 'price, discount', 'Return price minus discount.', [
    [[50, 5], 45], [[100, 20], 80],
  ]),
  extraExercise('Calculate the area of a triangle', 'triangleArea', 'base, height', 'Return base multiplied by height and divided by 2.', [
    [[10, 4], 20], [[6, 5], 15],
  ]),

  extraExercise('Make a greeting with a title', 'greetWithTitle', 'title, name', 'Return "{title} {name}!" using both inputs.', [
    [['Dr.', 'Ava'], 'Dr. Ava!'], [['Coach', 'Sam'], 'Coach Sam!'],
  ]),
  extraExercise('Calculate a shopping total', 'shoppingTotal', 'price, quantity', 'Return price multiplied by quantity.', [
    [[5, 3], 15], [[12, 2], 24],
  ]),
  extraExercise('Make a score message', 'scoreMessage', 'name, score', 'Return "{name} scored {score} points."', [
    [['Ava', 8], 'Ava scored 8 points.'], [['Sam', 10], 'Sam scored 10 points.'],
  ]),
  extraExercise('Convert a distance to meters', 'toMeters', 'kilometers, meters', 'Return kilometers converted to meters plus meters.', [
    [[2, 50], 2050], [[1, 0], 1000],
  ]),
  extraExercise('Make a rectangle description', 'rectangleDescription', 'width, height', 'Return "Width: {width}, height: {height}".', [
    [[4, 6], 'Width: 4, height: 6'], [[2, 3], 'Width: 2, height: 3'],
  ]),
  extraExercise('Find total minutes', 'totalTimeInMinutes', 'hours, minutes', 'Return hours converted to minutes plus minutes.', [
    [[1, 30], 90], [[2, 5], 125],
  ]),
  extraExercise('Calculate a tip amount', 'tipAmount', 'bill, percent', 'Return bill multiplied by percent divided by 100.', [
    [[100, 10], 10], [[80, 15], 12],
  ]),
  extraExercise('Make an email address', 'makeEmailAddress', 'name, domain', 'Return name, an @ sign, and domain joined together.', [
    [['ava', 'school.test'], 'ava@school.test'], [['sam', 'code.test'], 'sam@code.test'],
  ]),
  extraExercise('Find the average of three scores', 'averageThreeScores', 'a, b, c', 'Return the average of a, b, and c.', [
    [[6, 8, 10], 8], [[3, 3, 6], 4],
  ]),
  extraExercise('Calculate remaining money', 'remainingMoney', 'budget, spent', 'Return budget minus spent.', [
    [[100, 35], 65], [[50, 50], 0],
  ]),

  extraExercise('Count down with a for loop', 'forCountdown', 'n', 'Use a for loop to return numbers from n down to 1 in an array.', [
    [[4], [4, 3, 2, 1]], [[1], [1]],
  ]),
  extraExercise('Build a list of even numbers', 'evenNumbersUpTo', 'n', 'Use a loop to return even numbers from 2 up to n.', [
    [[6], [2, 4, 6]], [[5], [2, 4]],
  ]),
  extraExercise('Build a list of odd numbers', 'oddNumbersUpTo', 'n', 'Use a loop to return odd numbers from 1 up to n.', [
    [[6], [1, 3, 5]], [[3], [1, 3]],
  ]),
  extraExercise('Repeat numbers in a string', 'numberSequence', 'n', 'Use a loop to return numbers from 1 to n joined with spaces.', [
    [[4], '1 2 3 4'], [[2], '1 2'],
  ]),
  extraExercise('Count down by two', 'countDownByTwo', 'n', 'Use a loop to return n, then keep subtracting 2 until the value is positive.', [
    [[7], [7, 5, 3, 1]], [[4], [4, 2]],
  ]),
  extraExercise('Find the product from one to n', 'productToN', 'n', 'Use a loop to multiply the whole numbers from 1 to n. Return 1 when n is less than 1.', [
    [[4], 24], [[1], 1],
  ]),
  extraExercise('Build a repeated character', 'repeatCharacter', 'character, count', 'Use a loop to return character repeated count times.', [
    [['a', 4], 'aaaa'], [['x', 2], 'xx'],
  ]),
  extraExercise('Count multiples of three', 'countMultiplesOfThree', 'n', 'Use a loop to count multiples of 3 from 1 to n.', [
    [[10], 3], [[6], 2],
  ]),
  extraExercise('Sum numbers down to one', 'sumDownToOne', 'n', 'Use a loop to add n + (n - 1) down to 1.', [
    [[4], 10], [[2], 3],
  ]),
  extraExercise('Build a times table', 'timesTable', 'number', 'Use a loop to return the first five multiples of number.', [
    [[3], [3, 6, 9, 12, 15]], [[2], [2, 4, 6, 8, 10]],
  ]),

  extraExercise('Count words longer than three', 'countWordsLongerThanThree', 'words', 'Use a loop to count words with more than 3 characters.', [
    [[['cat', 'code', 'loops']], 1], [[['learning', 'is', 'fun']], 1],
  ]),
  extraExercise('Copy positive numbers', 'copyPositiveNumbers', 'numbers', 'Use a loop to return a new array containing only numbers above zero.', [
    [[[-2, 3, 0, 5]], [3, 5]], [[[1, -1]], [1]],
  ]),
  extraExercise('Find the first long word', 'firstLongWord', 'words', 'Use a loop to return the first word with 5 or more characters, or null.', [
    [[['cat', 'loops', 'variables']], 'loops'], [[['a', 'hi']], null],
  ]),
  extraExercise('Count names with an a', 'countNamesWithA', 'names', 'Use a loop to count names containing the letter a, ignoring case.', [
    [[['Ava', 'Sam', 'Lee']], 2], [[['Mina', 'Ravi']], 2],
  ]),
  extraExercise('Make a running total', 'runningTotals', 'numbers', 'Use a loop to return the running total after each number.', [
    [[[2, 3, 4]], [2, 5, 9]], [[[5, -2]], [5, 3]],
  ]),
  extraExercise('Find the first even number', 'firstEvenNumber', 'numbers', 'Use a loop to return the first even number, or null when none exists.', [
    [[[1, 3, 8, 10]], 8], [[[1, 5, 7]], null],
  ]),
  extraExercise('Count matching letters', 'countLetter', 'text, letter', 'Use a loop to count how many times letter appears in text.', [
    [['banana', 'a'], 3], [['school', 'o'], 2],
  ]),
  extraExercise('Build an array of doubled values', 'doubleWithLoop', 'numbers', 'Use a loop to return a new array with each number doubled.', [
    [[[2, 4]], [4, 8]], [[[1, 3, 5]], [2, 6, 10]],
  ]),
  extraExercise('Find the shortest word', 'shortestWord', 'words', 'Use a loop to return the shortest word. The array has at least one item.', [
    [[['elephant', 'cat', 'dog']], 'cat'], [[['loops', 'code']], 'code'],
  ]),
  extraExercise('Sum numbers at even indexes', 'sumEvenIndexNumbers', 'numbers', 'Use a loop to sum values at indexes 0, 2, 4, and so on.', [
    [[[2, 100, 4, 100, 6]], 12], [[[5, 9, 3]], 8],
  ]),

  extraExercise('Get names from students', 'studentNames', 'students', 'Use map to return the name of each student.', [
    [[[{ name: 'Ava' }, { name: 'Sam' }]], ['Ava', 'Sam']], [[[{ name: 'Mina' }]], ['Mina']],
  ]),
  extraExercise('Find students who passed', 'passedStudents', 'students', 'Use filter to keep students with a score of at least 60.', [
    [[[{ name: 'Ava', score: 80 }, { name: 'Sam', score: 55 }]], [{ name: 'Ava', score: 80 }]],
    [[[{ name: 'Mina', score: 60 }]], [{ name: 'Mina', score: 60 }]],
  ]),
  extraExercise('Add up item prices', 'sumItemPrices', 'items', 'Use reduce to add the price of every item.', [
    [[[{ price: 5 }, { price: 12 }]], 17], [[[{ price: 3 }]], 3],
  ]),
  extraExercise('Find a user by name', 'findUserByName', 'users, name', 'Use find to return the user with the matching name, or undefined.', [
    [[[{ name: 'Ava' }, { name: 'Sam' }], 'Sam'], { name: 'Sam' }], [[[{ name: 'Mina' }], 'Ravi'], undefined],
  ]),
  extraExercise('Count available products', 'countAvailableProducts', 'products', 'Use reduce to count products whose available property is true.', [
    [[[{ available: true }, { available: false }, { available: true }]], 2], [[[{ available: false }]], 0],
  ]),
  extraExercise('Make product names uppercase', 'uppercaseProductNames', 'products', 'Use map to return every product name in uppercase.', [
    [[[{ name: 'book' }, { name: 'pen' }]], ['BOOK', 'PEN']], [[[{ name: 'bag' }]], ['BAG']],
  ]),
  extraExercise('Find the total quantity', 'totalQuantity', 'items', 'Use reduce to add the quantity property from every item.', [
    [[[{ quantity: 2 }, { quantity: 3 }]], 5], [[[{ quantity: 4 }]], 4],
  ]),
  extraExercise('Get names of active users', 'activeUserNames', 'users', 'Filter active users, then map them to their names.', [
    [[[{ name: 'Ava', active: true }, { name: 'Sam', active: false }]], ['Ava']],
    [[[{ name: 'Mina', active: true }]], ['Mina']],
  ]),
  extraExercise('Check if a book title exists', 'hasBookTitle', 'books, title', 'Use some to check whether a book has the matching title.', [
    [[[{ title: 'HTML' }, { title: 'CSS' }], 'CSS'], true], [[[{ title: 'JavaScript' }], 'Python'], false],
  ]),
  extraExercise('Find the most expensive price', 'highestItemPrice', 'items', 'Use reduce to return the highest price. The array has at least one item.', [
    [[[{ price: 5 }, { price: 12 }, { price: 8 }]], 12], [[[{ price: 30 }, { price: 20 }]], 30],
  ]),

  extraExercise('Join sentence words', 'joinSentenceWords', 'words', 'Join words with one space between them.', [
    [[['Learning', 'is', 'fun']], 'Learning is fun'], [[['Write', 'code']], 'Write code'],
  ]),
  extraExercise('Count words in a sentence', 'countSentenceWords', 'sentence', 'Split sentence at spaces and return the number of words.', [
    [['JavaScript is fun'], 3], [['Hello'], 1],
  ]),
  extraExercise('Make words lowercase', 'lowercaseWords', 'words', 'Use map to make every word lowercase.', [
    [[['HELLO', 'Code']], ['hello', 'code']], [[['HTML']], ['html']],
  ]),
  extraExercise('Remove a word from a sentence', 'removeWordFromSentence', 'sentence, word', 'Remove the first matching word from sentence and leave single spaces between the remaining words.', [
    [['learn code today', 'code'], 'learn today'], [['hello world', 'hello'], 'world'],
  ]),
  extraExercise('Get the first word', 'getFirstWord', 'sentence', 'Return the first word from a sentence.', [
    [['Learn JavaScript today'], 'Learn'], [['Hello world'], 'Hello'],
  ]),
  extraExercise('Make initials from words', 'makeInitials', 'words', 'Use map to return the first letter of each word joined with periods.', [
    [[['Ava', 'Shah']], 'A.S.'], [[['Sam', 'Lee', 'Patel']], 'S.L.P.'],
  ]),
  extraExercise('Check if text contains a digit', 'containsDigit', 'text', 'Return true when text contains at least one digit from 0 to 9.', [
    [['room7'], true], [['room'], false],
  ]),
  extraExercise('Capitalize the first letter', 'capitalizeFirst', 'text', 'Return text with its first character uppercase and the rest unchanged.', [
    [['hello'], 'Hello'], [['codePath'], 'CodePath'],
  ]),
  extraExercise('Get a file extension', 'fileExtension', 'fileName', 'Return the text after the last period in fileName.', [
    [['index.html'], 'html'], [['app.test.js'], 'js'],
  ]),
  extraExercise('Join tags with a space', 'joinTags', 'tags', 'Join tags with a single space between them.', [
    [[['html', 'css', 'js']], 'html css js'], [[['practice']], 'practice'],
  ]),

  extraExercise('Find a matching word', 'findMatchingWord', 'words, target', 'Use find to return the matching word, or undefined.', [
    [[['code', 'learn'], 'learn'], 'learn'], [[['html', 'css'], 'js'], undefined],
  ]),
  extraExercise('Find the position of a long word', 'indexOfLongWord', 'words', 'Use findIndex to return the first index of a word with 6 or more letters.', [
    [[['cat', 'school', 'garden']], 1], [[['hi', 'sun']], -1],
  ]),
  extraExercise('Check whether any score passed', 'anyPassingScore', 'scores', 'Use some to check whether a score is at least 60.', [
    [[[20, 60]], true], [[[30, 59]], false],
  ]),
  extraExercise('Check whether every number is positive', 'everyNumberPositive', 'numbers', 'Use every to check that all numbers are greater than zero.', [
    [[[1, 2, 3]], true], [[[1, 0, 2]], false],
  ]),
  extraExercise('Count a target in an array', 'countTargetInArray', 'items, target', 'Use filter to count how many items equal target.', [
    [[[1, 2, 1, 3, 1], 1], 3], [[['a', 'b', 'a'], 'b'], 1],
  ]),
  extraExercise('Find a number position', 'findNumberPosition', 'numbers, target', 'Use indexOf to return the position of target.', [
    [[[4, 8, 12], 8], 1], [[[1, 2], 5], -1],
  ]),
  extraExercise('Get the first matching score', 'firstPassingScore', 'scores', 'Use find to return the first score of at least 60, or undefined.', [
    [[[20, 70, 90]], 70], [[[10, 50]], undefined],
  ]),
  extraExercise('Check if every word is non-empty', 'allWordsPresent', 'words', 'Use every to check that each word has at least one character.', [
    [[['hi', 'code']], true], [[['hi', '']], false],
  ]),
  extraExercise('Find a word starting with s', 'findSWord', 'words', 'Use find to return the first word starting with lowercase s, or undefined.', [
    [[['apple', 'sun', 'star']], 'sun'], [[['apple', 'berry']], undefined],
  ]),
  extraExercise('Check if a list has an empty value', 'hasEmptyValue', 'values', 'Use includes to check whether values contains an empty string.', [
    [[['hi', '', 'code']], true], [[['hello', 'world']], false],
  ]),

  extraExercise('Read a city from an address', 'getAddressCity', 'person', 'Return the city property inside person.address.', [
    [[{ address: { city: 'Pune' } }], 'Pune'], [[{ address: { city: 'Delhi' } }], 'Delhi'],
  ]),
  extraExercise('Read the first score', 'getFirstGameScore', 'player', 'Return the first number from player.scores.', [
    [[{ scores: [8, 10] }], 8], [[{ scores: [4] }], 4],
  ]),
  extraExercise('Count a player’s scores', 'countPlayerScores', 'player', 'Return the number of items in player.scores.', [
    [[{ scores: [8, 10, 6] }], 3], [[{ scores: [] }], 0],
  ]),
  extraExercise('Get the first task title', 'firstTaskTitle', 'board', 'Return the title of the first task in board.tasks.', [
    [[{ tasks: [{ title: 'Read' }, { title: 'Practice' }] }], 'Read'], [[{ tasks: [{ title: 'Build' }] }], 'Build'],
  ]),
  extraExercise('Count completed items in a list', 'completedItemCount', 'list', 'Count the items in list.items whose done property is true.', [
    [[{ items: [{ done: true }, { done: false }, { done: true }] }], 2], [[{ items: [{ done: false }] }], 0],
  ]),
  extraExercise('Make a city and country label', 'cityCountryLabel', 'place', 'Return "{city}, {country}" using place.address.', [
    [[{ address: { city: 'Pune', country: 'India' } }], 'Pune, India'], [[{ address: { city: 'Delhi', country: 'India' } }], 'Delhi, India'],
  ]),
  extraExercise('Get names from a classroom', 'classroomNames', 'classroom', 'Return an array of names from classroom.students.', [
    [[{ students: [{ name: 'Ava' }, { name: 'Sam' }] }], ['Ava', 'Sam']], [[{ students: [{ name: 'Mina' }] }], ['Mina']],
  ]),
  extraExercise('Find a matching setting', 'findSettingValue', 'settings, key', 'Return settings[key].value.', [
    [[{ theme: { value: 'dark' }, size: { value: 'large' } }, 'theme'], 'dark'], [[{ language: { value: 'en' } }, 'language'], 'en'],
  ]),
  extraExercise('Count books in a shelf', 'shelfBookCount', 'shelf', 'Return the number of books in shelf.books.', [
    [[{ books: [{ title: 'HTML' }, { title: 'CSS' }] }], 2], [[{ books: [] }], 0],
  ]),
  extraExercise('Make a player summary', 'playerSummary', 'player', 'Return "{name} has {score} points." using player properties.', [
    [[{ name: 'Ava', score: 10 }], 'Ava has 10 points.'], [[{ name: 'Sam', score: 4 }], 'Sam has 4 points.'],
  ]),

  extraExercise('Make a shopping list total', 'shoppingListTotal', 'items', 'Add the price of every shopping item and return the total.', [
    [[[{ price: 10 }, { price: 5 }]], 15], [[[{ price: 4 }, { price: 6 }, { price: 2 }]], 12],
  ]),
  extraExercise('Return names of passing students', 'passingStudentNames', 'students', 'Return names of students whose score is at least 60.', [
    [[[{ name: 'Ava', score: 80 }, { name: 'Sam', score: 40 }]], ['Ava']], [[[{ name: 'Mina', score: 60 }]], ['Mina']],
  ]),
  extraExercise('Make a welcome for active users', 'activeWelcomeMessages', 'users', 'Return "Welcome, {name}!" for users whose active property is true.', [
    [[[{ name: 'Ava', active: true }, { name: 'Sam', active: false }]], ['Welcome, Ava!']],
    [[[{ name: 'Mina', active: true }]], ['Welcome, Mina!']],
  ]),
  extraExercise('Count affordable products', 'affordableProductCount', 'products, limit', 'Count products whose price is less than limit.', [
    [[[{ price: 5 }, { price: 12 }, { price: 8 }], 10], 2], [[[{ price: 20 }], 10], 0],
  ]),
  extraExercise('Make a numbered list', 'numberedList', 'items', 'Return a new array with each item prefixed by its 1-based position and a period.', [
    [[['Read', 'Practice']], ['1. Read', '2. Practice']], [[['Build']], ['1. Build']],
  ]),
  extraExercise('Get names of available books', 'availableBookNames', 'books', 'Return the names of books whose available property is true.', [
    [[[{ name: 'HTML', available: true }, { name: 'CSS', available: false }]], ['HTML']],
    [[[{ name: 'JavaScript', available: true }]], ['JavaScript']],
  ]),
  extraExercise('Calculate a team score', 'teamScore', 'players', 'Add the score of every player and return the total.', [
    [[[{ score: 4 }, { score: 6 }]], 10], [[[{ score: 3 }, { score: 2 }, { score: 5 }]], 10],
  ]),
  extraExercise('Make short names uppercase', 'uppercaseShortNames', 'names', 'Return uppercase versions of names with fewer than 5 characters.', [
    [[['Ava', 'Deepak', 'Sam']], ['AVA', 'SAM']], [[['Mina', 'Lee']], ['LEE']],
  ]),
  extraExercise('Find the first task to do', 'firstIncompleteTask', 'tasks', 'Return the first task whose done property is false, or undefined.', [
    [[[{ title: 'Read', done: true }, { title: 'Practice', done: false }]], { title: 'Practice', done: false }],
    [[[{ title: 'Done', done: true }]], undefined],
  ]),
  extraExercise('Create a simple receipt', 'simpleReceipt', 'items', 'Return "Items: {count}, total: {total}" for an array of items with price properties.', [
    [[[{ price: 5 }, { price: 10 }]], 'Items: 2, total: 15'], [[[{ price: 3 }]], 'Items: 1, total: 3'],
  ]),
]

definitions.push(...additionalDefinitions)

if (definitions.length !== 250) {
  throw new Error(`Expected 250 JavaScript exercises, found ${definitions.length}.`)
}

export const javascriptExercises: JavaScriptExercise[] = definitions.map(
  ([title, functionName, parameters, prompt, tests, outputMode = 'return'], index) => {
    const questionNumber = index + 1
    const topic = getJavaScriptTopic(questionNumber)
    if (!topic) throw new Error(`No JavaScript topic is configured for question ${questionNumber}.`)

    const id = `js-${String(questionNumber).padStart(3, '0')}-${functionName}`
    return {
      id,
      questionNumber,
      topic: topic.title,
      outputMode,
      difficulty: questionNumber > 80 ? 'Medium' : 'Easy',
      title,
      functionName,
      prompt,
      starterCode: `function ${functionName}(${parameters}) {\n  // Write your solution here\n}`,
      tests: tests.map((testDefinition, testIndex) => {
        const { input, expected } = normalizeTest(testDefinition)
        return {
          id: `${id}-example-${testIndex + 1}`,
          input,
          expected,
        }
      }),
    }
  }
)

if (new Set(javascriptExercises.map(({ id }) => id)).size !== javascriptExercises.length) {
  throw new Error('JavaScript exercise IDs must be unique.')
}

function normalizeTest(testDefinition: TestDefinition): { input: unknown[]; expected: unknown } {
  if (testDefinition.length !== 2 || !Array.isArray(testDefinition[0])) {
    throw new Error('Each JavaScript example must contain an input array and an expected value.')
  }
  return { input: testDefinition[0], expected: testDefinition[1] }
}
