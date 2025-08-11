import json
from mylib.managers.my_modbus_client import modbus_client as client
from load_env import proj_root


# -------------------------
# 小工具
# -------------------------
def load_json(filepath):
    with open(filepath, "r", encoding="utf-8") as f:
        return json.load(f)

def save_json(filepath, data):
    with open(filepath, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

def write_zone_register(value, mcu_id):
    for i in range (7,20): # 將值寫入zone寄存器
        client.write_register(1, value, unit=mcu_id)

        
def write_zone_json(body_ball_dict, cavity=None, heel_float=None):
    """
    body_ball_dict: 格式為 { "body_ball_1": 30, "body_ball_2": 28, ... }
    cavity: List[int]，指定哪些 mcu_id 要設為 cavity（pressure=0, iscavity=True）
    heel_float: bool，若為 True 則將 mcu_id=13 的 isheelfloat 設為 True
    """
    json_data = load_json(f"{proj_root}/static/js/common/variable_data.json")
    zone_list = json_data.get("zone_data", [])

    # print("cavity: ", cavity)
    # print("heel_float: ", heel_float)

    for zone in zone_list:
        mcu_id = zone.get("mcu_id")

        # ----- cavity 設定 -----
        if cavity is not None and mcu_id in cavity:
            zone["pressure"] = 0
            zone["iscavity"] = True
        elif cavity is not None:
            zone["iscavity"] = False  # 只有當 cavity 有指定才重設

        # ----- heel_float 設定 -----
        if heel_float is not None and mcu_id == 13:
            zone["isheelfloat"] = bool(heel_float)
            if heel_float is True:
                zone["pressure"] = 0
        elif heel_float is not None and mcu_id == 13:
            zone["isheelfloat"] = False

        # ----- 壓力更新（非 cavity / heel_float 狀況） -----
        key = f"body_ball_{mcu_id}"
        if key in body_ball_dict and not zone.get("iscavity") and not zone.get("isheelfloat"):
            zone["pressure"] = body_ball_dict[key]

    json_data["zone_data"] = zone_list
    save_json(f"{proj_root}/static/js/common/variable_data.json", json_data)