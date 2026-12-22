from functools import cached_property


class Report:                          # real subject: expensive
    def __init__(self, report_id):
        self.id = report_id
        self.data = load_huge_file(report_id)    # slow!

    def read(self):
        return self.data


class ReportProxy:                     # same interface: read()
    def __init__(self, report_id, user):
        self.id, self.user, self._real = report_id, user, None

    def read(self):
        if not self.user.can("reports:read"):
            raise PermissionError("403 Forbidden")      # protection
        if self._real is None:
            self._real = Report(self.id)                # lazy: load on first use
        return self._real.read()


# Python has no built-in Proxy object, but __setattr__ gives you validation
# with zero changes to the callers:
class Settings:
    def __setattr__(self, name, value):
        if name == "port" and not 0 < value < 65536:
            raise ValueError("bad port")
        super().__setattr__(name, value)
