import threading
from functools import cached_property

# Lock + check twice so concurrent first callers share ONE initialisation
_model, _lock = None, threading.Lock()

def get_model():
    global _model
    if _model is None:
        with _lock:
            if _model is None:                    # another thread may have won the race
                _model = load_model_from_disk()   # if this raises, the next call retries
    return _model


# Lazy imports: heavy code only when the feature is used
def render_chart(data):
    import matplotlib.pyplot as plt               # loaded on first call, not at startup
    plt.plot(data)
    plt.show()


# Lazy property: computed on first access, then stored on the instance
class Report:
    def __init__(self, rows):
        self.rows = rows

    @cached_property
    def summary(self):
        return expensive_summary(self.rows)
