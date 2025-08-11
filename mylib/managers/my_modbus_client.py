from pymodbus.client.sync import ModbusSerialClient

class MyModbusClient:
    def __init__(self):
        self.client = ModbusSerialClient(
            method='rtu',
            port="/dev/ttyAMA0",
            baudrate=19200,
            timeout=0.1,
            bytesize=8,
            parity='N',
            stopbits=1
        )
        self._connected = False
    
    def connect(self):
        if not self._connected:
            self._connected = self.client.connect()
        return self._connected
    
    def get_client(self):
        if not self.client.is_socket_open():
            self.connect()
        return self.client

# Create global instance for Embedding app
modbus_client = MyModbusClient().get_client()