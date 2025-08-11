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
immersion_ns = Namespace("", description="")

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
pressure_model = immersion_ns.model("PressureSetting", {
    "pressure": fields.Integer(required=True, description="設定的壓力值")
})

device_model = immersion_ns.model("Device", {
    "id": fields.Integer(required=True, description="MCU Modbus ID (1~15)"),
    "pressure": fields.Integer(required=True, description="設定壓力值")
})

devices_model = immersion_ns.model("Devices", {
    "devices": fields.List(fields.Nested(device_model), required=True, description="MCU 設定清單")
})


# -------------------------
# API: 取得/設定 immersion 模式壓力
# -------------------------
@immersion_ns.route("/immersion")
class ImersionPressure(Resource):
    def get(self):
        return jsonify({"immersion_pressure": pressure_default_value["immersion"]})

    @immersion_ns.expect(pressure_model)
    def post(self):
        global firt_status
        data = request.json 
        pressure_value = data.get("pressure", 26)
        responses = []
        with modbus_lock:
            # 寫入 json
            json_data = load_json(f"{proj_root}/static/js/common/variable_data.json")
            json_data["pressure_settings"]["immersion"] = pressure_value
            save_json(f"{proj_root}/static/js/common/variable_data.json", json_data) 
            for key in zone_data:
                zone_data[key] = pressure_value
            write_zone_json(zone_data)
            for mcu_id in range(1, 16):
                try:
                    result = client.write_register(2, pressure_value * 10, unit=mcu_id)
                    # result = client.write_register(2, 200, unit=2)
                    # write_zone_register(pressure_value, mcu_id)
                except Exception as e:
                    logging.error(f"寫入 MCU {mcu_id} 時發生錯誤: {e}")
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
        return jsonify({"message": "immersion 模式壓力設定完成", "pressure": pressure_value, "results": responses})
