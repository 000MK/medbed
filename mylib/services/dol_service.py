import sys
import logging
import threading
import json, os
import time
from concurrent_log_handler import ConcurrentRotatingFileHandler
from flask import Flask, request, jsonify, render_template, Blueprint, abort
from flask_restx import Api, Resource, fields
from pymodbus.client.sync import ModbusSerialClient

from mylib.common.ProjConstant import ProjConstant
from mylib.common.proj_logger import logger
from mylib.services.base_service import BaseService
from mylib.utils.CountdownTimer import CountdownTimer, TimerState


"""
DO-L 邏輯層
* 只處理一個完整的DO-L循環
* 要處理多個循環，請至start
"""
class DolService(BaseService):
    _instance = None

    # def __new__(cls):
    #     if not cls._instance:
    #         cls._instance = super().__new__(cls)
    #     return cls._instance

    @classmethod
    def get_instance(cls):
        if not cls._instance:
            cls._instance = cls()
        return cls._instance

    def __init__(self, 
        preset_pressure: int = 26, 
        duration_seconds: int = 0,
        modbus_client: ModbusSerialClient = None
    ):
        self.is_dol_processing = False
        self.preset_pressure = preset_pressure
        self.duration_seconds = duration_seconds
        self.modbus_client = modbus_client
        # UI flags
        self.is_pause_clicked = False
        self.is_stop_clicked = False
        self.is_resume_clicked = False

        self.modbus_lock = threading.Lock()

        self.build_mode_infos()
    
    def build_mode_infos(self):
        preset_pressure = self.preset_pressure
        pressure_lower = self.preset_pressure * 0.4
        pressure_upper = self.preset_pressure * 1.4 

        self.mode_turn_left = {   
            "name": "左翻10分鐘", 
            "duration": self.parse_duration(600), 
            "zone_data": [
                { "mcu_id": 1, "pressure": int(pressure_lower) },
                { "mcu_id": 2, "pressure": int(pressure_lower) },
                { "mcu_id": 3, "pressure": int(pressure_lower) },
                { "mcu_id": 4, "pressure": int(pressure_lower) },
                { "mcu_id": 5, "pressure": int(pressure_lower) },
                { "mcu_id": 6, "pressure": int(pressure_lower) },
                { "mcu_id": 7, "pressure": int(pressure_upper) },
                { "mcu_id": 8, "pressure": int(pressure_upper) },
                { "mcu_id": 9, "pressure": int(pressure_upper) },
                { "mcu_id": 10, "pressure": int(pressure_upper) },
                { "mcu_id": 11, "pressure": int(pressure_upper) },
                { "mcu_id": 12, "pressure": int(pressure_upper) }
            ]
        }
        self.mode_turn_right = {   
            "name": "右翻10分鐘", 
            "duration": self.parse_duration(600), 
            "zone_data": [
                { "mcu_id": 1, "pressure": int(pressure_upper) },
                { "mcu_id": 2, "pressure": int(pressure_upper) },
                { "mcu_id": 3, "pressure": int(pressure_upper) },
                { "mcu_id": 4, "pressure": int(pressure_upper) },
                { "mcu_id": 5, "pressure": int(pressure_upper) },
                { "mcu_id": 6, "pressure": int(pressure_upper) },
                { "mcu_id": 7, "pressure": int(pressure_lower) },
                { "mcu_id": 8, "pressure": int(pressure_lower) },
                { "mcu_id": 9, "pressure": int(pressure_lower) },
                { "mcu_id": 10, "pressure": int(pressure_lower) },
                { "mcu_id": 11, "pressure": int(pressure_lower) },
                { "mcu_id": 12, "pressure": int(pressure_lower) }
            ]
        }
        self.mode_massage_2dot5min_stage1 = {   
            "name": "按摩2.5分鐘stage1", 
            "duration": self.parse_duration(150), 
            "zone_data": [
                {"mcu_id": 1, "pressure": 0},
                {"mcu_id": 2, "pressure": preset_pressure},
                {"mcu_id": 3, "pressure": 0},
                {"mcu_id": 4, "pressure": preset_pressure},
                {"mcu_id": 5, "pressure": preset_pressure},
                {"mcu_id": 6, "pressure": preset_pressure},
                {"mcu_id": 7, "pressure": preset_pressure},
                {"mcu_id": 8, "pressure": 0},
                {"mcu_id": 9, "pressure": preset_pressure},
                {"mcu_id": 10, "pressure": 0},
                {"mcu_id": 11, "pressure": preset_pressure},
                {"mcu_id": 12, "pressure": preset_pressure},
            ]
        }
        self.mode_massage_2dot5min_stage2 = {   
            "name": "按摩2.5分鐘stage2", 
            "duration": self.parse_duration(150), 
            "zone_data": [
                {"mcu_id": 1, "pressure": preset_pressure},
                {"mcu_id": 2, "pressure": 0},
                {"mcu_id": 3, "pressure": preset_pressure},
                {"mcu_id": 4, "pressure": 0},
                {"mcu_id": 5, "pressure": preset_pressure},
                {"mcu_id": 6, "pressure": preset_pressure},
                {"mcu_id": 7, "pressure": 0},
                {"mcu_id": 8, "pressure": preset_pressure},
                {"mcu_id": 9, "pressure": 0},
                {"mcu_id": 10, "pressure": preset_pressure},
                {"mcu_id": 11, "pressure": preset_pressure},
                {"mcu_id": 12, "pressure": preset_pressure},
            ]
        }
        self.mode_transition = {
            "name": "模式之間的過渡期", 
            "duration": self.parse_duration(10), 
            "zone_data": [
                {"mcu_id": i, "pressure": preset_pressure} for i in range(1, 13)    
            ]
        }
        # 定義一個完整DO-L循環
        self.message_modes = [
            self.mode_turn_left,
            self.mode_transition,
            self.mode_massage_2dot5min_stage1,
            self.mode_massage_2dot5min_stage2,
            self.mode_transition,
            self.mode_turn_right,
            self.mode_transition,
            self.mode_massage_2dot5min_stage1,
            self.mode_massage_2dot5min_stage2,
            self.mode_transition
        ]
    
    def config(self, params={}):
        if params.get("duration_seconds"):
            self.duration_seconds = params.get("duration_seconds")
        if params.get("preset_pressure"):
            self.preset_pressure = params.get("preset_pressure")
        self.build_mode_infos()
        
    def parse_duration(self, duration_seconds):
        if os.environ.get("ENV").lower() == 'test': # 請在.env改
            return 5
        else:
            return duration_seconds

        

    def _timer_callback(self, timer, callback_data):
        """
        callback最主要是控制timer的狀態
        當收到DO-L的操作時，就要控制timer的狀態
        """
        # timer有在跑時，才要monitor是否被stop/pause (避免無窮迴圈)
        if timer.state == TimerState.RUNNING:
            if self.is_stop_clicked:
                logger.info(" DO-L press stop buttom")
                timer.stop()
            elif self.is_pause_clicked:
                logger.info(" DO-L press pause buttom")
                timer.pause()
            elif self.is_resume_clicked:
                logger.info(" DO-L press resume buttom")
                timer.resume()
        elif timer.state == TimerState.STOPPED:
            logger.info(" DO-L stop callback finished")

    """
    跑一個完整按摩循環流程 
    包含左翻 > 20分鐘按摩 > 右翻 > 20分鐘按摩的循環
    """
    def _run_massage_flow(self):
        logger.info(f"DO-L one cycle starting ...")
        ret = {
            'write_modbus_results': []
        }
        cycle_start_time = time.time()
        acc_seconds = 0 # 累積秒數
        for message_mode in self.message_modes:
            
            if self.is_stop_clicked:
                logger.info(" break DOL")
                break
            
            # 每個模式在運行時，都會是一個timer (因為有pause/resume的需求)
            timer = CountdownTimer(
                duration_seconds=message_mode["duration"],
                interval_seconds=1,
                callback=self._timer_callback,
                user_data={"name": message_mode["name"]},
                logger=logger
            )   
            timer.start()

            # 寫入 modbus
            if self.modbus_client:
                with self.modbus_lock:
                    for zone_info in message_mode["zone_data"]:
                        try:
                            self.modbus_client.write_register(1, zone_info["pressure"], unit=zone_info["mcu_id"])
                            write_status = 'success'
                        except Exception as e:
                            logging.error(f"寫入 MCU {zone_info['mcu_id']} 時發生錯誤: {e}")
                            write_status = 'failed'
                    
                        ret['write_modbus_results'].append({
                            "id": zone_info["mcu_id"],
                            "pressure": zone_info["pressure"],
                            "status": write_status
                        })

            # # 更新 variable_data.json 檔
            # # write_zone_json({zone_info["mcu_id"]: {"pressure": 0}})
            
            """
            這裡主要控制DO-L的流程
            """
            while True:
                time.sleep(1)
                acc_seconds += 1

                if self.is_stop_clicked:
                    break

                if timer.is_finished():
                    logger.info(f" timer finished, name={message_mode['name']}")
                    break
            
            timer.destroy()
        
        logger.info(f"DO-L one cycle finished.")
        ret['acc_seconds'] = acc_seconds
        ret['cycle_start_time'] = cycle_start_time
        return ret
    
    def _dol_timer_callback(self, timer, callback_data):
        self._timer_callback(timer, callback_data)

    def start(self):
        """
        開始動態卸載（Dynamic Off Loading）
        :return: None
        """
        try:
            if self.is_dol_processing:
                logger.warning("DOL is processing! Please stop it first.")
                abort(400, detail="DOL is processing! Please stop it first.")

            logger.info(f"DO-L starts ..., duration={self.duration_seconds} seconds.")
            
            self.is_dol_processing = True
            self.is_pause_clicked = False
            self.is_stop_clicked = False

            # 總時間還沒到就一直循環 (最外層的總按摩時間也需要timer)
            dol_timer = CountdownTimer(
                duration_seconds=self.duration_seconds,
                interval_seconds=5,
                callback=self._timer_callback, # 共用一個callback
                user_data={
                    "name": "DO-L total timer",
                    "time_elapsed": 0, # 不受事件影響的總時間
                    "dol_elpased": 0   # 只計算正在按摩的總時間
                },
                
            ) 
            dol_timer.start()

            # 總時間還沒到就一直循環
            # thread = threading.Thread(target=self._run_massage_flow, args=(dol_timer,))
            thread = threading.Thread(target=self._run_massage_flow)
            thread.start()
                
            # while get_remaining_time(total_start_time, self.duration_seconds)['remaining_seconds'] > 0:
            #     result_info = self._run_massage_flow()
            #     result_info["acc_seconds"] += result_info["acc_seconds"]
        
            logger.info(f"DO-L started")
        except Exception as e:
            abort(400, detail=f"DO-L start failed: {e}")
        finally:
            self.is_dol_processing = False
            self.is_pause_clicked = False
            self.is_stop_clicked = False

    def pause(self):
        self.is_pause_clicked = True 

    def stop(self):
        self.is_stop_clicked = True

    def resume(self):
        self.is_resume_clicked = True        

