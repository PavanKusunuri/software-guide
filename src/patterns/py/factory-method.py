class EmailSender:
    def send(self, to, msg): print("email", to, msg)

class SmsSender:
    def send(self, to, msg): print("sms  ", to, msg)

class SlackSender:
    def send(self, to, msg): print("slack", to, msg)


REGISTRY = {"email": EmailSender, "sms": SmsSender, "slack": SlackSender}


def create_sender(channel: str):
    try:
        return REGISTRY[channel]()
    except KeyError:
        raise ValueError(f"Unknown channel: {channel}") from None


# Caller never names a concrete class:
create_sender(user.preferred_channel).send(user.id, "Your order shipped")
