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
from mylib.common.ProjConstant import ProjConstant
from mylib.common.proj_logger import logger
from mylib.utils.CountdownTimer import CountdownTimer, TimerState
from mylib.managers.my_modbus_client import modbus_client as client

# -------------------------
# Constant 
# -------------------------
APP_ROOT = ProjConstant.APP_ROOT
LOGS_ROOT = ProjConstant.LOGS_ROOT

# api_bp = Blueprint('api', __name__, url_prefix='/api')
custom_immersion_ns = Namespace("", description="")

# -------------------------
# Path 設定
# -------------------------
# log_path = os.getcwd()
# web_path = f"{log_path}\medbed-main\webUI\web"
# web_path = f"{log_path}/medbed-main/webUI/web"
# proj_root = os.path.dirname(os.path.abspath(__file__))




# 建立鎖
modbus_lock = threading.Lock()

# # -------------------------
# # 定義各模式的站台
# # -------------------------
# custom_modes = {
#     "immersion": list(range(1, 16)),  # 全站
#     "custom_A": [14, 15],
#     "custom_B": [1, 2, 3, 4, 7, 8, 9, 10],
#     "custom_C": [5, 6, 11, 12],
#     "custom_D": [13]
# }
# # -------------------------
# # 記憶各模式的壓力設定 (預設值)
# # -------------------------
# pressure_default_value = {
#     "immersion": 26,
#     "custom_A": 26,
#     "custom_B": 26,
#     "custom_C": 26,
#     "custom_D": 26
# }
# zone_data = {
#     "body_ball_1": 26,
#     "body_ball_2": 26,
#     "body_ball_3": 26,
#     "body_ball_4": 26,
#     "body_ball_5": 26,
#     "body_ball_6": 26,
#     "body_ball_7": 26,
#     "body_ball_8": 26,
#     "body_ball_9": 26,
#     "body_ball_10": 26,
#     "body_ball_11": 26,
#     "body_ball_12": 26,
#     "body_ball_13": 26,
#     "body_ball_14": 26,
#     "body_ball_15": 26,
#   }

# -------------------------
# 記錄目前壓力為零的站
# -------------------------
zero_pressure_stations = set()

# -------------------------
# 定義 API 的 JSON 結構
# -------------------------
pressure_model = custom_immersion_ns.model("PressureSetting", {
    "pressure": fields.Integer(required=True, description="設定的壓力值")
})

device_model = custom_immersion_ns.model("Device", {
    "id": fields.Integer(required=True, description="MCU Modbus ID (1~15)"),
    "pressure": fields.Integer(required=True, description="設定壓力值")
})

devices_model = custom_immersion_ns.model("Devices", {
    "devices": fields.List(fields.Nested(device_model), required=True, description="MCU 設定清單")
})






@custom_immersion_ns.route("/custom/<string:mode>")
class CustomImersionPressure(Resource):
    def get(self, mode):
        if mode not in custom_modes:
            return {"error": "無效模式"}, 400
        # pressure_default_value[mode] = 26
        return jsonify({"mode": mode, "pressure": pressure_default_value[mode]})

    @custom_immersion_ns.expect(pressure_model)
    def post(self, mode):
        if mode not in custom_modes:
            return {"error": "無效模式"}, 400
        data = request.json
        pressure_value = data.get("pressure", 26)
        responses = []
        with modbus_lock:
            # 寫入 json
            json_data = load_json(f"{proj_root}/static/js/common/variable_data.json") 
            json_data["pressure_settings"][mode] = pressure_value
            save_json(f"{proj_root}/static/js/common/variable_data.json", json_data) 
            for mcu_id in custom_modes[mode]:
                zone_data["body_ball_" + str(mcu_id)] = pressure_value
                write_zone_json(zone_data)
                # print("mcu_id: ", mcu_id)
                try:
                    result = client.write_register(1, pressure_default_value[mode], unit=mcu_id)
                except Exception as e:
                    logging.error(f"寫入 MCU {mcu_id} 時發生錯誤: {e}")
                    result = None

                if result is None or result.isError():
                    status = "failed"
                else:
                    status = "success"

                responses.append({
                    "id": mcu_id,
                    "pressure": json_data["pressure_settings"][mode],
                    "status": status
                })
        return jsonify({"message": f"{mode} 模式壓力設定完成", "pressure": json_data["pressure_settings"][mode], "results": responses})


# -------------------------
# API: 取得/設定選取站的壓力為 0（自定義 zero_pressure）
# -------------------------
@custom_immersion_ns.route("/custom/zero_pressure")
class ZeroPressure(Resource):
    def get(self):
        return jsonify({"selected_stations": list(zero_pressure_stations)})

    def post(self):
        data = request.json
        print("data: ", data)
        # selected_stations = set(data.get("selected_stations", []))
        selected_stations = set(data)
        responses = []
        # 更新 zero_pressure_stations
        zero_pressure_stations.clear()
        zero_pressure_stations.update(selected_stations)
        with modbus_lock:
            numbers = [int(item.replace("pod", "")) for item in data]
            write_zone_json(zone_data, numbers)
            for mode, stations in custom_modes.items():
                if mode not in ["custom_B", "custom_C"]:
                    continue
                mode_pressure = pressure_default_value[mode]
                for mcu_id in stations:
                    if mcu_id in selected_stations:
                        pressure = 0
                    else:
                        pressure = mode_pressure
                    try:
                        result = client.write_register(1, pressure, unit=mcu_id)
                    except Exception as e:
                        logging.error(f"寫入 MCU {mcu_id} 時發生錯誤: {e}")
                        result = None

                    if result is None or result.isError():
                        status = "failed"
                    else:
                        status = "success"

                    responses.append({
                        "id": mcu_id,
                        "pressure": pressure,
                        "status": status
                    })
        return jsonify({"message": "站點壓力更新完成", "results": responses})