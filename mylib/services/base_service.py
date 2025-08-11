import os, re
from werkzeug.exceptions import HTTPException, BadRequest
from flask import abort
from typing import Dict, List
from pymodbus.client.sync import ModbusSerialClient
from mylib.utils.SystemCommandUtil import SystemCommandUtil
from mylib.managers.my_modbus_client import modbus_client as client

class BaseService:

    @classmethod
    def exec_command(cls, linux_cmd: str) -> Dict[str, List[str]]:
        """
        執行Linux命令
        """
        return SystemCommandUtil.exec(linux_cmd)

    