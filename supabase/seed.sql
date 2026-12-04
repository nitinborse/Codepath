insert into public.courses (id, slug, title, description, difficulty, sort_order, is_published)
values
  ('10000000-0000-4000-8000-000000000001', 'javascript-foundations', 'JavaScript Foundations', 'Build a reliable foundation in values, functions, arrays, and problem-solving habits.', 'beginner', 1, true),
  ('10000000-0000-4000-8000-000000000002', 'searching-and-sorting', 'Searching and Sorting', 'Learn to search and order data by understanding the steps and trade-offs behind each algorithm.', 'beginner', 2, true),
  ('10000000-0000-4000-8000-000000000003', 'core-data-structures', 'Core Data Structures', 'Use arrays and stacks to organize information and model useful operations.', 'beginner', 3, true)
on conflict (id) do nothing;

insert into public.course_modules (id, course_id, slug, title, description, sort_order)
values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'language-basics', 'Language basics', 'Understand values, functions, and iteration.', 1),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', 'searching', 'Searching', 'Compare sequential and divide-and-conquer search.', 1),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000002', 'sorting', 'Sorting', 'Build intuition for comparison-based sorting.', 2),
  ('20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000003', 'linear-structures', 'Linear structures', 'Learn how arrays and stacks store ordered data.', 1)
on conflict (id) do nothing;

insert into public.lessons (id, module_id, slug, title, summary, sort_order, estimated_minutes, xp_reward, is_published)
values
  ('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'values-and-variables', 'Values and Variables', 'Name values clearly and choose the right primitive types.', 1, 8, 10, true),
  ('30000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000001', 'functions', 'Functions as Building Blocks', 'Turn a repeated idea into a function with inputs and a return value.', 2, 10, 10, true),
  ('30000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000001', 'arrays-and-loops', 'Arrays and Loops', 'Visit each array element predictably and track the loop state.', 3, 10, 10, true),
  ('30000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000002', 'linear-search', 'Linear Search', 'Scan a collection from left to right and stop when the target is found.', 1, 8, 15, true),
  ('30000000-0000-4000-8000-000000000005', '20000000-0000-4000-8000-000000000002', 'binary-search', 'Binary Search', 'Use sorted data to discard half of the remaining search space each step.', 2, 15, 25, true),
  ('30000000-0000-4000-8000-000000000006', '20000000-0000-4000-8000-000000000003', 'bubble-sort', 'Bubble Sort', 'Use adjacent comparisons to move larger values toward the end.', 1, 12, 15, true),
  ('30000000-0000-4000-8000-000000000007', '20000000-0000-4000-8000-000000000004', 'stacks', 'Stacks and the Call Stack', 'Model last-in, first-out behavior and connect it to function calls.', 1, 12, 15, true)
on conflict (id) do nothing;

insert into public.lesson_content (lesson_id, content_markdown, code_examples)
values
  (
    '30000000-0000-4000-8000-000000000001',
    $content$## Values describe data

JavaScript values include strings, numbers, booleans, `null`, and `undefined`. A variable gives a value a name so later code can use it.

Prefer `const` when a binding will not be reassigned. Use `let` when reassignment is part of the algorithm. Avoid `var` in new code because its function-scoped behavior can make control flow harder to follow.

```js
const learner = 'Ari'
let completedLessons = 0
completedLessons += 1
```

### Check your understanding

If a value should remain attached to the same variable name, use `const`. The value itself may still be mutable when it is an object or array.$content$,
    '[{"label":"Bindings","language":"javascript","code":"const learner = ''Ari''\nlet completedLessons = 0\ncompletedLessons += 1"}]'::jsonb
  ),
  (
    '30000000-0000-4000-8000-000000000002',
    $content$## Inputs, work, and outputs

A function can accept parameters, perform work, and return a result. Keeping one clear responsibility per function makes it easier to reason about and test.

```js
function double(value) {
  return value * 2
}

double(4) // 8
```

`return` ends the current function call. If no value is returned, JavaScript returns `undefined`.

### Practice

Write a function that accepts a number and returns its absolute value without changing the input.$content$,
    '[{"label":"A pure function","language":"javascript","code":"function double(value) {\n  return value * 2\n}"}]'::jsonb
  ),
  (
    '30000000-0000-4000-8000-000000000003',
    $content$## Iterate deliberately

An array stores an ordered sequence. A `for` loop gives direct control over the index; the first index is `0`, and the last valid index is `length - 1`.

```js
const scores = [8, 5, 9]
let total = 0

for (let index = 0; index < scores.length; index += 1) {
  total += scores[index]
}
```

Before writing a loop, identify its starting state, continuation condition, and update. This prevents off-by-one errors and makes progress visible.$content$,
    '[{"label":"Sum an array","language":"javascript","code":"const scores = [8, 5, 9]\nlet total = 0\nfor (let index = 0; index < scores.length; index += 1) {\n  total += scores[index]\n}"}]'::jsonb
  ),
  (
    '30000000-0000-4000-8000-000000000004',
    $content$## Scan one element at a time

Linear search checks each element in order. It works on sorted and unsorted arrays and can stop as soon as it finds a match.

Keep the current index visible: after checking index `i`, the next candidate is `i + 1`. If the loop ends, no element matched.

```js
function linearSearch(values, target) {
  for (let index = 0; index < values.length; index += 1) {
    if (values[index] === target) return index
  }
  return -1
}
```

For `n` values, worst-case time is O(n) and extra space is O(1).$content$,
    '[{"label":"Linear search","language":"javascript","code":"function linearSearch(values, target) {\n  for (let index = 0; index < values.length; index += 1) {\n    if (values[index] === target) return index\n  }\n  return -1\n}"}]'::jsonb
  ),
  (
    '30000000-0000-4000-8000-000000000005',
    $content$## Halve a sorted search range

Binary search requires a sorted array. Keep an inclusive range from `low` through `high`. Inspect its midpoint:

1. If the midpoint contains the target, return its index.
2. If the target is smaller, continue in the left half.
3. If the target is larger, continue in the right half.
4. If `low` passes `high`, the target is absent.

```js
function binarySearch(values, target) {
  let low = 0
  let high = values.length - 1

  while (low <= high) {
    const middle = Math.floor(low + (high - low) / 2)
    if (values[middle] === target) return middle
    if (values[middle] < target) low = middle + 1
    else high = middle - 1
  }
  return -1
}
```

Each comparison discards about half the remaining values, giving O(log n) time and O(1) extra space. The midpoint formula avoids adding two potentially large indices directly.$content$,
    '[{"label":"Binary search","language":"javascript","code":"function binarySearch(values, target) {\n  let low = 0\n  let high = values.length - 1\n  while (low <= high) {\n    const middle = Math.floor(low + (high - low) / 2)\n    if (values[middle] === target) return middle\n    if (values[middle] < target) low = middle + 1\n    else high = middle - 1\n  }\n  return -1\n}"}]'::jsonb
  ),
  (
    '30000000-0000-4000-8000-000000000006',
    $content$## Compare neighbors

Bubble sort repeatedly compares adjacent values and swaps them when they are out of order. After one full pass, the largest remaining value is at the end.

An implementation can stop early when a pass performs no swaps. The algorithm is useful for learning comparisons and swaps, although it is not efficient for large inputs.

Worst-case time is O(n²); extra space is O(1).$content$,
    '[{"label":"Adjacent comparison","language":"javascript","code":"if (values[index] > values[index + 1]) {\n  const temporary = values[index]\n  values[index] = values[index + 1]\n  values[index + 1] = temporary\n}"}]'::jsonb
  ),
  (
    '30000000-0000-4000-8000-000000000007',
    $content$## Last in, first out

A stack supports adding an item to the top (`push`) and removing the top item (`pop`). The most recently added item is removed first.

Function calls use a call stack: each call records where execution should return and its local state. Recursive functions add another frame for each active call.

```js
const stack = []
stack.push('first')
stack.push('second')
stack.pop() // 'second'
```

An empty stack has no top element, so check its length before reading or removing a value.$content$,
    '[{"label":"Stack operations","language":"javascript","code":"const stack = []\nstack.push(''first'')\nstack.push(''second'')\nconst lastAdded = stack.pop()"}]'::jsonb
  )
on conflict (lesson_id) do nothing;

insert into public.algorithms (id, title, category, description, pseudocode, time_complexity, space_complexity)
values
  ('linear-search', 'Linear Search', 'searching', 'Check each array element until the target is found or the array ends.', 'for each index from 0 to n - 1:\n  compare values[index] with target\n  if equal, return index\nreturn -1', 'O(n)', 'O(1)'),
  ('binary-search', 'Binary Search', 'searching', 'Repeatedly halve the remaining range of a sorted array.', 'low = 0; high = n - 1\nwhile low <= high:\n  middle = floor(low + (high - low) / 2)\n  if values[middle] == target: return middle\n  if values[middle] < target: low = middle + 1\n  else: high = middle - 1\nreturn -1', 'O(log n)', 'O(1)'),
  ('bubble-sort', 'Bubble Sort', 'sorting', 'Swap out-of-order neighbors until a full pass makes no swaps.', 'repeat until no swaps:\n  for each adjacent pair:\n    if left value > right value: swap', 'O(n^2)', 'O(1)')
on conflict (id) do nothing;

insert into public.lesson_algorithms (lesson_id, algorithm_id, sort_order)
values
  ('30000000-0000-4000-8000-000000000004', 'linear-search', 1),
  ('30000000-0000-4000-8000-000000000005', 'binary-search', 1),
  ('30000000-0000-4000-8000-000000000006', 'bubble-sort', 1)
on conflict do nothing;

insert into public.learning_paths (id, slug, title, description, is_published, sort_order)
values (
  '40000000-0000-4000-8000-000000000001',
  'javascript-to-problem-solving',
  'JavaScript to Problem Solving',
  'Move from core JavaScript skills to practical search, sort, and data-structure techniques.',
  true,
  1
)
on conflict (id) do nothing;

insert into public.learning_path_courses (path_id, course_id, sort_order)
values
  ('40000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 1),
  ('40000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', 2),
  ('40000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000003', 3)
on conflict do nothing;

insert into public.problems (
  id, slug, title, description_markdown, difficulty, function_name, starter_code, xp_reward, is_published
)
values
  (
    '50000000-0000-4000-8000-000000000001',
    'binary-search-index',
    'Find a Value with Binary Search',
    'Write `binarySearch(values, target)` for a sorted array of unique integers. Return the target index, or `-1` when it is absent. Aim for O(log n) time and O(1) extra space.',
    'medium',
    'binarySearch',
    $code$function binarySearch(values, target) {
  // Return the index of target, or -1 when it is absent.
}
$code$,
    25,
    true
  ),
  (
    '50000000-0000-4000-8000-000000000002',
    'array-maximum',
    'Find the Largest Number',
    'Write `findMaximum(values)` for a non-empty array of numbers. Return its largest value. Do not sort the array.',
    'easy',
    'findMaximum',
    $code$function findMaximum(values) {
  // Return the largest number without sorting the input.
}
$code$,
    15,
    true
  )
on conflict (id) do nothing;

insert into public.problem_test_cases (id, problem_id, input, expected_output, is_hidden, sort_order)
values
  ('60000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', '[[-4, 0, 3, 8, 12], 8]'::jsonb, '3'::jsonb, false, 1),
  ('60000000-0000-4000-8000-000000000002', '50000000-0000-4000-8000-000000000001', '[[2, 5, 9], 4]'::jsonb, '-1'::jsonb, false, 2),
  ('60000000-0000-4000-8000-000000000003', '50000000-0000-4000-8000-000000000001', '[[], 10]'::jsonb, '-1'::jsonb, true, 3),
  ('60000000-0000-4000-8000-000000000004', '50000000-0000-4000-8000-000000000001', '[[1], 1]'::jsonb, '0'::jsonb, true, 4),
  ('60000000-0000-4000-8000-000000000005', '50000000-0000-4000-8000-000000000001', '[[-10, -5, 0, 5, 10, 15], -10]'::jsonb, '0'::jsonb, true, 5),
  ('60000000-0000-4000-8000-000000000006', '50000000-0000-4000-8000-000000000002', '[[3, 9, 2, 7]]'::jsonb, '9'::jsonb, false, 1),
  ('60000000-0000-4000-8000-000000000007', '50000000-0000-4000-8000-000000000002', '[[-8, -3, -11]]'::jsonb, '-3'::jsonb, true, 2),
  ('60000000-0000-4000-8000-000000000008', '50000000-0000-4000-8000-000000000002', '[[4]]'::jsonb, '4'::jsonb, true, 3)
on conflict do nothing;
