def eq(field, value):  return lambda ctx: ctx[field] == value
def gt(field, n):      return lambda ctx: ctx[field] > n
def and_(*rules):      return lambda ctx: all(r(ctx) for r in rules)
def or_(*rules):       return lambda ctx: any(r(ctx) for r in rules)
def not_(rule):        return lambda ctx: not rule(ctx)

# country == 'US' AND (age > 30 OR vip)
audience = and_(eq("country", "US"), or_(gt("age", 30), eq("vip", True)))

audience({"country": "US", "age": 25, "vip": True})    # True
audience({"country": "FR", "age": 40, "vip": False})   # False


# Rules can be stored as JSON and rebuilt into functions: safe, no eval().
BUILDERS = {"eq": eq, "gt": gt, "and": and_, "or": or_, "not": not_}

def from_spec(node):
    (op, args), = node.items()                       # {"gt": ["age", 30]}
    if op in ("and", "or"):
        return BUILDERS[op](*[from_spec(n) for n in args])
    if op == "not":
        return not_(from_spec(args))
    return BUILDERS[op](*args)

rule = from_spec({"and": [{"eq": ["country", "US"]}, {"gt": ["age", 30]}]})
