class ChatRoom:                                 # the mediator
    def __init__(self):
        self._users, self._muted = {}, set()

    def join(self, user):
        self._users[user.name] = user
        user.room = self
        self.broadcast("system", f"{user.name} joined")

    def mute(self, name):
        self._muted.add(name)

    def broadcast(self, sender, text):
        if sender in self._muted:               # rule lives in ONE place
            return
        for name, u in self._users.items():
            if name != sender:
                u.receive(sender, text)

    def direct(self, sender, to, text):
        if to in self._users:
            self._users[to].receive(f"{sender} (private)", text)


class User:                                     # knows only the room
    def __init__(self, name):
        self.name = name

    def say(self, text):
        self.room.broadcast(self.name, text)

    def receive(self, sender, text):
        print(f"[{self.name}] {sender}: {text}")


room = ChatRoom()
ada, bob = User("Ada"), User("Bob")
room.join(ada)
room.join(bob)
ada.say("hi all")
