import copy

DEFAULT_DASHBOARD = {
    "title": "Untitled",
    "widgets": [{"type": "chart", "metric": "latency"}],
    "filters": {"range": "24h"},
}


def duplicate(dashboard, **overrides):
    return {**copy.deepcopy(dashboard), **overrides}   # deep copy, then tweak


a = duplicate(DEFAULT_DASHBOARD, title="Checkout")
b = duplicate(DEFAULT_DASHBOARD, title="Search")

a["widgets"].append({"type": "table", "metric": "errors"})
print(len(b["widgets"]))   # 1, because b is independent

# Shallow copy trap: copy.copy(DEFAULT_DASHBOARD)["widgets"] is the SAME list.
