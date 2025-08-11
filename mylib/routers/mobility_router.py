import sys
import logging
import threading
import json, os
import time
from concurrent_log_handler import ConcurrentRotatingFileHandler
from flask import Flask, request, jsonify, render_template, Blueprint, abort
from flask_restx import Namespace, Resource, fields
from pymodbus.client.sync import ModbusSerialClient
from load_env import proj_root
from mylib.common.ProjConstant import ProjConstant
from mylib.common.proj_logger import logger
from mylib.utils.CountdownTimer import CountdownTimer, TimerState
from mylib.models.medbed_dicts import (
    custom_modes, 
    pressure_default_value, 
    zone_data
)
from mylib.utils.small_tools import (
    load_json,
    save_json,
    write_zone_register,
    write_zone_json
)
from mylib.managers.my_modbus_client import modbus_client as client

# -------------------------
# Constant 
# -------------------------
APP_ROOT = ProjConstant.APP_ROOT
LOGS_ROOT = ProjConstant.LOGS_ROOT

# api_bp = Blueprint('api', __name__, url_prefix='/api')
mobility_ns = Namespace("", description="")

# -------------------------
# Path 設定
# -------------------------
# log_path = os.getcwd()
# web_path = f"{log_path}\medbed-main\webUI\web"
# web_path = f"{log_path}/medbed-main/webUI/web"
# proj_root = os.path.dirname(os.path.abspath(__file__))




# 建立鎖
modbus_lock = threading.Lock()

# -------------------------
# 定義 API 的 JSON 結構
# -------------------------
pressure_model = mobility_ns.model("PressureSetting", {
    "pressure": fields.Integer(required=True, description="設定的壓力值")
})

device_model = mobility_ns.model("Device", {
    "id": fields.Integer(required=True, description="MCU Modbus ID (1~15)"),
    "pressure": fields.Integer(required=True, description="設定壓力值")
})

devices_model = mobility_ns.model("Devices", {
    "devices": fields.List(fields.Nested(device_model), required=True, description="MCU 設定清單")
})


# -------------------------
# API: 設定所有 MCU 壓力為 76（Mobility 模式）
# -------------------------
@mobility_ns.route('/mobility')
class MobilityPressure(Resource):
    def post(self):
        pressure_value = 75
        responses = []
        with modbus_lock:
            # 寫入 zone
            for key in zone_data:
                zone_data[key] = pressure_value
            write_zone_json(zone_data)
            for mcu_id in range(1, 16):
                try:
                    # 要初始化
                    result = client.write_register(0, 1, unit=mcu_id)
                    result = client.write_register(3, 750, unit=mcu_id)
                    result = client.write_register(2, pressure_value * 10, unit=mcu_id)
                except Exception as e:
                    logging.error(f"寫入 MCU {mcu_id} 時發生錯誤: {e}")
                    # print("Log file path:", os.path.join(LOGS_ROOT, "gunicorn.log"))
                    result = None

                if result is None or result.isError():
                    status = "failed"
                else:
                    status = "success"

                responses.append({
                    "id": mcu_id,
                    "pressure": pressure_value,
                    "status": status
                })
                time.sleep(0.05)
        return jsonify({"message": "mobility 模式壓力設定完成", "pressure": pressure_value, "results": responses})