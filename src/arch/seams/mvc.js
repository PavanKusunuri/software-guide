class Model {                                     // state + rules, knows nothing about the screen
  #count = 0; #subscribers = [];
  get count() { return this.#count; }
  increment() { this.#count++; this.#subscribers.forEach((fn) => fn(this)); }
  subscribe(fn) { this.#subscribers.push(fn); }
}

const view = (model) => console.log('Count is', model.count);   // renders whatever the model says

class Controller {                                // turns user input into model calls
  constructor(model) { this.model = model; model.subscribe(view); }
  onClick() { this.model.increment(); }
}

const controller = new Controller(new Model());
controller.onClick();   // Count is 1
controller.onClick();   // Count is 2
// Swap `view` for HTML, a mobile screen or JSON and the model and controller do not change.
