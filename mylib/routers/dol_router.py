import sys
# import logging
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
from mylib.services.dol_service import DolService


dol_ns = Namespace("", description="")

# -------------------------
# API: DO-L
# -------------------------
@dol_ns.route('/dol/start')
class DolStart(Resource):
    is_dol_processing = False
    
    def post(self):
        req_json = request.json
        preset_pressure_default = 26
        dol_duration = req_json.get("dolDuration", 0)
        dol_preset_pressure = req_json.get("dolPresetPressure", preset_pressure_default)

        dol_service = DolService.get_instance()
        dol_service.config({
            "duration_seconds": dol_duration,
            "preset_pressure": dol_preset_pressure
        })
        dol_service.start()
        return jsonify({"exec": "/dol/start"})

@dol_ns.route('/dol/stop')
class DolStop(Resource):
    def get(self):
        dol_service = DolService.get_instance()
        dol_service.stop()
        return jsonify({"exec": "/dol/stop"})

@dol_ns.route('/dol/pause')
class DolPause(Resource):
    def post(self):
        """Pause DO-L"""
        return jsonify({"exec": "/dol/pause"})
