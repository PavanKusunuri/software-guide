class Spec:
    def __init__(self, fn): self.fn = fn
    def __call__(self, x):  return self.fn(x)
    def __and__(self, o):   return Spec(lambda x: self(x) and o(x))
    def __or__(self, o):    return Spec(lambda x: self(x) or o(x))
    def __invert__(self):   return Spec(lambda x: not self(x))


is_adult       = Spec(lambda u: u["age"] >= 18)
is_loyal       = Spec(lambda u: u["orders"] > 5)
is_banned      = Spec(lambda u: u["banned"])
is_big_spender = Spec(lambda u: u["spend"] > 500)
is_vip         = Spec(lambda u: u["vip"])

# Operators read like the business rule: & = and, | = or, ~ = not
premium_eligible = is_adult & is_loyal & ~is_banned & (is_vip | is_big_spender)

campaign = list(filter(premium_eligible, users))       # campaign list
if premium_eligible(current_user):                     # checkout: same single definition
    apply_discount()
