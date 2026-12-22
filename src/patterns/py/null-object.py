import logging
from types import SimpleNamespace


class NullLogger:                     # safe to call, does nothing
    def info(self, msg): pass
    def error(self, msg): pass


def make_service(logger=None):
    logger = logger or NullLogger()   # no `if logger:` needed below
    def run():
        logger.info("starting")
    return SimpleNamespace(run=run)


make_service().run()                                   # silent
make_service(logging.getLogger("app")).run()           # logs


class GuestUser:
    id, name, plan = None, "Guest", "free"
    def can(self, permission): return False

GUEST = GuestUser()

def current_user(session):
    return session.get("user") or GUEST

# Everywhere else: no None checks
if current_user(session).can("export"):
    show_export_button()
