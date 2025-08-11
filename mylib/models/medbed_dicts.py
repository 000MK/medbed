# TODO: should refactor as dataclass

# -------------------------
# 定義各模式的站台
# -------------------------
custom_modes = {
    "immersion": list(range(1, 16)),  # 全站
    "custom_A": [14, 15],
    "custom_B": [1, 2, 3, 4, 7, 8, 9, 10],
    "custom_C": [5, 6, 11, 12],
    "custom_D": [13]
}

# -------------------------
# 記憶各模式的壓力設定 (預設值)
# -------------------------
pressure_default_value = {
    "immersion": 26,
    "custom_A": 26,
    "custom_B": 26,
    "custom_C": 26,
    "custom_D": 26
}

zone_data = {
    "body_ball_1": 26,
    "body_ball_2": 26,
    "body_ball_3": 26,
    "body_ball_4": 26,
    "body_ball_5": 26,
    "body_ball_6": 26,
    "body_ball_7": 26,
    "body_ball_8": 26,
    "body_ball_9": 26,
    "body_ball_10": 26,
    "body_ball_11": 26,
    "body_ball_12": 26,
    "body_ball_13": 26,
    "body_ball_14": 26,
    "body_ball_15": 26,
  }