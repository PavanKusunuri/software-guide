# Implementation side
class Email:
    def send(self, to, text): print("EMAIL", to, text)

class Sms:
    def send(self, to, text): print("SMS  ", to, text)

class Slack:
    def send(self, to, text): print("SLACK", to, text)


# Abstraction side: each alert type HAS a channel (composition, not subclassing)
class Alert:
    def __init__(self, channel):
        self.channel = channel

    def notify(self, to, msg):
        self.channel.send(to, self.format(msg))

    def format(self, msg):
        return msg

class InfoAlert(Alert):
    def format(self, m): return "ℹ️ " + m

class CriticalAlert(Alert):
    def format(self, m): return "🚨 PAGE: " + m.upper()


CriticalAlert(Sms()).notify("+1555", "db down")
InfoAlert(Slack()).notify("#ops", "deploy done")
# 2 alert types + 3 channels = 5 classes, not 6, and the gap widens as you grow.
