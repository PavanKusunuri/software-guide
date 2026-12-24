/* Object-Oriented Programming, topic by topic, in JavaScript and Python side by side.
 * `js` and `py` are runnable snippets; scripts/gen-codelab.mjs runs both for real, adds the
 * "// result" comments and records the sample output. Prose supports **bold** and `code`. */

export const OOP_GROUPS = [
  { id: 'found', label: 'Foundations', color: '#4cc9f0' },
  { id: 'pillars', label: 'The four pillars', color: '#ff7a59' },
  { id: 'relate', label: 'Relationships', color: '#3ddc84' },
  { id: 'deep', label: 'Under the hood', color: '#b57bff' },
];

export const OOP_TOPICS = [
  /* ============================ FOUNDATIONS ============================ */
  {
    id: 'classes', group: 'found', icon: '🏭', title: 'Classes & objects',
    tagline: 'A class is the blueprint; an object is a thing built from it.',
    why: 'Real programs juggle many similar things: users, orders, enemies. A class bundles the **data** (properties) and the **behaviour** (methods) of one kind of thing in one place, so you can stamp out as many as you need.',
    analogy: 'A cookie cutter (class) and the cookies (objects). One cutter, many cookies, each with its own sprinkles.',
    points: ['`class` defines the blueprint. Calling it (`new Dog(...)` in JS, `Dog(...)` in Python) builds an **instance**.', 'Each object has its **own** copy of the data but shares the methods.', 'Everything in both languages is already an object; classes let you define your own kinds.'],
    diff: ['JS needs the `new` keyword to create an instance; Python just calls the class like a function.', 'JS methods are written as `bark() {}`; Python methods are `def bark(self):` and take `self` explicitly.', 'JS `typeof Dog` is `"function"`: classes are special functions under the hood.'],
    tip: 'Name classes in `PascalCase` and instances in `camelCase` (JS) or `snake_case` (Python).',
    js: `class Dog {
  constructor(name, age) {
    this.name = name;
    this.age = age;
  }
  bark() {
    return \`\${this.name} says Woof!\`;
  }
}

const rex = new Dog('Rex', 3);
const mia = new Dog('Mia', 5);
console.log(rex.bark());
console.log(mia.name);
console.log(rex instanceof Dog);
console.log(rex);
console.log(typeof Dog);`,
    py: `class Dog:
    def __init__(self, name, age):
        self.name = name
        self.age = age

    def bark(self):
        return f'{self.name} says Woof!'

rex = Dog('Rex', 3)
mia = Dog('Mia', 5)
print(rex.bark())
print(mia.name)
print(isinstance(rex, Dog))
print(type(rex))
print(rex.__dict__)`,
  },
  {
    id: 'constructors', group: 'found', icon: '🛠️', title: 'Constructors & this / self',
    tagline: 'The set-up code that runs when an object is born, and how it refers to itself.',
    why: 'A constructor puts a new object into a **valid starting state**: it stores the arguments, applies defaults and rejects bad input, so the rest of your code can trust the object.',
    analogy: 'The check-in desk at a hotel: collect your details, hand over a room key, refuse you if the booking is invalid.',
    points: ['JS: `constructor(...)`. Python: `__init__(self, ...)`.', '`this` (JS) / `self` (Python) means "the object this method is working on".', 'Throw an error in the constructor to refuse invalid input.', 'Default values: `role = "guest"` works the same in both.'],
    diff: ['Python passes `self` explicitly as the first parameter, so `User.greet(b)` works. JS `this` is implicit and depends on **how the method is called**.', 'In JS, detaching a method (`const f = obj.method`) **loses `this`**. In Python a bound method (`a.greet`) remembers its object.', 'Python also has `__new__` (rarely needed) which actually creates the object before `__init__` fills it in.'],
    tip: 'JS: use arrow functions for callbacks inside methods so `this` is kept: `items.map((x) => this.fmt(x))`.',
    js: `class User {
  constructor(name, role = 'guest') {
    if (!name) throw new Error('name is required');
    this.name = name;
    this.role = role;
  }
  greet() {
    return \`Hi, I am \${this.name} (\${this.role})\`;
  }
}

const a = new User('Asha');
const b = new User('Ravi', 'admin');
console.log(a.greet());
console.log(b.greet());

try {
  new User('');
} catch (e) {
  console.log(e.message);
}

// "this" depends on HOW the method is called
const loose = a.greet;
try {
  loose();
} catch (e) {
  console.log(e.constructor.name);
}
console.log(a.greet.call(b));`,
    py: `class User:
    def __init__(self, name, role='guest'):
        if not name:
            raise ValueError('name is required')
        self.name = name
        self.role = role

    def greet(self):
        return f'Hi, I am {self.name} ({self.role})'

a = User('Asha')
b = User('Ravi', 'admin')
print(a.greet())
print(b.greet())

try:
    User('')
except ValueError as e:
    print(e)

# self is just the first argument, so this works too:
print(User.greet(b))
# a bound method remembers its object (unlike JS):
loose = a.greet
print(loose())`,
  },
  {
    id: 'static', group: 'found', icon: '🏷️', title: 'Instance vs class (static) members',
    tagline: 'Data and behaviour that belong to each object, versus to the class as a whole.',
    why: 'Some facts are per-object (this dog\'s name) and some are shared by every object (how many dogs exist). Class-level members hold the shared things and utility functions that do not need an instance.',
    analogy: 'Each student has their own notebook (instance). The school has one bell schedule (class).',
    points: ['JS: `static` members live on the class: `Counter.total`.', 'Python: a variable in the class body is a **class attribute**, shared by all instances.', 'Python also has `@classmethod` (receives the class as `cls`) and `@staticmethod` (receives nothing special).', 'Instances can **read** class members but assigning through an instance creates a separate instance attribute (Python).'],
    diff: ['JS statics are NOT visible from instances (`a.total` is `undefined`); Python class attributes ARE (`a.total` reads the class value).', 'Python has three method kinds (instance, `@classmethod`, `@staticmethod`); JS has two (instance, `static`).', '`@classmethod` is the Python way to write alternative constructors, like `Date.fromtimestamp()`.'],
    tip: 'Python trap: `a.total = 99` does not change the shared counter. It creates a new attribute on `a` that hides the class one.',
    js: `class Counter {
  static total = 0;   // belongs to the class
  count = 0;          // belongs to each instance

  constructor() {
    Counter.total++;
  }
  inc() {
    this.count++;
    return this;
  }
  static describe() {
    return \`\${Counter.total} counters created\`;
  }
}

const a = new Counter();
const b = new Counter();
a.inc().inc();
console.log(a.count);
console.log(b.count);
console.log(Counter.total);
console.log(Counter.describe());
console.log(a.total);`,
    py: `class Counter:
    total = 0                  # class attribute: shared by all

    def __init__(self):
        self.count = 0         # instance attribute: one per object
        Counter.total += 1

    def inc(self):
        self.count += 1
        return self

    @classmethod
    def describe(cls):
        return f'{cls.total} counters created'

    @staticmethod
    def double(n):
        return n * 2

a = Counter()
b = Counter()
a.inc().inc()
print(a.count)
print(b.count)
print(Counter.total)
print(Counter.describe())
print(Counter.double(21))
print(a.total)

a.total = 99               # creates a NEW instance attribute that hides the class one
print(a.total, b.total, Counter.total)`,
  },
  {
    id: 'properties', group: 'found', icon: '🎚️', title: 'Getters & setters (properties)',
    tagline: 'Look like a plain attribute, but run code when read or written.',
    why: 'You want `t.celsius = 25` to read nicely, yet still validate the value or compute things on the fly. Properties give you that without forcing callers to write `getCelsius()` and `setCelsius()`.',
    analogy: 'A thermostat dial. You just turn it, but a mechanism behind it checks the range and moves the heater.',
    points: ['JS: `get name() {}` and `set name(v) {}`.', 'Python: the `@property` decorator, then `@name.setter`.', 'A getter without a setter makes the value **read-only**.', 'Computed values (like Fahrenheit from Celsius) never go out of date.'],
    diff: ['Python code usually starts with plain attributes and adds `@property` later without changing callers; this is why Python rarely needs get/set methods.', 'The same JS getter returns `77` and Python returns `77.0`: `/` always gives a float in Python.', 'JS often pairs a getter with a `#private` field; Python uses a `_underscore` attribute.'],
    tip: 'Do not do heavy work or I/O inside a property: callers expect `obj.x` to be cheap.',
    js: `class Temperature {
  #celsius = 0;

  get celsius() { return this.#celsius; }
  set celsius(value) {
    if (value < -273.15) throw new RangeError('Below absolute zero');
    this.#celsius = value;
  }
  get fahrenheit() { return this.#celsius * 9 / 5 + 32; }
}

const t = new Temperature();
t.celsius = 25;
console.log(t.celsius);
console.log(t.fahrenheit);
try {
  t.celsius = -300;
} catch (e) {
  console.log(e.message);
}`,
    py: `class Temperature:
    def __init__(self):
        self._celsius = 0

    @property
    def celsius(self):
        return self._celsius

    @celsius.setter
    def celsius(self, value):
        if value < -273.15:
            raise ValueError('Below absolute zero')
        self._celsius = value

    @property
    def fahrenheit(self):
        return self._celsius * 9 / 5 + 32

t = Temperature()
t.celsius = 25
print(t.celsius)
print(t.fahrenheit)
try:
    t.celsius = -300
except ValueError as e:
    print(e)`,
  },

  /* ============================ FOUR PILLARS ============================ */
  {
    id: 'encapsulation', group: 'pillars', icon: '💊', title: 'Encapsulation',
    tagline: 'Keep the data safe inside; let the outside talk to it only through a clean door.',
    why: 'If anyone can set `balance = 1000000` directly, bugs and cheating are easy. Encapsulation hides the internals and exposes **methods that enforce the rules**, so you can change the inside later without breaking users.',
    analogy: 'A vending machine. You press buttons and get a snack; you cannot reach in and grab the cash box.',
    points: ['JS: `#name` fields are **truly private**: only code inside the class can touch them.', 'Python: `_name` is a polite "internal, please don\'t" convention; `__name` is **name-mangled** to `_Class__name` to avoid accidents.', 'Expose a small public surface: methods and properties.', 'Validate in the methods, not in the callers.'],
    diff: ['JS privacy is enforced by the language (a SyntaxError if you reach for `#balance` outside); Python privacy is by **convention** ("we are all consenting adults").', 'Python\'s double underscore mangles the name; it is meant to avoid clashes in subclasses, not to be a security lock.'],
    tip: 'Make everything private by default and expose only what callers truly need.',
    js: `class BankAccount {
  #balance = 0;                 // truly private

  constructor(owner) {
    this.owner = owner;
  }
  deposit(amount) {
    if (amount <= 0) throw new Error('Deposit must be positive');
    this.#balance += amount;
    return this;
  }
  get balance() {
    return this.#balance;
  }
}

const acct = new BankAccount('Asha');
acct.deposit(100).deposit(50);
console.log(acct.balance);
console.log(acct);
console.log(acct['#balance']);
console.log(Object.keys(acct));`,
    py: `class BankAccount:
    def __init__(self, owner):
        self.owner = owner
        self._balance = 0        # single underscore: "internal" by convention
        self.__pin = 1234        # double underscore: name-mangled

    def deposit(self, amount):
        if amount <= 0:
            raise ValueError('Deposit must be positive')
        self._balance += amount
        return self

    @property
    def balance(self):
        return self._balance

acct = BankAccount('Asha')
acct.deposit(100).deposit(50)
print(acct.balance)
print(acct._balance)             # works: it is only a convention
try:
    print(acct.__pin)
except AttributeError as e:
    print(type(e).__name__)
print(acct._BankAccount__pin)    # the mangled name is still reachable
print(acct.__dict__)`,
  },
  {
    id: 'inheritance', group: 'pillars', icon: '🧬', title: 'Inheritance',
    tagline: 'A new class that starts with everything an existing class has, then adds more.',
    why: 'When several classes share data and behaviour (every Dog **is an** Animal), put the common part in one **parent** and let the **children** reuse it. You write it once and fix it once.',
    analogy: 'A family recipe book. A child cooks everything in the book and adds a few dishes of their own.',
    points: ['JS: `class Dog extends Animal`. Python: `class Dog(Animal)`.', 'Call the parent constructor with `super(...)` (JS) / `super().__init__(...)` (Python).', 'Use inheritance for **is-a** relationships (a Dog is an Animal), not **has-a** (use composition).', '`instanceof` / `isinstance` tell you whether an object belongs to a class or any of its parents.'],
    diff: ['In a JS child constructor you must call `super()` BEFORE touching `this`; in Python calling `super().__init__()` is a normal call you can place anywhere (but should do first).', 'Python supports **multiple** inheritance directly (see Mixins); JS allows only one parent.', 'Python\'s `Dog.__mro__` shows the exact lookup order of parents.'],
    tip: 'Keep hierarchies shallow (two or three levels). Deep inheritance trees become hard to change.',
    js: `class Animal {
  constructor(name) { this.name = name; }
  eat() { return \`\${this.name} is eating\`; }
}

class Dog extends Animal {
  constructor(name, breed) {
    super(name);                 // must come before using "this"
    this.breed = breed;
  }
  bark() { return \`\${this.name} the \${this.breed} barks\`; }
}

const rex = new Dog('Rex', 'Labrador');
console.log(rex.eat());
console.log(rex.bark());
console.log(rex instanceof Dog, rex instanceof Animal);
console.log(Object.getPrototypeOf(Dog) === Animal);`,
    py: `class Animal:
    def __init__(self, name):
        self.name = name

    def eat(self):
        return f'{self.name} is eating'

class Dog(Animal):
    def __init__(self, name, breed):
        super().__init__(name)
        self.breed = breed

    def bark(self):
        return f'{self.name} the {self.breed} barks'

rex = Dog('Rex', 'Labrador')
print(rex.eat())
print(rex.bark())
print(isinstance(rex, Dog), isinstance(rex, Animal))
print(issubclass(Dog, Animal))
print(Dog.__mro__)`,
  },
  {
    id: 'overriding', group: 'pillars', icon: '🔁', title: 'Method overriding & super',
    tagline: 'A child replaces, or extends, what it inherited.',
    why: 'The inherited behaviour is almost right, but not quite. A child can **override** a method with its own version, and still call the parent\'s version through `super` when it wants to build on it.',
    analogy: 'You inherit your parent\'s lasagne recipe, swap the cheese, and still follow their steps for the sauce.',
    points: ['Define a method with the **same name** in the child: it wins.', '`super.method()` (JS) / `super().method()` (Python) calls the parent\'s version.', 'Keep the same parameters and meaning, so the child can stand in for the parent.', 'The method is chosen by the **real class of the object**, not by the variable\'s name.'],
    diff: ['Syntax differs only slightly: `super.describe()` in JS, `super().describe()` in Python.', 'Neither language has an `@Override` keyword (Python 3.12 added `typing.override` for type checkers).', 'JS inside a method refers to the object\'s class with `this.constructor.name`; Python with `type(self).__name__`.'],
    tip: 'If you override `__init__` / `constructor`, remember to call the parent\'s so its set-up still runs.',
    js: `class Shape {
  area() { return 0; }
  describe() { return \`\${this.constructor.name} with area \${this.area()}\`; }
}
class Circle extends Shape {
  constructor(r) { super(); this.r = r; }
  area() { return Math.round(Math.PI * this.r ** 2); }
}
class Square extends Shape {
  constructor(s) { super(); this.s = s; }
  area() { return this.s ** 2; }
  describe() { return super.describe() + ' (a square!)'; }
}

console.log(new Circle(2).describe());
console.log(new Square(3).describe());
console.log(new Shape().describe());`,
    py: `import math

class Shape:
    def area(self):
        return 0

    def describe(self):
        return f'{type(self).__name__} with area {self.area()}'

class Circle(Shape):
    def __init__(self, r):
        self.r = r

    def area(self):
        return round(math.pi * self.r ** 2)

class Square(Shape):
    def __init__(self, s):
        self.s = s

    def area(self):
        return self.s ** 2

    def describe(self):
        return super().describe() + ' (a square!)'

print(Circle(2).describe())
print(Square(3).describe())
print(Shape().describe())`,
  },
  {
    id: 'polymorphism', group: 'pillars', icon: '🎭', title: 'Polymorphism',
    tagline: 'One call, many behaviours: the object decides how to respond.',
    why: 'Code that says `thing.speak()` should not care whether `thing` is a Cat, Dog or Robot. Each object knows how to do it, so you can add new kinds **without changing the code that uses them**.',
    analogy: 'Pressing "play" on a CD player, a phone and a radio. Same button, three different machines doing their own thing.',
    points: ['**Subtype polymorphism:** children override a parent method and are used through the parent\'s interface.', '**Duck typing:** "if it has `speak()`, it can speak": no common parent is needed.', 'Built-ins are polymorphic too: `len()` in Python works on strings, lists and dicts.', 'It removes long `if type == …` chains.'],
    diff: ['Both languages use duck typing by default: the method just has to exist at run time.', 'Python\'s built-in functions (`len`, `str`, `iter`) dispatch to **dunder methods** on your objects, giving you polymorphism with the language itself.', 'JS has no built-in generic functions like `len()`: you call methods or properties (`.length`).'],
    tip: 'Whenever you see an `if/elif` chain choosing behaviour by type, ask whether polymorphism could replace it.',
    js: `class Animal { speak() { return '...'; } }
class Cat extends Animal { speak() { return 'Meow'; } }
class Dog extends Animal { speak() { return 'Woof'; } }
class Robot { speak() { return 'Beep'; } }   // unrelated class, same method name

const crowd = [new Animal(), new Cat(), new Dog(), new Robot()];
console.log(crowd.map((x) => x.speak()));
console.log(crowd.map((x) => x.constructor.name));

function talk(thing) { return thing.speak(); }   // works for ANY object with speak()
console.log(talk(new Dog()));`,
    py: `class Animal:
    def speak(self):
        return '...'

class Cat(Animal):
    def speak(self):
        return 'Meow'

class Dog(Animal):
    def speak(self):
        return 'Woof'

class Robot:                      # unrelated class, same method name
    def speak(self):
        return 'Beep'

crowd = [Animal(), Cat(), Dog(), Robot()]
print([x.speak() for x in crowd])
print([type(x).__name__ for x in crowd])

def talk(thing):                  # works for ANY object with speak()
    return thing.speak()

print(talk(Dog()))
print(len('abc'), len([1, 2]), len({1: 'a'}))`,
  },
  {
    id: 'abstraction', group: 'pillars', icon: '🎛️', title: 'Abstraction',
    tagline: 'Show what something does; hide how it does it, and force children to fill in the blanks.',
    why: 'Callers want "give me the area", not the formula. An **abstract class** declares the methods every shape must have, without implementing them, so no one can create a half-finished object.',
    analogy: 'A car\'s steering wheel and pedals are the abstraction. Whether the engine is petrol or electric is a hidden detail.',
    points: ['An abstract class is a template that **cannot be instantiated** itself.', 'It lists the methods subclasses **must** implement.', 'Python has this built in: `ABC` + `@abstractmethod`.', 'JS has no `abstract` keyword: use `new.target` and throw errors (or TypeScript\'s `abstract`).'],
    diff: ['Python raises a **TypeError at object creation** if an abstract method is missing; JS can only complain when the missing method is **called**.', 'JS fakes abstract classes by checking `new.target === Shape` in the constructor.', 'TypeScript adds real `abstract` classes and `interface`s on top of JS.'],
    tip: 'Abstraction is about the **interface**: decide what callers need, and write only that on the abstract class.',
    js: `class Shape {
  constructor() {
    if (new.target === Shape) throw new TypeError('Shape is abstract');
  }
  area() { throw new Error(\`\${this.constructor.name} must implement area()\`); }
  toString() { return \`\${this.constructor.name}(area=\${this.area()})\`; }
}
class Rect extends Shape {
  constructor(w, h) { super(); this.w = w; this.h = h; }
  area() { return this.w * this.h; }
}
class Broken extends Shape {}

try { new Shape(); } catch (e) { console.log(e.message); }
console.log(String(new Rect(2, 3)));
try { new Broken().area(); } catch (e) { console.log(e.message); }`,
    py: `from abc import ABC, abstractmethod

class Shape(ABC):
    @abstractmethod
    def area(self):
        """Every shape must say how big it is."""

    def describe(self):
        return f'{type(self).__name__}(area={self.area()})'

class Rect(Shape):
    def __init__(self, w, h):
        self.w, self.h = w, h

    def area(self):
        return self.w * self.h

class Broken(Shape):
    pass                          # forgot to implement area()

try:
    Shape()
except TypeError as e:
    print('Shape:', type(e).__name__)
print(Rect(2, 3).describe())
try:
    Broken()
except TypeError as e:
    print('Broken:', type(e).__name__)`,
  },

  /* ============================ RELATIONSHIPS ============================ */
  {
    id: 'composition', group: 'relate', icon: '🧩', title: 'Composition over inheritance',
    tagline: 'Build big objects out of small ones (has-a) instead of long family trees (is-a).',
    why: 'A Car is not a kind of Engine; it **has** an Engine. Composing objects keeps each class small and lets you swap parts (a different engine) without rewriting the car.',
    analogy: 'Building with Lego bricks instead of carving a statue from one block.',
    points: ['Store other objects as **fields** and delegate to them.', 'Easier to test: swap in a fake part.', 'Avoids fragile deep inheritance chains.', 'Rule of thumb: inherit for **is-a**, compose for **has-a**.'],
    diff: ['The code is almost identical in both languages: this pattern is just objects holding objects.', 'Python makes delegation compact with `__getattr__`; JS can use `Proxy`. Both are advanced and rarely needed.'],
    tip: 'When you are tempted to subclass only to reuse a few methods, prefer composition.',
    js: `class Engine { start() { return 'Engine started'; } }
class Radio { play() { return 'Playing music'; } }

class Car {
  constructor() {
    this.engine = new Engine();     // a Car HAS an Engine
    this.radio = new Radio();
  }
  start() { return this.engine.start(); }
  entertain() { return this.radio.play(); }
}

const car = new Car();
console.log(car.start());
console.log(car.entertain());
console.log(car instanceof Engine);`,
    py: `class Engine:
    def start(self):
        return 'Engine started'

class Radio:
    def play(self):
        return 'Playing music'

class Car:
    def __init__(self):
        self.engine = Engine()      # a Car HAS an Engine
        self.radio = Radio()

    def start(self):
        return self.engine.start()

    def entertain(self):
        return self.radio.play()

car = Car()
print(car.start())
print(car.entertain())
print(isinstance(car, Engine))`,
  },
  {
    id: 'mixins', group: 'relate', icon: '🧪', title: 'Mixins & multiple inheritance',
    tagline: 'Plug extra abilities into a class without a single family tree.',
    why: 'A Duck can swim **and** fly, but swimming and flying are not Animals. A **mixin** is a small class (or function) that adds one ability, which you can combine freely.',
    analogy: 'Attachments for a kitchen mixer: whisk, dough hook, blender, all clipped onto the same base.',
    points: ['Python: list several parents `class Duck(Swimmer, Flyer, Animal)`. The **MRO** (method resolution order) decides which method wins.', 'JS: only one parent, so mixins are **functions that return a class**: `Swimmer(Flyer(Animal))`.', 'Keep mixins tiny and focused on one ability.', 'Beware the "diamond problem": two parents sharing a grandparent. Python solves it with the C3 linearization shown by `__mro__`.'],
    diff: ['Python supports multiple inheritance natively; JS does not and uses the function-mixin pattern.', 'Python\'s `super()` follows the MRO (cooperative inheritance); JS\'s `super` always means the single parent.'],
    tip: 'If two parents define the same method name, put the one you want first in the list (Python) or outermost (JS).',
    js: `const Swimmer = (Base) => class extends Base {
  swim() { return \`\${this.name} swims\`; }
};
const Flyer = (Base) => class extends Base {
  fly() { return \`\${this.name} flies\`; }
};

class Animal { constructor(name) { this.name = name; } }
class Duck extends Swimmer(Flyer(Animal)) {}

const d = new Duck('Donald');
console.log(d.swim());
console.log(d.fly());
console.log(d instanceof Animal);`,
    py: `class Animal:
    def __init__(self, name):
        self.name = name

class Swimmer:
    def swim(self):
        return f'{self.name} swims'

class Flyer:
    def fly(self):
        return f'{self.name} flies'

class Duck(Swimmer, Flyer, Animal):
    pass

d = Duck('Donald')
print(d.swim())
print(d.fly())
print([c.__name__ for c in Duck.__mro__])`,
  },
  {
    id: 'interfaces', group: 'relate', icon: '🔌', title: 'Interfaces & duck typing',
    tagline: 'Agree on the methods an object must have, without agreeing on its family.',
    why: 'Functions often need only "something that can `fly()`". An interface describes that contract. Dynamic languages let you rely on **duck typing**: if it walks and quacks, it is a duck.',
    analogy: 'A USB port. It does not care whether you plug in a mouse or a lamp, as long as the plug fits.',
    points: ['**Duck typing:** just call the method; fail (or check with `hasattr`/`typeof`) if it is missing.', 'Python formalises the contract with `typing.Protocol` (checked by tools like mypy, not at run time).', 'Python\'s `ABC` can also act as a formal interface (see Abstraction).', 'JS has no interface keyword. TypeScript adds `interface`.'],
    diff: ['Neither language checks interfaces while running; they trust you, and an error appears only when a missing method is called.', 'Python gives you a standard, tool-checked way (`Protocol`); plain JS relies on checks like `typeof x.fly === "function"`.'],
    tip: 'Do not over-check types at run time. Call the method, and handle the AttributeError / TypeError if it truly matters (EAFP: "easier to ask forgiveness than permission").',
    js: `// JavaScript has no "interface" keyword: if it quacks, it is a duck.
const canFly = (x) => typeof x.fly === 'function';

class Bird { fly() { return 'flap flap'; } }
class Plane { fly() { return 'zoom'; } }
class Rock {}

console.log([new Bird(), new Plane(), new Rock()].map(canFly));

// share an "interface" implementation with a mixin object
const Serializable = { serialize() { return JSON.stringify(this); } };
class Point { constructor(x, y) { this.x = x; this.y = y; } }
Object.assign(Point.prototype, Serializable);
console.log(new Point(1, 2).serialize());`,
    py: `from typing import Protocol

class Flyer(Protocol):
    def fly(self) -> str: ...

class Bird:
    def fly(self):
        return 'flap flap'

class Plane:
    def fly(self):
        return 'zoom'

class Rock:
    pass

def launch(thing: Flyer):         # the hint documents the contract; tools check it
    return thing.fly()

print(launch(Bird()), '|', launch(Plane()))
print([hasattr(x, 'fly') for x in (Bird(), Plane(), Rock())])
try:
    launch(Rock())
except AttributeError as e:
    print(type(e).__name__)`,
  },

  /* ============================ UNDER THE HOOD ============================ */
  {
    id: 'prototypes', group: 'deep', icon: '🔗', title: 'Prototype chain vs MRO',
    tagline: 'How an object finds a method it does not own: the lookup chain.',
    why: 'When you call `rex.speak()` and `rex` has no `speak` of its own, the language walks **up a chain of parents** until it finds one. Knowing this chain explains inheritance, overriding and many "why is this undefined?" bugs.',
    analogy: 'Asking your friend for a pen. If they do not have one, they ask their friend, and so on until someone does.',
    points: ['JS: every object has a hidden **prototype** link. `class` is syntax sugar over it.', 'Methods live **once** on the prototype, not copied into each object.', 'Python: the lookup follows the **MRO**, an ordered list of classes (`Dog.__mro__`).', 'Own properties are found first; inherited ones come from further up.'],
    diff: ['JS inheritance is **object-to-object** (prototypes); Python inheritance is **class-to-class** with an explicit MRO list.', 'In JS you can still write constructor functions with `Cat.prototype.meow = …` by hand (old style).', 'In Python even classes are objects: `type(Dog)` is `type`.'],
    tip: 'Use `hasOwnProperty` (JS) / `__dict__` (Python) to ask "is this really on the object itself?".',
    js: `class Animal { speak() { return 'generic sound'; } }
class Dog extends Animal {}
const rex = new Dog();

console.log(Object.getPrototypeOf(rex) === Dog.prototype);
console.log(Object.getPrototypeOf(Dog.prototype) === Animal.prototype);
console.log(Object.getPrototypeOf(Animal.prototype) === Object.prototype);
console.log(rex.hasOwnProperty('speak'));
console.log('speak' in rex);

// Classes are tidy syntax over prototypes. The same thing written by hand:
function Cat(name) { this.name = name; }
Cat.prototype.meow = function () { return this.name + ' meows'; };
console.log(new Cat('Tom').meow());`,
    py: `class Animal:
    def speak(self):
        return 'generic sound'

class Dog(Animal):
    pass

rex = Dog()
print(type(rex) is Dog)
print(Dog.__bases__)
print([c.__name__ for c in Dog.__mro__])
print('speak' in rex.__dict__)
print('speak' in dir(rex))
print(Dog.speak is Animal.speak)
print(type(Dog))`,
  },
  {
    id: 'magic', group: 'deep', icon: '✨', title: 'Magic (dunder) methods',
    tagline: 'Hooks that let your objects work with the language: printing, comparing, looping.',
    why: 'You want `print(money)` to show "50 USD", `len(basket)` to count items, `for x in thing` to loop. The language calls special methods on your object at those moments; define them and your class feels built-in.',
    analogy: 'Plug-in sockets on a power strip. Fill the right socket and the language knows how to use your object.',
    points: ['Python: names wrapped in double underscores: `__str__`, `__repr__`, `__len__`, `__eq__`, `__iter__`, `__bool__`…', 'JS: `toString`, `valueOf`, `toJSON` and well-known **Symbols** like `Symbol.iterator`.', '`__str__` / `toString` is the friendly text; `__repr__` is the developer text (ideally recreatable code).', 'Define `__iter__` / `Symbol.iterator` and your object works in `for` loops and spreads.'],
    diff: ['Python has dozens of dunders (a whole protocol each for numbers, containers, context managers…); JS has a smaller set, mostly Symbols.', 'In JS `+` on an object calls `valueOf` first then `toString`; in a template string only `toString`.', 'Python\'s `__eq__` returns a bool; JS has no equality hook (`===` is always by reference).'],
    tip: 'Always give classes a good `__repr__`. It makes debugging output and error messages readable.',
    js: `class Money {
  constructor(amount, cur) { this.amount = amount; this.cur = cur; }
  toString() { return \`\${this.amount} \${this.cur}\`; }
  valueOf() { return this.amount; }
  toJSON() { return { money: this.toString() }; }
  *[Symbol.iterator]() { yield this.amount; yield this.cur; }
  get [Symbol.toStringTag]() { return 'Money'; }
}

const m = new Money(50, 'USD');
console.log(\`\${m}\`);
console.log(m + 10);
console.log(m > 20);
console.log(JSON.stringify(m));
console.log([...m]);
console.log(Object.prototype.toString.call(m));`,
    py: `class Money:
    def __init__(self, amount, cur):
        self.amount, self.cur = amount, cur

    def __str__(self):
        return f'{self.amount} {self.cur}'

    def __repr__(self):
        return f'Money({self.amount!r}, {self.cur!r})'

    def __len__(self):
        return self.amount

    def __bool__(self):
        return self.amount > 0

    def __eq__(self, other):
        return (self.amount, self.cur) == (other.amount, other.cur)

    def __iter__(self):
        yield self.amount
        yield self.cur

m = Money(50, 'USD')
print(str(m))
print(repr(m))
print([m])
print(len(m))
print(bool(Money(0, 'USD')))
print(m == Money(50, 'USD'))
print(list(m))`,
  },
  {
    id: 'operators', group: 'deep', icon: '➕', title: 'Operator overloading',
    tagline: 'Make +, *, == and friends work on your own objects.',
    why: 'Maths-like types (vectors, money, fractions) read far better as `a + b` than `a.add(b)`. Operator overloading teaches the operators how to handle your class.',
    analogy: 'Teaching a calculator a new kind of number: once it knows the rules, the same buttons just work.',
    points: ['Python: define `__add__`, `__mul__`, `__eq__`, `__neg__`, `__abs__`, `__lt__`… on the class.', '`__radd__` / `__rmul__` handle the reversed case: `3 * vector`.', 'Return a **new** object instead of changing `self`.', 'JS does **not** support operator overloading.'],
    diff: ['JS offers no way to redefine `+` or `==`: write named methods (`add`, `equals`). Using `+` on objects falls back to string conversion, which is rarely what you want.', 'In Python, defining `__eq__` also removes `__hash__` unless you define it too (so such objects cannot be dict keys by default).'],
    tip: 'Only overload an operator when its meaning is obvious. `vector + vector` yes, `user + user` no.',
    js: `class Vector {
  constructor(x, y) { this.x = x; this.y = y; }
  add(o) { return new Vector(this.x + o.x, this.y + o.y); }
  scale(k) { return new Vector(this.x * k, this.y * k); }
  equals(o) { return this.x === o.x && this.y === o.y; }
  toString() { return \`Vector(\${this.x}, \${this.y})\`; }
}

const a = new Vector(1, 2);
const b = new Vector(3, 4);
console.log(String(a.add(b)));
console.log(String(a.scale(3)));
console.log(a.equals(new Vector(1, 2)));
console.log(a == new Vector(1, 2));
console.log(a + b);`,
    py: `class Vector:
    def __init__(self, x, y):
        self.x, self.y = x, y

    def __add__(self, o):
        return Vector(self.x + o.x, self.y + o.y)

    def __mul__(self, k):
        return Vector(self.x * k, self.y * k)

    def __rmul__(self, k):
        return self * k

    def __eq__(self, o):
        return (self.x, self.y) == (o.x, o.y)

    def __neg__(self):
        return Vector(-self.x, -self.y)

    def __abs__(self):
        return (self.x ** 2 + self.y ** 2) ** 0.5

    def __repr__(self):
        return f'Vector({self.x}, {self.y})'

a = Vector(1, 2)
b = Vector(3, 4)
print(a + b)
print(a * 3)
print(3 * a)
print(-a)
print(a == Vector(1, 2))
print(abs(b))`,
  },
  {
    id: 'errors', group: 'deep', icon: '🚨', title: 'Custom errors & exceptions',
    tagline: 'Your own error classes, so callers can react to exactly what went wrong.',
    why: 'Errors are objects too. A specific class like `ValidationError` lets callers catch **that** problem and carry extra details (which field?), instead of parsing message text.',
    analogy: 'Hospital wristbands in different colours: staff know the kind of emergency before asking a single question.',
    points: ['Extend `Error` (JS) or `Exception` (Python).', 'Call `super(message)` / `super().__init__(message)` so the message is stored.', 'Add your own fields: `this.field`, `self.field`.', 'Catch the most specific class first.'],
    diff: ['JS: `throw` / `catch`. Python: `raise` / `except`, with an optional `else` and `finally`.', 'JS `catch (e)` takes any value, so check `e instanceof ValidationError`. Python can filter in the clause itself: `except ValidationError as e`.', 'JS sets `this.name` by hand; Python shows the class name automatically.'],
    tip: 'Make one base error for your app (`AppError`) and derive the specific ones from it, so callers can catch them all at once.',
    js: `class ValidationError extends Error {
  constructor(field, message) {
    super(message);
    this.name = 'ValidationError';
    this.field = field;
  }
}

function validateAge(age) {
  if (age < 0) throw new ValidationError('age', 'Age cannot be negative');
  return age;
}

try {
  validateAge(-5);
} catch (e) {
  console.log(e instanceof ValidationError, e instanceof Error);
  console.log(e.name, '-', e.message);
  console.log(e.field);
}`,
    py: `class ValidationError(Exception):
    def __init__(self, field, message):
        super().__init__(message)
        self.field = field

def validate_age(age):
    if age < 0:
        raise ValidationError('age', 'Age cannot be negative')
    return age

try:
    validate_age(-5)
except ValidationError as e:
    print(isinstance(e, Exception))
    print(type(e).__name__, '-', e)
    print(e.field)`,
  },
  {
    id: 'copying', group: 'deep', icon: '👯', title: 'Copying & equality of objects',
    tagline: 'Two names, one object? Equal values, different objects? Shallow or deep copy?',
    why: 'Objects are passed around by **reference**. Assigning one to another name does not copy it, and two separate but identical objects are not `===` / `is` each other. Mixing these up causes the classic "I changed one and the other changed too" bug.',
    analogy: 'A shared Google Doc link (a reference) versus a printed photocopy (a copy).',
    points: ['`b = a` makes a second **name** for the same object.', '**Shallow copy:** new outer object, same inner objects. **Deep copy:** everything duplicated.', 'JS: `{ ...obj }` / `Object.assign` are shallow; `structuredClone` is deep.', 'Python: `.copy()` / `copy.copy` are shallow; `copy.deepcopy` is deep.'],
    diff: ['JS `==` and `===` compare **identity** for objects; Python `==` compares **values** (and `is` compares identity).', 'JS has no built-in operator that compares two objects by content; Python lists, dicts and tuples compare by content out of the box.'],
    tip: 'Before blaming the framework, ask: "do these two variables really hold different objects?".',
    js: `const a = { name: 'Asha', tags: ['x'] };
const b = a;
const shallow = { ...a };
const deep = structuredClone(a);

a.tags.push('y');
console.log(b === a);
console.log(shallow.tags);
console.log(deep.tags);
console.log({} === {}, [1] == [1]);
console.log(JSON.stringify({ a: 1 }) === JSON.stringify({ a: 1 }));`,
    py: `import copy

a = {'name': 'Asha', 'tags': ['x']}
b = a
shallow = a.copy()
deep = copy.deepcopy(a)

a['tags'].append('y')
print(b is a)
print(shallow['tags'])
print(deep['tags'])
x = [1]
y = [1]
print(x == y, x is y)`,
  },
  {
    id: 'immutable', group: 'deep', icon: '🧊', title: 'Immutability, value objects & data classes',
    tagline: 'Objects that never change after creation: easier to reason about and safe to share.',
    why: 'If an object cannot change, you never wonder who changed it. **Value objects** (a Point, Money, Date) are compared by what they hold, and "changes" produce a **new** object. Python\'s `@dataclass` also writes the boring `__init__`, `__repr__` and `__eq__` for you.',
    analogy: 'A printed banknote. You cannot edit it; to "change" its value you swap it for a different note.',
    points: ['JS: `Object.freeze(this)` in the constructor (shallow).', 'Python: `@dataclass(frozen=True)`, plus `replace()` to make a modified copy.', 'Frozen objects are safe to share between threads, cache and use as keys.', 'Methods like `withX()` return a **new** object.'],
    diff: ['`@dataclass` generates `__init__`, `__repr__`, `__eq__` (and `__hash__` when frozen). JS has no equivalent, so you write them by hand (or use records / TypeScript).', 'Writing to a frozen object **throws** in Python; in JS it is silently ignored unless the code is in strict mode (modules and classes are).'],
    tip: 'Default to immutable objects; make something mutable only when you have a reason.',
    js: `class Point {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    Object.freeze(this);
  }
  withX(x) { return new Point(x, this.y); }
}

const p = new Point(1, 2);
try {
  (() => { 'use strict'; p.x = 99; })();
} catch (e) {
  console.log(e.constructor.name);
}
console.log(p.x);
const q = p.withX(10);
console.log(p, q);
console.log(Object.isFrozen(p));`,
    py: `from dataclasses import dataclass, replace

@dataclass(frozen=True)
class Point:
    x: int
    y: int

p = Point(1, 2)
print(p)
try:
    p.x = 99
except Exception as e:
    print(type(e).__name__)
q = replace(p, x=10)
print(p, q)
print(p == Point(1, 2))
print({p: 'hashable'})`,
  },
];

export default { OOP_GROUPS, OOP_TOPICS };
