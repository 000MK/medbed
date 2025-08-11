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


# api_bp = Blueprint('api', __name__, url_prefix='/api')
heel_float_ns = Namespace("", description="")


# 建立鎖
modbus_lock = threading.Lock()

# -------------------------
# API: 設定D區壓力為 0（Heel Float 模式）
# -------------------------
@heel_float_ns.route('/heel_float')
class HeelFloatPressure(Resource):
    # 定義請求模型
    request_model = heel_float_ns.model('HeelFloatRequestModel', {
        'pressure': fields.Integer(description='Pressure value', default=0)
    })
    response_model = heel_float_ns.model('HeelFloatResponseModel', {
        'id': fields.Integer(description='MCU ID'),
        'pressure': fields.Integer(description='MCU pressure value'),
        'status': fields.String(description='MCU pressure setting result')
    })

    """
    Set D zone pressure to 0 (Heel Float mode)
    """
    @heel_float_ns.doc(
        description='設定 D 區壓力為 0（Heel Float 模式）',
        responses={
            200: '成功回應',
            400: '請求格式錯誤',
            500: '伺服器錯誤'
        }
    )
    @heel_float_ns.expect(request_model)
    @heel_float_ns.marshal_with(response_model, skip_none=True)
    def post(self):
        responses = []
        pressure_value = request.json.get("pressure", 0)
        with modbus_lock:
            # 寫入 json
            # json_data = load_json(f"{proj_root}/static/js/common/variable_data.json")
            # json_data["zone_data"][12]["pressure"] = pressure_value
            # save_json(f"{proj_root}/static/js/common/variable_data.json", json_data) 
            heel_float = (pressure_value == 0)
            zone_data["body_ball_13"] = pressure_value
            write_zone_json(zone_data, heel_float = heel_float)
            # 寫入 zone
            zone_d_mcu_ids = custom_modes["custom_D"]
            for mcu_id in zone_d_mcu_ids:
                try:
                    result = client.write_register(1, pressure_value, unit=mcu_id)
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
        return jsonify(responses)