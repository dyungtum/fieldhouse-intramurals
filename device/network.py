"""Puts a unit without a network on the Wi-Fi a phone shows its cameras as a QR code.

The code is the standard one phones already share ("WIFI:S:name;P:password;;"), so a code from the
phone's own settings works too. Fieldhouse adds F, a hash of a key only the phone knows. The phone
that showed the code can then claim a new unit without showing a second one.
"""
import re
import time

NM = 'org.freedesktop.NetworkManager'
PREFIX = 'Fieldhouse Wi-Fi '


def likely(typed, visible):
    """The network in range that someone meant. Phones change capitals, spaces and quotes while a person types."""
    if typed in visible:
        return typed
    def simple(name):
        return re.sub(r'[\s_-]+', '', re.sub('[\u2018\u2019`\u00b4]', "'", name)).casefold()
    close = {name for name in visible if name and simple(name) == simple(typed)}
    return close.pop() if len(close) == 1 else None


def parse(text):
    """The network in a Wi-Fi code, or None when it is something else or cannot be joined."""
    if not text.startswith('WIFI:') or len(text) > 400:
        return None
    fields = {}
    for key, value in re.findall(r'([A-Z]):((?:\\.|[^\\;])*);', text[5:]):
        fields.setdefault(key, re.sub(r'\\(.)', r'\1', value))
    name, password = fields.get('S', ''), fields.get('P', '')
    if not 1 <= len(name.encode()) <= 32 or fields.get('T', '').upper() == 'WEP':
        return None
    if password and not (8 <= len(password.encode()) <= 63 or re.fullmatch('[0-9a-fA-F]{64}', password)):
        return None
    proof = fields.get('F', '')
    return dict(name=name, password=password, hidden=fields.get('H', '').lower() == 'true',
                proof=proof if re.fullmatch('[0-9a-f]{20}', proof) else None)


class Network:
    """NetworkManager over D-Bus. Passwords never reach a command line, a log or this unit's own files."""
    def __init__(self):
        import dbus
        self.dbus = dbus
        # A private connection, because only the watching thread uses it.
        self.bus = dbus.SystemBus(private=True)

    def get(self, path, face, name):
        return self.dbus.Interface(self.bus.get_object(NM, path), 'org.freedesktop.DBus.Properties').Get(NM+face, name)

    def manager(self):
        return self.dbus.Interface(self.bus.get_object(NM, '/org/freedesktop/NetworkManager'), NM)

    def devices(self):
        return [(path, int(self.get(path, '.Device', 'DeviceType')), int(self.get(path, '.Device', 'State')))
                for path in self.manager().GetDevices()]

    def allowed(self):
        granted = self.manager().GetPermissions()
        return all(granted.get(NM+action) == 'yes' for action in ('.network-control', '.settings.modify.system'))

    def state(self):
        """(online, name). A cable counts. A router without internet does too, because phones can still reach the unit."""
        online, name = False, None
        for path, kind, state in self.devices():
            if kind in (1, 2) and state == 100:
                online = True
                if kind == 2:
                    point = self.get(path, '.Device.Wireless', 'ActiveAccessPoint')
                    if point != '/':
                        name = bytes(self.get(point, '.AccessPoint', 'Ssid')).decode(errors='replace')
        return online, name

    def names(self, device):
        """The network names in range."""
        found = set()
        for path in self.get(device, '.Device.Wireless', 'AccessPoints'):
            try:
                found.add(bytes(self.get(path, '.AccessPoint', 'Ssid')).decode())
            except (self.dbus.DBusException, UnicodeDecodeError):
                pass
        return found

    def points(self, device, name):
        """Radios in range with this network name, strongest first."""
        found = []
        for path in self.get(device, '.Device.Wireless', 'AccessPoints'):
            try:
                if bytes(self.get(path, '.AccessPoint', 'Ssid')) == name.encode():
                    found.append((int(self.get(path, '.AccessPoint', 'Strength')), path))
            except self.dbus.DBusException:
                pass  # It went out of range while we were looking.
        return [path for _, path in sorted(found, reverse=True)]

    def join(self, name, password='', hidden=False, limit=60, **_):
        """Returns 'joined', 'missing' or 'refused'. A network that does not work is forgotten again."""
        dbus = self.dbus
        device = next((path for path, kind, _ in self.devices() if kind == 2), None)
        if not device:
            return 'missing'
        point = None
        for _ in range(6):
            meant = likely(name, self.names(device))
            points = self.points(device, meant) if meant else []
            if points:
                name, point = meant, points[0]
                break
            try:
                dbus.Interface(self.bus.get_object(NM, device), NM+'.Device.Wireless').RequestScan({})
            except dbus.DBusException:
                pass  # A scan is already running.
            time.sleep(3)
        if not point and not hidden:
            return 'missing'
        wireless = dict(ssid=dbus.ByteArray(name.encode()))
        if hidden:
            wireless['hidden'] = dbus.Boolean(True)
        label = PREFIX+name
        config = {'connection': dbus.Dictionary({'id': label, 'type': '802-11-wireless', 'autoconnect-priority': dbus.Int32(10)}, 'sv'),
                  '802-11-wireless': dbus.Dictionary(wireless, 'sv')}
        if password:
            # With a radio in view NetworkManager picks WPA2 or WPA3 itself.
            config['802-11-wireless-security'] = dbus.Dictionary(dict(psk=password, **({} if point else {'key-mgmt': 'wpa-psk'})), 'sv')
        settings = self.dbus.Interface(self.bus.get_object(NM, '/org/freedesktop/NetworkManager/Settings'), NM+'.Settings')
        earlier = [path for path in settings.ListConnections() if self.label(path) == label]
        try:
            path, active, _ = self.manager().AddAndActivateConnection2(
                dbus.Dictionary(config, 'sa{sv}'), device, point or dbus.ObjectPath('/'), dbus.Dictionary({}, 'sv'))
        except dbus.DBusException:
            return 'refused'
        state, until = 0, time.monotonic()+limit
        asking = 0
        while state not in (2, 4) and time.monotonic() < until and asking < 4:
            time.sleep(.5)
            try:
                state = int(self.get(active, '.Connection.Active', 'State'))
                # 60 asks a person for another password. Nobody is there to answer, so the one in the code was wrong.
                asking = asking+1 if int(self.get(device, '.Device', 'State')) == 60 else 0
            except dbus.DBusException:
                state = 4
        for old in earlier if state == 2 else [path]:
            self.forget(old)
        return 'joined' if state == 2 else 'refused'

    def label(self, path):
        try:
            saved = self.dbus.Interface(self.bus.get_object(NM, path), NM+'.Settings.Connection').GetSettings()
            return str(saved['connection']['id'])
        except self.dbus.DBusException:
            return None

    def forget(self, path):
        try:
            self.dbus.Interface(self.bus.get_object(NM, path), NM+'.Settings.Connection').Delete()
        except self.dbus.DBusException:
            pass


class Joiner:
    """Decides when to look for a Wi-Fi code and what to do with it. `look` returns the texts the cameras can read."""
    def __init__(self, network, look, clock=time.monotonic):
        self.network, self.look, self.clock = network, look, clock
        self.name, self.online, self.result = None, None, None
        self.since, self.before, self.tried, self.proofs = None, False, {}, {}

    def step(self):
        """One turn. Returns how many seconds to wait before the next."""
        now = self.clock()
        self.online, self.name = self.network.state()
        if self.online:
            self.since, self.before = None, True
            return 5
        self.since = self.since or now
        # A router that restarts must not open the unit to anyone with a code, so a unit that had a network waits longer.
        if now-self.since < (120 if self.before else 30) or not self.network.allowed():
            return 2
        for text in self.look():
            wanted = parse(text)
            if not wanted or now-self.tried.get(text, -99) < 15:
                continue
            self.tried = {text: self.clock()}
            self.result = self.network.join(**wanted)
            self.tried = {text: self.clock()}
            if self.result == 'joined' and wanted['proof']:
                self.proofs[wanted['proof']] = self.clock()
            break
        return 1

    def shown(self):
        """Proofs from codes this unit joined with in the last half hour."""
        return [proof for proof, at in list(self.proofs.items()) if self.clock()-at < 1800]
