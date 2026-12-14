/* Lesson content. Tables: employees, departments, projects (see engine.js).
   visual: null | 'join:<type>' | 'group' | 'pipeline'. Row-by-row filtering shows up automatically for any WHERE. */

export const GROUPS = [
  { id: 'basics', name: 'Reading data', icon: '🔍' },
  { id: 'filter', name: 'Filtering rows', icon: '🎯' },
  { id: 'sum', name: 'Summaries', icon: '🧮' },
  { id: 'join', name: 'Joins', icon: '🔗' },
  { id: 'sub', name: 'Subqueries', icon: '🪆' },
  { id: 'write', name: 'Changing data', icon: '✏️' },
];

const ALL = 'SELECT * FROM employees ORDER BY id';

export const LESSONS = [
  /* ---------- READING ---------- */
  {
    id: 'select', group: 'basics', icon: '📋', title: 'SELECT & FROM', line: 'Ask the database to show you data.',
    analogy: 'A table is a spreadsheet. **FROM** says which sheet to open. **SELECT** says which columns to look at.',
    syntax: 'SELECT column1, column2\nFROM table_name;',
    points: ['`*` means “every column”.', 'Separate several columns with commas.', 'You can calculate: `salary * 12` gives a yearly figure.', 'End with a semicolon `;` (good habit).'],
    examples: [
      { label: 'Everything', sql: 'SELECT * FROM employees;', note: 'All columns, all rows.' },
      { label: 'Two columns', sql: 'SELECT name, salary FROM employees;', note: 'Only the columns you name.' },
      { label: 'Calculated', sql: 'SELECT name, salary * 12 AS yearly FROM employees;', note: '`AS` gives the new column a friendly name.' },
    ],
    try: 'SELECT * FROM employees;',
    challenges: [
      { q: 'Show only the name and city of every employee.', hint: 'SELECT col1, col2 FROM table', solution: 'SELECT name, city FROM employees;' },
      { q: 'Show the title and budget of every project.', hint: 'The table is called projects.', solution: 'SELECT title, budget FROM projects;' },
    ],
  },
  {
    id: 'order', group: 'basics', icon: '↕️', title: 'ORDER BY & LIMIT', line: 'Sort the answer and keep only the top few.',
    analogy: 'Like sorting a leaderboard (**ORDER BY**) and then reading just the top 3 (**LIMIT**).',
    syntax: 'SELECT columns\nFROM table_name\nORDER BY column ASC | DESC\nLIMIT number;',
    points: ['`ASC` = smallest first (default). `DESC` = biggest first.', 'Sort by several columns: `ORDER BY city, salary DESC`.', '`LIMIT 3` returns at most 3 rows.', '`LIMIT 3 OFFSET 3` skips 3 rows first (for pages).'],
    examples: [
      { label: 'Lowest paid first', sql: 'SELECT name, salary FROM employees ORDER BY salary;', note: 'Ascending by default.' },
      { label: 'Top 3 earners', sql: 'SELECT name, salary FROM employees ORDER BY salary DESC LIMIT 3;', note: 'Sort first, then cut.' },
      { label: 'City, then pay', sql: 'SELECT city, name, salary FROM employees ORDER BY city, salary DESC;', note: 'Ties in city are sorted by salary.' },
    ],
    try: 'SELECT name, salary FROM employees ORDER BY salary DESC LIMIT 3;',
    challenges: [
      { q: 'Show the 3 highest-paid employees (all columns), highest first.', hint: 'ORDER BY salary DESC, then LIMIT 3.', solution: 'SELECT * FROM employees ORDER BY salary DESC LIMIT 3;', ordered: true },
      { q: 'Show the name and age of the 2 youngest employees, youngest first.', hint: 'Youngest = smallest age = ASC.', solution: 'SELECT name, age FROM employees ORDER BY age LIMIT 2;', ordered: true },
    ],
  },
  {
    id: 'distinct', group: 'basics', icon: '✨', title: 'DISTINCT & AS', line: 'Remove duplicates and rename columns.',
    analogy: '**DISTINCT** is “list each value once”. **AS** is a nickname tag.',
    syntax: 'SELECT DISTINCT column\nFROM table_name;\n\nSELECT column AS nickname\nFROM table_name;',
    points: ['Without DISTINCT, a city shared by 3 people appears 3 times.', 'DISTINCT works on the whole combination of selected columns.', 'AS only renames in the output; the table is unchanged.'],
    examples: [
      { label: 'Repeats', sql: 'SELECT city FROM employees;', note: 'Cities repeat.' },
      { label: 'Unique cities', sql: 'SELECT DISTINCT city FROM employees;', note: 'Each city once.' },
      { label: 'Nicknames', sql: 'SELECT name AS person, salary AS pay FROM employees;', note: 'Look at the column headers.' },
    ],
    try: 'SELECT DISTINCT city FROM employees;',
    challenges: [
      { q: 'List each city that employees live in, once.', hint: 'SELECT DISTINCT ...', solution: 'SELECT DISTINCT city FROM employees;' },
      { q: 'List the different hire years once each, in order from oldest to newest.', hint: 'DISTINCT plus ORDER BY.', solution: 'SELECT DISTINCT hire_year FROM employees ORDER BY hire_year;', ordered: true },
    ],
  },

  /* ---------- FILTERING ---------- */
  {
    id: 'where', group: 'filter', icon: '🎯', title: 'WHERE', line: 'Keep only the rows that pass a test.',
    analogy: 'A bouncer at the door checks **every row** against a rule. Pass = shown. Fail = dropped. Watch it happen below.',
    syntax: 'SELECT columns\nFROM table_name\nWHERE condition;',
    points: ['Comparisons: `=`  `<>` (not equal)  `>`  `>=`  `<`  `<=`.', 'Text goes in single quotes: `\'Pune\'`. Numbers don’t.', 'WHERE runs **before** SELECT, on one row at a time.', 'The row-by-row panel under the results shows each verdict.'],
    examples: [
      { label: 'Big salaries', sql: 'SELECT * FROM employees WHERE salary > 100000;', note: 'Number comparison.' },
      { label: 'One city', sql: "SELECT name, city FROM employees WHERE city = 'Pune';", note: 'Text uses quotes.' },
      { label: 'Not equal', sql: "SELECT name, city FROM employees WHERE city <> 'Mumbai';", note: 'Everyone except Mumbai.' },
    ],
    try: 'SELECT * FROM employees WHERE salary > 100000;',
    challenges: [
      { q: 'Find all employees who live in Delhi.', hint: "WHERE city = 'Delhi'", solution: "SELECT * FROM employees WHERE city = 'Delhi';" },
      { q: 'Find employees earning at least 100000.', hint: '“at least” means greater than or equal.', solution: 'SELECT * FROM employees WHERE salary >= 100000;' },
    ],
  },
  {
    id: 'andor', group: 'filter', icon: '⚖️', title: 'AND, OR, NOT', line: 'Combine several tests.',
    analogy: '**AND**: both must pass (strict). **OR**: either may pass (generous). **NOT**: flip the answer.',
    syntax: "WHERE condition1 AND condition2\nWHERE condition1 OR condition2\nWHERE NOT condition",
    points: ['AND is evaluated before OR. Use **brackets** to be clear: `A AND (B OR C)`.', 'More AND = fewer rows. More OR = more rows.'],
    examples: [
      { label: 'AND', sql: "SELECT * FROM employees WHERE city = 'Bengaluru' AND salary > 100000;", note: 'Both must be true.' },
      { label: 'OR', sql: "SELECT * FROM employees WHERE city = 'Pune' OR city = 'Delhi';", note: 'Either one is enough.' },
      { label: 'NOT', sql: "SELECT * FROM employees WHERE NOT city = 'Mumbai';", note: 'Everything except Mumbai.' },
      { label: 'Brackets', sql: "SELECT * FROM employees WHERE (city = 'Pune' OR city = 'Delhi') AND salary > 80000;", note: 'Brackets decide the grouping.' },
    ],
    try: "SELECT * FROM employees WHERE city = 'Bengaluru' AND salary > 100000;",
    challenges: [
      { q: 'Find employees in Bengaluru who earn more than 100000.', hint: 'Two tests joined by AND.', solution: "SELECT * FROM employees WHERE city = 'Bengaluru' AND salary > 100000;" },
      { q: 'Find employees younger than 26 OR hired in 2024.', hint: 'Two tests joined by OR.', solution: 'SELECT * FROM employees WHERE age < 26 OR hire_year = 2024;' },
    ],
  },
  {
    id: 'inbetween', group: 'filter', icon: '📏', title: 'IN & BETWEEN', line: 'Shortcuts for lists and ranges.',
    analogy: '**IN** = “is on this guest list”. **BETWEEN** = “is inside this range, ends included”.',
    syntax: "WHERE column IN (value1, value2, ...)\nWHERE column BETWEEN low AND high",
    points: ['`IN (…)` replaces many ORs.', 'BETWEEN includes both ends: `BETWEEN 2018 AND 2020` includes 2018 and 2020.', 'Flip them with `NOT IN`, `NOT BETWEEN`.'],
    examples: [
      { label: 'IN list', sql: "SELECT name, city FROM employees WHERE city IN ('Pune', 'Delhi');", note: 'Same as city = Pune OR city = Delhi.' },
      { label: 'BETWEEN', sql: 'SELECT name, hire_year FROM employees WHERE hire_year BETWEEN 2018 AND 2020;', note: 'Ends included.' },
      { label: 'NOT IN', sql: "SELECT name, city FROM employees WHERE city NOT IN ('Mumbai');", note: 'Everyone not on the list.' },
    ],
    try: "SELECT name, city FROM employees WHERE city IN ('Pune', 'Delhi');",
    challenges: [
      { q: 'Find employees hired between 2018 and 2021 (inclusive).', hint: 'hire_year BETWEEN … AND …', solution: 'SELECT * FROM employees WHERE hire_year BETWEEN 2018 AND 2021;' },
      { q: 'Find employees in department 1 or 3 using IN.', hint: 'dept_id IN (1, 3)', solution: 'SELECT * FROM employees WHERE dept_id IN (1, 3);' },
    ],
  },
  {
    id: 'like', group: 'filter', icon: '🔤', title: 'LIKE', line: 'Search text by pattern.',
    analogy: 'A search box with wildcards. `%` means “anything, any length”. `_` means “exactly one character”.',
    syntax: "WHERE column LIKE 'pattern'",
    points: ["`'A%'` starts with A.  `'%a'` ends with a.  `'%ra%'` contains “ra”.", "`'_a%'` has “a” as the 2nd letter.", 'LIKE ignores upper/lower case for normal letters.'],
    examples: [
      { label: 'Starts with', sql: "SELECT name FROM employees WHERE name LIKE 'A%';", note: 'Asha, Arjun.' },
      { label: 'Ends with', sql: "SELECT name FROM employees WHERE name LIKE '%a';", note: 'Names ending in “a”.' },
      { label: 'Contains', sql: "SELECT name FROM employees WHERE name LIKE '%ra%';", note: 'Contains “ra” anywhere.' },
      { label: '2nd letter', sql: "SELECT name FROM employees WHERE name LIKE '_a%';", note: 'One character, then “a”.' },
    ],
    try: "SELECT name FROM employees WHERE name LIKE 'A%';",
    challenges: [
      { q: 'Find employees whose name ends with the letter “a”.', hint: "LIKE '%a'", solution: "SELECT * FROM employees WHERE name LIKE '%a';" },
      { q: 'Find projects whose title contains the word “App”.', hint: "LIKE '%App%' on projects.title", solution: "SELECT * FROM projects WHERE title LIKE '%App%';" },
    ],
  },
  {
    id: 'null', group: 'filter', icon: '🕳️', title: 'NULL (missing values)', line: 'Find rows where a value is unknown.',
    analogy: 'NULL is an **empty box**, not zero and not blank text. “Is an empty box equal to an empty box?” Nobody knows, so `= NULL` never works. Use **IS NULL**.',
    syntax: 'WHERE column IS NULL\nWHERE column IS NOT NULL',
    points: ['`dept_id = NULL` returns **nothing**. Always `IS NULL`.', 'A WHERE test that comes out unknown (NULL) drops the row. The panel marks it “unknown”.', 'COUNT(column) skips NULLs; COUNT(*) counts rows.'],
    examples: [
      { label: 'No department', sql: 'SELECT name, dept_id FROM employees WHERE dept_id IS NULL;', note: 'Zara has no department yet.' },
      { label: 'The wrong way', sql: 'SELECT name, dept_id FROM employees WHERE dept_id = NULL;', note: 'Returns nothing. See why in the row panel.' },
      { label: 'Has a boss', sql: 'SELECT name, manager_id FROM employees WHERE manager_id IS NOT NULL;', note: 'Everyone but the top bosses.' },
    ],
    try: 'SELECT name, dept_id FROM employees WHERE dept_id IS NULL;',
    challenges: [
      { q: 'Find the employees who have no manager.', hint: 'manager_id IS NULL', solution: 'SELECT * FROM employees WHERE manager_id IS NULL;' },
      { q: 'Find projects that have an owner (emp_id is filled in).', hint: 'IS NOT NULL', solution: 'SELECT * FROM projects WHERE emp_id IS NOT NULL;' },
    ],
  },

  /* ---------- SUMMARIES ---------- */
  {
    id: 'agg', group: 'sum', icon: '🧮', title: 'COUNT, SUM, AVG, MIN, MAX', line: 'Squash many rows into one answer.',
    analogy: 'A calculator that reads a whole column: how many? total? average? smallest? biggest?',
    syntax: 'SELECT COUNT(*), SUM(col), AVG(col), MIN(col), MAX(col)\nFROM table_name\nWHERE condition;',
    points: ['`COUNT(*)` counts rows. `COUNT(col)` counts rows where col is not NULL.', 'WHERE filters first, then the aggregate runs on what is left.', 'Aggregates return **one row** (unless you GROUP BY).', '`ROUND(AVG(salary), 0)` tidies decimals.'],
    examples: [
      { label: 'How many?', sql: 'SELECT COUNT(*) AS people FROM employees;', note: '12 rows.' },
      { label: 'Stats', sql: 'SELECT SUM(salary) AS total, ROUND(AVG(salary)) AS average, MIN(salary) AS lowest, MAX(salary) AS highest FROM employees;', note: 'Four answers, one row.' },
      { label: 'NULL skipped', sql: 'SELECT COUNT(*) AS all_rows, COUNT(dept_id) AS with_dept FROM employees;', note: 'COUNT(dept_id) skips Zara.' },
    ],
    try: 'SELECT COUNT(*) AS people, ROUND(AVG(salary)) AS average FROM employees;',
    challenges: [
      { q: 'What is the total salary paid to department 1 (Engineering)?', hint: 'SUM(salary) with WHERE dept_id = 1', solution: 'SELECT SUM(salary) FROM employees WHERE dept_id = 1;' },
      { q: 'How many employees were hired in 2019 or later?', hint: 'COUNT(*) with WHERE hire_year >= 2019', solution: 'SELECT COUNT(*) FROM employees WHERE hire_year >= 2019;' },
    ],
  },
  {
    id: 'group', group: 'sum', icon: '🗂️', title: 'GROUP BY', line: 'One summary per category.',
    visual: 'group',
    analogy: 'Sort the employees into labelled boxes (one box per city), then run COUNT / AVG **inside each box**.',
    syntax: 'SELECT category, AGG(column)\nFROM table_name\nGROUP BY category;',
    points: ['Every non-aggregate column in SELECT must be in GROUP BY.', 'Rows with the same value land in the same group.', 'NULL forms its own group.', 'Play with the sorter below, then run its query.'],
    examples: [
      { label: 'Count per city', sql: 'SELECT city, COUNT(*) AS people FROM employees GROUP BY city;', note: 'One row per city.' },
      { label: 'Average pay', sql: 'SELECT dept_id, ROUND(AVG(salary)) AS avg_salary FROM employees GROUP BY dept_id;', note: 'NULL dept forms its own group.' },
      { label: 'Two columns', sql: 'SELECT city, hire_year, COUNT(*) AS n FROM employees GROUP BY city, hire_year;', note: 'Groups by the pair.' },
    ],
    try: 'SELECT city, COUNT(*) AS people FROM employees GROUP BY city;',
    challenges: [
      { q: 'Show each city and how many employees live there.', hint: 'GROUP BY city with COUNT(*)', solution: 'SELECT city, COUNT(*) FROM employees GROUP BY city;' },
      { q: 'Show each dept_id with its highest salary.', hint: 'MAX(salary) GROUP BY dept_id', solution: 'SELECT dept_id, MAX(salary) FROM employees GROUP BY dept_id;' },
    ],
  },
  {
    id: 'having', group: 'sum', icon: '🚧', title: 'HAVING', line: 'Filter the groups, not the rows.',
    visual: 'group',
    analogy: 'WHERE checks people **at the door**. HAVING checks the **finished groups** afterwards (“keep only teams with 3+ people”).',
    syntax: 'SELECT category, AGG(column)\nFROM table_name\nWHERE row_condition\nGROUP BY category\nHAVING group_condition;',
    points: ['WHERE can’t use aggregates like COUNT. HAVING can.', 'Order: WHERE → GROUP BY → HAVING.', 'Drag the HAVING slider below to see groups vanish.'],
    examples: [
      { label: 'Big teams', sql: 'SELECT dept_id, COUNT(*) AS people FROM employees GROUP BY dept_id HAVING COUNT(*) >= 3;', note: 'Only groups of 3+.' },
      { label: 'WHERE + HAVING', sql: 'SELECT dept_id, COUNT(*) AS people FROM employees WHERE salary > 70000 GROUP BY dept_id HAVING COUNT(*) >= 2;', note: 'Filter rows first, groups second.' },
      { label: 'Rich cities', sql: 'SELECT city, ROUND(AVG(salary)) AS avg_pay FROM employees GROUP BY city HAVING AVG(salary) > 90000;', note: 'Filter on an average.' },
    ],
    try: 'SELECT dept_id, COUNT(*) AS people FROM employees GROUP BY dept_id HAVING COUNT(*) >= 3;',
    challenges: [
      { q: 'Show cities whose average salary is above 90000 (city and the average).', hint: 'GROUP BY city HAVING AVG(salary) > 90000', solution: 'SELECT city, AVG(salary) FROM employees GROUP BY city HAVING AVG(salary) > 90000;' },
      { q: 'Show hire years in which more than one person was hired (year and count).', hint: 'GROUP BY hire_year HAVING COUNT(*) > 1', solution: 'SELECT hire_year, COUNT(*) FROM employees GROUP BY hire_year HAVING COUNT(*) > 1;' },
    ],
  },
  {
    id: 'order-of-ops', group: 'sum', icon: '🧠', title: 'How SQL thinks (order)', line: 'The secret order clauses really run in.',
    visual: 'pipeline',
    analogy: 'You write SELECT first, but SQL **reads FROM first**. Think of an assembly line: get rows → filter → group → filter groups → pick columns → sort → cut.',
    syntax: '1 FROM / JOIN\n2 WHERE\n3 GROUP BY\n4 HAVING\n5 SELECT\n6 ORDER BY\n7 LIMIT',
    points: ['That’s why WHERE can’t see a nickname made in SELECT.', 'That’s why aggregates need HAVING, not WHERE.', 'Step through the example below and watch rows shrink.'],
    examples: [
      { label: 'Full pipeline', sql: 'SELECT city, COUNT(*) AS people FROM employees WHERE salary > 80000 GROUP BY city HAVING COUNT(*) >= 2 ORDER BY people DESC LIMIT 1;', note: 'Every clause at once.' },
    ],
    try: 'SELECT city, COUNT(*) AS people FROM employees WHERE salary > 80000 GROUP BY city HAVING COUNT(*) >= 2 ORDER BY people DESC LIMIT 1;',
    challenges: [
      { q: 'Show cities with at least 2 employees earning over 80000, with the count, biggest count first.', hint: 'WHERE salary > 80000, GROUP BY city, HAVING COUNT(*) >= 2, ORDER BY the count DESC.', solution: 'SELECT city, COUNT(*) AS n FROM employees WHERE salary > 80000 GROUP BY city HAVING COUNT(*) >= 2 ORDER BY n DESC;', ordered: true },
    ],
  },

  /* ---------- JOINS ---------- */
  {
    id: 'inner', group: 'join', icon: '🤝', title: 'INNER JOIN', line: 'Combine tables. Keep only rows that match.',
    visual: 'join:inner',
    analogy: 'Employees carry a department **number** (`dept_id`). Departments hold the **name**. A join looks up the number to attach the name. INNER = “only people whose number is found”.',
    syntax: 'SELECT a.col, b.col\nFROM table_a a\nINNER JOIN table_b b\n  ON a.key = b.key;',
    points: ['`ON` says how rows match (usually foreign key = primary key).', 'Short names (`e`, `d`) are table aliases, so you can write `e.name` and `d.name`.', 'Unmatched rows on **either** side disappear. Zara (no dept) and Legal (no staff) are missing.', 'JOIN alone means INNER JOIN.'],
    examples: [
      { label: 'People + dept', sql: 'SELECT e.name, d.name AS department FROM employees e INNER JOIN departments d ON e.dept_id = d.id;', note: '11 rows. Zara is gone.' },
      { label: 'Projects + owner', sql: 'SELECT p.title, e.name AS owner FROM projects p INNER JOIN employees e ON p.emp_id = e.id;', note: 'Skunkworks has no owner, so it vanishes.' },
      { label: 'Three tables', sql: 'SELECT p.title, e.name, d.name AS department FROM projects p JOIN employees e ON p.emp_id = e.id JOIN departments d ON e.dept_id = d.id;', note: 'Chain joins one after another.' },
    ],
    try: 'SELECT e.name, d.name AS department FROM employees e INNER JOIN departments d ON e.dept_id = d.id;',
    challenges: [
      { q: 'Show each employee name with their department name (employees without a department are not shown).', hint: 'FROM employees e INNER JOIN departments d ON e.dept_id = d.id', solution: 'SELECT e.name, d.name FROM employees e INNER JOIN departments d ON e.dept_id = d.id;' },
      { q: 'Show each project title with the name of its owner.', hint: 'projects.emp_id = employees.id', solution: 'SELECT p.title, e.name FROM projects p INNER JOIN employees e ON p.emp_id = e.id;' },
    ],
  },
  {
    id: 'left', group: 'join', icon: '⬅️', title: 'LEFT JOIN', line: 'Keep everything from the left table.',
    visual: 'join:left',
    analogy: 'The left table is the **guest list**. Everyone gets in; if there is no match on the right, their right-side columns show **NULL**.',
    syntax: 'SELECT a.col, b.col\nFROM table_a a\nLEFT JOIN table_b b\n  ON a.key = b.key;',
    points: ['“Left” = the table written **before** the word JOIN.', 'Great for “show everyone, even those without …”.', 'Trick: LEFT JOIN + `WHERE right.id IS NULL` finds rows with **no match** (an anti-join).'],
    examples: [
      { label: 'All employees', sql: 'SELECT e.name, d.name AS department FROM employees e LEFT JOIN departments d ON e.dept_id = d.id;', note: 'Zara appears, department NULL.' },
      { label: 'No project', sql: 'SELECT e.name FROM employees e LEFT JOIN projects p ON p.emp_id = e.id WHERE p.id IS NULL;', note: 'Employees who own no project.' },
      { label: 'Count per dept', sql: 'SELECT d.name, COUNT(e.id) AS people FROM departments d LEFT JOIN employees e ON e.dept_id = d.id GROUP BY d.name;', note: 'Legal shows 0 instead of vanishing.' },
    ],
    try: 'SELECT e.name, d.name AS department FROM employees e LEFT JOIN departments d ON e.dept_id = d.id;',
    challenges: [
      { q: 'Show all 12 employees with their department name (NULL if none).', hint: 'employees on the LEFT.', solution: 'SELECT e.name, d.name FROM employees e LEFT JOIN departments d ON e.dept_id = d.id;' },
      { q: 'Find the names of departments that have no employees.', hint: 'departments LEFT JOIN employees, then WHERE e.id IS NULL.', solution: 'SELECT d.name FROM departments d LEFT JOIN employees e ON e.dept_id = d.id WHERE e.id IS NULL;' },
    ],
  },
  {
    id: 'right', group: 'join', icon: '➡️', title: 'RIGHT JOIN', line: 'Keep everything from the right table.',
    visual: 'join:right',
    analogy: 'LEFT JOIN seen in a mirror. The **right** table is now the guest list.',
    syntax: 'SELECT a.col, b.col\nFROM table_a a\nRIGHT JOIN table_b b\n  ON a.key = b.key;',
    points: ['`A RIGHT JOIN B` gives the same rows as `B LEFT JOIN A`.', 'Many people just swap the tables and use LEFT JOIN.', 'Needs a recent SQLite (this page has it).'],
    examples: [
      { label: 'All departments', sql: 'SELECT e.name AS employee, d.name AS department FROM employees e RIGHT JOIN departments d ON e.dept_id = d.id;', note: 'Legal appears with no employee.' },
      { label: 'All projects', sql: 'SELECT p.title, e.name AS owner FROM employees e RIGHT JOIN projects p ON p.emp_id = e.id;', note: 'Skunkworks has no owner.' },
    ],
    try: 'SELECT e.name AS employee, d.name AS department FROM employees e RIGHT JOIN departments d ON e.dept_id = d.id;',
    challenges: [
      { q: 'List every department name with the names of its employees, including departments with none (use RIGHT JOIN from employees).', hint: 'employees e RIGHT JOIN departments d', solution: 'SELECT d.name, e.name FROM employees e RIGHT JOIN departments d ON e.dept_id = d.id;' },
    ],
  },
  {
    id: 'full', group: 'join', icon: '↔️', title: 'FULL OUTER JOIN', line: 'Keep everything from both sides.',
    visual: 'join:full',
    analogy: 'Merge two guest lists. Matched people sit together; unmatched from **either** list still get a seat (with NULL on the other side).',
    syntax: 'SELECT a.col, b.col\nFROM table_a a\nFULL OUTER JOIN table_b b\n  ON a.key = b.key;',
    points: ['= INNER matches + unmatched left + unmatched right.', 'Useful to compare two lists and spot what is missing on each side.'],
    examples: [
      { label: 'Everything', sql: 'SELECT e.name AS employee, d.name AS department FROM employees e FULL OUTER JOIN departments d ON e.dept_id = d.id;', note: 'Zara (no dept) and Legal (no staff) both appear.' },
      { label: 'Only mismatches', sql: 'SELECT e.name AS employee, d.name AS department FROM employees e FULL OUTER JOIN departments d ON e.dept_id = d.id WHERE e.id IS NULL OR d.id IS NULL;', note: 'Rows that failed to match.' },
    ],
    try: 'SELECT e.name AS employee, d.name AS department FROM employees e FULL OUTER JOIN departments d ON e.dept_id = d.id;',
    challenges: [
      { q: 'Show employee name and department name for everyone and every department (FULL OUTER JOIN).', hint: 'employees e FULL OUTER JOIN departments d ON …', solution: 'SELECT e.name, d.name FROM employees e FULL OUTER JOIN departments d ON e.dept_id = d.id;' },
    ],
  },
  {
    id: 'cross', group: 'join', icon: '✖️', title: 'CROSS JOIN', line: 'Every row with every row.',
    visual: 'join:cross',
    analogy: 'A menu: 3 starters × 4 mains = 12 meal combos. No matching rule, just all pairs.',
    syntax: 'SELECT a.col, b.col\nFROM table_a a\nCROSS JOIN table_b b;',
    points: ['Rows = rows(A) × rows(B). It grows fast!', 'No ON clause.', 'Used for combinations (sizes × colours) and calendars.'],
    examples: [
      { label: 'All pairs', sql: 'SELECT d.name AS department, p.title AS project FROM departments d CROSS JOIN projects p;', note: '5 × 7 = 35 rows.' },
      { label: 'Count it', sql: 'SELECT COUNT(*) AS combos FROM departments CROSS JOIN projects;', note: 'Proves the multiplication.' },
    ],
    try: 'SELECT d.name AS department, p.title AS project FROM departments d CROSS JOIN projects p;',
    challenges: [
      { q: 'Show every combination of a department name and a project title.', hint: 'departments d CROSS JOIN projects p', solution: 'SELECT d.name, p.title FROM departments d CROSS JOIN projects p;' },
    ],
  },
  {
    id: 'self', group: 'join', icon: '🪞', title: 'SELF JOIN', line: 'Join a table to itself.',
    visual: 'join:left:self',
    analogy: 'An org chart. `manager_id` points to another **employee**. Treat the same table as two copies: “employee” and “manager”.',
    syntax: 'SELECT e.name, m.name\nFROM employees e\nLEFT JOIN employees m\n  ON e.manager_id = m.id;',
    points: ['You **must** use two different aliases for the same table.', 'LEFT JOIN keeps the top bosses, who have no manager.'],
    examples: [
      { label: 'Who reports to whom', sql: 'SELECT e.name AS employee, m.name AS manager FROM employees e LEFT JOIN employees m ON e.manager_id = m.id;', note: 'Asha and Neha have NULL managers.' },
      { label: 'Team sizes', sql: 'SELECT m.name AS manager, COUNT(*) AS reports FROM employees e JOIN employees m ON e.manager_id = m.id GROUP BY m.name ORDER BY reports DESC;', note: 'Who manages the most people.' },
    ],
    try: 'SELECT e.name AS employee, m.name AS manager FROM employees e LEFT JOIN employees m ON e.manager_id = m.id;',
    challenges: [
      { q: 'Show each employee’s name with their manager’s name (keep employees with no manager).', hint: 'Join employees to employees using manager_id = id.', solution: 'SELECT e.name, m.name FROM employees e LEFT JOIN employees m ON e.manager_id = m.id;' },
    ],
  },

  /* ---------- SUBQUERIES ---------- */
  {
    id: 'sub', group: 'sub', icon: '🪆', title: 'Subqueries', line: 'A query inside a query.',
    analogy: 'Ask the inner question first, then use its answer in the outer question: “Who earns more than **the average**?” needs the average first.',
    syntax: 'SELECT columns\nFROM table_name\nWHERE column > (SELECT AVG(column) FROM table_name);',
    points: ['Inner query runs first, in brackets.', 'Returns one value → use with `>`, `=`. Returns a list → use with `IN`.', 'Try running the inner query alone to see its answer.'],
    examples: [
      { label: 'Inner alone', sql: 'SELECT AVG(salary) FROM employees;', note: 'About 94167.' },
      { label: 'Above average', sql: 'SELECT name, salary FROM employees WHERE salary > (SELECT AVG(salary) FROM employees);', note: 'Uses that number.' },
      { label: 'IN a list', sql: "SELECT name FROM employees WHERE dept_id IN (SELECT id FROM departments WHERE city = 'Mumbai');", note: 'Staff of departments based in Mumbai.' },
    ],
    try: 'SELECT name, salary FROM employees WHERE salary > (SELECT AVG(salary) FROM employees);',
    challenges: [
      { q: 'Find employees who earn less than the average salary (all columns).', hint: 'salary < (SELECT AVG(salary) FROM employees)', solution: 'SELECT * FROM employees WHERE salary < (SELECT AVG(salary) FROM employees);' },
      { q: 'Find employees who own at least one project, using IN with a subquery.', hint: 'id IN (SELECT emp_id FROM projects)', solution: 'SELECT * FROM employees WHERE id IN (SELECT emp_id FROM projects);' },
    ],
  },

  /* ---------- WRITING ---------- */
  {
    id: 'insert', group: 'write', icon: '➕', title: 'INSERT', line: 'Add a new row.',
    analogy: 'Writing a new line at the bottom of the spreadsheet.',
    syntax: 'INSERT INTO table_name (col1, col2, ...)\nVALUES (value1, value2, ...);',
    points: ['Columns and values must line up in order.', 'Skipped columns become NULL (or their default).', 'Text in quotes, numbers without.', 'Changes are kept for this page session. “Reset data” restores everything.'],
    examples: [
      { label: 'Add Leo', sql: "INSERT INTO employees (id, name, dept_id, salary, city) VALUES (13, 'Leo', 1, 70000, 'Pune');\nSELECT * FROM employees WHERE id = 13;", note: 'Two commands: add, then look.' },
      { label: 'Add a project', sql: "INSERT INTO projects (id, title, emp_id, budget) VALUES (8, 'Cloud Move', 1, 120000);\nSELECT * FROM projects;", note: 'Owner is employee 1.' },
    ],
    try: "INSERT INTO employees (id, name, dept_id, salary, city) VALUES (13, 'Leo', 1, 70000, 'Pune');\nSELECT * FROM employees;",
    challenges: [
      { q: "Add employee id 13, name 'Leo', dept_id 1, salary 70000, city 'Pune' (fill only those five columns).", hint: 'INSERT INTO employees (id, name, dept_id, salary, city) VALUES (...)', solution: "INSERT INTO employees (id, name, dept_id, salary, city) VALUES (13, 'Leo', 1, 70000, 'Pune');", verify: ALL },
    ],
  },
  {
    id: 'update', group: 'write', icon: '🔧', title: 'UPDATE', line: 'Change existing rows.',
    analogy: 'Find the rows, then correct them. **Always include WHERE**, or every row changes!',
    syntax: 'UPDATE table_name\nSET column = new_value\nWHERE condition;',
    points: ['`SET a = 1, b = 2` changes several columns.', 'You can use the old value: `salary = salary + 5000`.', '⚠️ No WHERE = every row is updated.', 'Tip: run the same WHERE as a SELECT first to preview which rows will change.'],
    examples: [
      { label: 'Raise one', sql: "UPDATE employees SET salary = 65000 WHERE name = 'Divya';\nSELECT name, salary FROM employees WHERE name = 'Divya';", note: 'Targeted change.' },
      { label: 'Raise a team', sql: 'UPDATE employees SET salary = salary + 5000 WHERE dept_id = 2;\nSELECT name, salary FROM employees WHERE dept_id = 2;', note: 'Uses the old value.' },
    ],
    try: "UPDATE employees SET salary = 65000 WHERE name = 'Divya';\nSELECT name, salary FROM employees WHERE name = 'Divya';",
    challenges: [
      { q: "Change Divya's salary to 65000.", hint: "UPDATE employees SET salary = … WHERE name = 'Divya'", solution: "UPDATE employees SET salary = 65000 WHERE name = 'Divya';", verify: ALL },
      { q: 'Add 5000 to the salary of everyone in department 3.', hint: 'SET salary = salary + 5000 WHERE dept_id = 3', solution: 'UPDATE employees SET salary = salary + 5000 WHERE dept_id = 3;', verify: ALL },
    ],
  },
  {
    id: 'delete', group: 'write', icon: '🗑️', title: 'DELETE', line: 'Remove rows.',
    analogy: 'Tear out specific lines. Same warning as UPDATE: **no WHERE deletes everything**.',
    syntax: 'DELETE FROM table_name\nWHERE condition;',
    points: ['There is no undo in a real database.', 'Preview with SELECT using the same WHERE.', 'DELETE removes rows; `DROP TABLE` removes the whole table.'],
    examples: [
      { label: 'Orphan projects', sql: 'DELETE FROM projects WHERE emp_id IS NULL;\nSELECT * FROM projects;', note: 'Skunkworks goes.' },
      { label: 'Preview first', sql: 'SELECT * FROM employees WHERE hire_year >= 2024;', note: 'Check before deleting.' },
    ],
    try: 'DELETE FROM projects WHERE emp_id IS NULL;\nSELECT * FROM projects;',
    challenges: [
      { q: 'Delete all employees hired in 2024 or later.', hint: 'DELETE FROM employees WHERE hire_year >= 2024', solution: 'DELETE FROM employees WHERE hire_year >= 2024;', verify: ALL },
    ],
  },
  {
    id: 'create', group: 'write', icon: '🏗️', title: 'CREATE TABLE', line: 'Design a brand-new table.',
    analogy: 'Draw the spreadsheet headers first, and say what kind of data each column accepts.',
    syntax: 'CREATE TABLE table_name (\n  column1 TYPE CONSTRAINTS,\n  column2 TYPE CONSTRAINTS\n);',
    points: ['Types: `INTEGER`, `TEXT`, `REAL` (decimals).', '`PRIMARY KEY` = unique ID for each row.', '`NOT NULL` = must be filled. `DEFAULT 3` = used when you skip it.', 'Then fill it with INSERT.'],
    examples: [
      { label: 'Courses', sql: "CREATE TABLE courses (\n  id INTEGER PRIMARY KEY,\n  title TEXT NOT NULL,\n  credits INTEGER DEFAULT 3\n);\nINSERT INTO courses (id, title) VALUES (1, 'SQL 101');\nSELECT * FROM courses;", note: 'credits fills in with the default 3.' },
    ],
    try: "CREATE TABLE courses (\n  id INTEGER PRIMARY KEY,\n  title TEXT NOT NULL,\n  credits INTEGER DEFAULT 3\n);\nINSERT INTO courses (id, title) VALUES (1, 'SQL 101');\nSELECT * FROM courses;",
    challenges: [
      { q: 'Create a table named pets with columns id (INTEGER PRIMARY KEY) and name (TEXT).', hint: 'CREATE TABLE pets (id INTEGER PRIMARY KEY, name TEXT);', solution: 'CREATE TABLE pets (id INTEGER PRIMARY KEY, name TEXT);', verify: "SELECT name, type, pk FROM pragma_table_info('pets') ORDER BY cid" },
    ],
  },
];

export const BY_ID = Object.fromEntries(LESSONS.map((l) => [l.id, l]));
export const ALL_CHALLENGES = LESSONS.flatMap((l) => l.challenges.map((c, i) => ({ ...c, id: `${l.id}-${i + 1}`, lesson: l.id })));
for (const l of LESSONS) l.challenges = l.challenges.map((c, i) => ({ ...c, id: `${l.id}-${i + 1}`, lesson: l.id }));
