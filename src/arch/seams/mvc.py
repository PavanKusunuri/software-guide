class Model:                                      # state + rules, knows nothing about the screen
    def __init__(self):
        self._count, self._subscribers = 0, []

    @property
    def count(self):
        return self._count

    def increment(self):
        self._count += 1
        for fn in self._subscribers:
            fn(self)

    def subscribe(self, fn):
        self._subscribers.append(fn)


def view(model):                                  # renders whatever the model says
    print("Count is", model.count)


class Controller:                                 # turns user input into model calls
    def __init__(self, model):
        self.model = model
        model.subscribe(view)

    def on_click(self):
        self.model.increment()


controller = Controller(Model())
controller.on_click()   # Count is 1
controller.on_click()   # Count is 2
# Swap `view` for HTML, a mobile screen or JSON and the model and controller do not change.
