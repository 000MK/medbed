from pymodbus.client.sync import ModbusSerialClient
import random
from mylib.managers.my_modbus_client import modbus_client

# 模擬
counters = {unit_id: 0.0 for unit_id in range(1, 16)}
def modbus_loop_sim(socketio):
    """
    模擬背景任務：每秒產生 1–15 號
    的隨機壓力值，再 broadcast 給前端
    """
    print("測試模式")
    while True:
        data = {}
        for unit_id in range(1, 16):
            # 1. 計算下一個值
            next_val = round(counters[unit_id] + 0.1, 1)
            # 2. 如果超過 100，回繞到 0（或改成 min(next_val, 100) 停在 100）
            if next_val > 100:
                next_val = 0.0
            # 3. 寫回 counters，並放到 data
            counters[unit_id] = next_val
            data[f"body_ball_{unit_id}"] = next_val

        socketio.emit("modbus_data", data)
        socketio.sleep(0.1)

# 上機 
def modbus_loop(socketio):
    """
    非同步背景任務：輪詢 Modbus RTU，並 broadcast 給前端。
    一定要用 socketio.sleep() 而非 time.sleep()，否則會阻塞 Eventlet
    """
    print("=======================程式啟動=======================")
    print("---上機模式---")
    while True:
        data = {}
        for unit_id in range(1, 16):
            try:
                rr = modbus_client.read_input_registers(3, 1, unit=unit_id)
                print(f"rr{unit_id}: {rr.registers}")
                # print(f"all{unit_id}: {rr}")
                data[f"body_ball_{unit_id}"] = rr.registers[0] if not rr.isError() else None
            except Exception as e:
                # print(f"[*] unit {unit_id:02X} 發生錯誤: {e}")
                data[f"body_ball_{unit_id}"] = None
            socketio.sleep(0.05) 
        # print("data: ", data)
        socketio.emit("modbus_data", data)

        # 非阻塞睡眠
        socketio.sleep(0.1) 
