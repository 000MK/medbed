import sys
import logging
import threading
import json, os
import time
from concurrent_log_handler import ConcurrentRotatingFileHandler
from flask import Flask, request, jsonify, render_template, Blueprint, abort
from flask_restx import Api, Resource, fields, Namespace
from pymodbus.client.sync import ModbusSerialClient

from mylib.common.ProjConstant import ProjConstant
from mylib.common.proj_logger import logger
from mylib.utils.CountdownTimer import CountdownTimer, TimerState
from mylib.routers.immersion_router import immersion_ns
from mylib.routers.custom_immersion_router import custom_immersion_ns
from mylib.routers.dol_router import dol_ns
from mylib.routers.heel_float_router import heel_float_ns
from mylib.routers.mobility_router import mobility_ns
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


# -------------------------
# API Blueprint (RESTx)
# -------------------------
api_bp = Blueprint('api', __name__, url_prefix='/api')
api = Api(api_bp, version="0.1.0", title="Modbus API", description="控制 15 個 MCU 的壓力")
# app.register_blueprint(api_bp)

# ns = api.namespace("", description="壓力控制 API")
ns = Namespace("", description="壓力控制 API")
api.add_namespace(ns)
api.add_namespace(mobility_ns)
api.add_namespace(immersion_ns)
api.add_namespace(custom_immersion_ns)
api.add_namespace(dol_ns)
api.add_namespace(heel_float_ns)

# -------------------------
# Path 設定
# -------------------------
# log_path = os.getcwd()
# web_path = f"{log_path}\medbed-main\webUI\web"
# web_path = f"{log_path}/medbed-main/webUI/web"
proj_root = os.path.dirname(os.path.abspath(__file__))


# -------------------------
# environment initialization
# -------------------------
print(f"mkdirs: {LOGS_ROOT}")
os.makedirs(LOGS_ROOT, exist_ok=True)

# 建立鎖
modbus_lock = threading.Lock()

# -------------------------
# 用於存儲 MCU 實際壓力數據（讀取 Input Register 10）
# -------------------------
actual_pressure_data = {mcu_id: None for mcu_id in range(1, 16)}

def read_pressure():
    """
    定時讀取每個 MCU 的 Input Register 10，更新 actual_pressure_data
    """
    global actual_pressure_data
    logging.info("開始讀取壓力...")
    with modbus_lock:
        for mcu_id in range(1, 16):
            try:
                result = client.read_input_registers(10, 1, unit=mcu_id)
                if result.isError():
                    logger.info(f"讀取 MCU {mcu_id} 失敗")
                    actual_pressure_data[mcu_id] = None
                else:
                    actual_pressure_data[mcu_id] = result.registers[0]
                    logger.info(f"MCU {mcu_id} 壓力讀取成功: {actual_pressure_data[mcu_id]}")
            except Exception as e:
                logger.error(f"讀取 MCU {mcu_id} 時發生錯誤: {e}")
                actual_pressure_data[mcu_id] = None
    threading.Timer(15, read_pressure).start()



# -------------------------
# API: 取得 MCU 實際壓力數據
# -------------------------
@ns.route("/actual")
class ActualPressure(Resource):
    def get(self):
        return jsonify(actual_pressure_data)

# -------------------------
# API: 設定所有 MCU 壓力為 76（Mobility 模式）
# -------------------------
# @ns.route('/mobility')
# class MobilityPressure(Resource):
    
#     def post(self):
#         pressure_value = 75
#         responses = []
#         with modbus_lock:
#             # 寫入 zone
#             for key in zone_data:
#                 zone_data[key] = pressure_value
#             write_zone_json(zone_data)
#             for mcu_id in range(1, 16):
#                 try:
#                     result = client.write_register(1, pressure_value, unit=mcu_id)
#                 except Exception as e:
#                     logging.error(f"寫入 MCU {mcu_id} 時發生錯誤: {e}")
#                     result = None

#                 if result is None or result.isError():
#                     status = "failed"
#                 else:
#                     status = "success"

#                 responses.append({
#                     "id": mcu_id,
#                     "pressure": pressure_value,
#                     "status": status
#                 })
#         return jsonify(responses)
        


# -------------------------
# 倒數功能
# -------------------------
# === 儲存起始時間與時長 ===
timer = {"start": None, "duration": None}

# 倒數def
def get_remaining_time(start_time, duration):
    if start_time is None or duration is None:
        return {
            "status": "not started",
            "remaining_seconds": 0,
            "hours": 0,
            "minutes": 0,
            "seconds": 0,
            "done": False
        }

    elapsed = time.time() - start_time
    remaining = max(int(duration - elapsed), 0)
    print("hours: ", remaining // 3600, "minutes: ", (remaining % 3600) // 60, "seconds: ", remaining % 60)
    return {
        "remaining_seconds": remaining,
        "hours": remaining // 3600,
        "minutes": (remaining % 3600) // 60,
        "seconds": remaining % 60,
        "done": remaining <= 0 
    }

# 固定倒數（2 小時）
@api_bp.route("/immersion/count_down", methods=["GET", "POST"])
def countdown_fixed():
    if request.method == "POST":
        timer["duration"] = 2 * 60 *60
        timer["start"] = time.time()
        return jsonify({"status": "fixed timer started"})

    return jsonify(get_remaining_time(timer["start"], timer["duration"]))

# Custom count down(自訂倒數)
@api_bp.route("/custom/count_down", methods=["GET", "POST"])
def countdown_custom():
    if request.method == "POST":
        data = request.json
        # 轉換時間 預設 0
        hours = int(data.get("hours", 0))
        minutes = int(data.get("minutes", 0))
        duration = hours * 3600 + minutes * 60
        timer["duration"] = duration
        timer["start"] = time.time()
        return jsonify({"status": "costom timer started"})

    return jsonify(get_remaining_time(timer["start"], timer["duration"]))
# -------------------------
# zone 取值(json)
# -------------------------
@ns.route("/zone/get_all_data", methods=["GET"])
class AllZoneData(Resource):
    def get(self):
        try:
            data = load_json(f"{proj_root}/static/js/common/variable_data.json")
            zone_data = data.get("zone_data", [])

            # 過濾出 mcu_id 1~15，並轉為 { "body_ball_1": 26, "body_ball_2": 26}
            filtered = {
                f"body_ball_{zone['mcu_id']}": zone.get("pressure", 26)
                for zone in zone_data
                if 1 <= zone.get("mcu_id", 0) <= 15
            }

            return jsonify(filtered)

        except Exception as e:
            print("get_all_zone_data 發生錯誤：", e)
            return {"error": str(e)}, 500


    
# -------------------------
# test
# -------------------------
@ns.route('/test_value_route')
class MobilityPressure(Resource):
    def get(self):
        json_path = os.path.join("medbed-main","webUI","web", "static", "js", "common", "variable_data.json")
        try:
            with open(json_path, "r", encoding="utf-8") as f:
                data = json.load(f)
            return jsonify(data)
        except Exception as e:
            return {"error": str(e)}, 500