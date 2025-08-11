import time
import gpiod
from gpiod.line import Direction, Bias, Value

# GPIO 定義
button_led_map = {17: 23, 27: 24, 22: 7, 5: 16}
message_map    = {
    17: 'mobility',
    27: 'immersion',
    22: 'custom_immersion',
    5:  'DOL'
}
message_button = {v: k for k, v in message_map.items()}

# 防跳動與輪詢間隔
DEBOUNCE = 0.2  # 秒
POLL_INT = 0.01 # 秒

# 全域變數
socketio      = None
_chip         = None
_request      = None
_prev_states  = {}
_last_times   = {}

def init_gpio(sio):
    global socketio, _chip, _request, _prev_states, _last_times
    socketio = sio
    # 開啟 gpiochip
    _chip = gpiod.Chip('/dev/gpiochip4')
    # 建立 config dict
    config = {}
    for btn, led in button_led_map.items():
        config[btn] = gpiod.LineSettings(
            direction=Direction.INPUT,
            bias=Bias.PULL_UP
        )
        config[led] = gpiod.LineSettings(
            direction=Direction.OUTPUT,
            output_value=Value.ACTIVE
        )
    # 批次申請所有線
    _request = _chip.request_lines(config=config, consumer='app')

    # 初始化狀態與時間
    now = time.monotonic()
    for btn in button_led_map:
        _prev_states[btn] = _request.get_value(btn)
        _last_times[btn]  = now - DEBOUNCE

    # 示範：預設點亮第一個 LED
    first_btn = next(iter(button_led_map))
    _request.set_value(button_led_map[first_btn], Value.INACTIVE)

    # 啟動背景輪詢
    socketio.start_background_task(_poll)

def _poll():
    """背景輪詢按鈕狀態並切換 LED、廣播事件"""
    global _prev_states, _last_times
    while True:
        now = time.monotonic()
        for btn, led in button_led_map.items():
            val = _request.get_value(btn)
            # 偵測由高(1)→低(0) 的按下事件，並去抖
            if (_prev_states[btn] == Value.INACTIVE and
                val == Value.ACTIVE and
                (now - _last_times[btn]) >= DEBOUNCE):
                _last_times[btn] = now
                # 關閉所有 LED
                for l in button_led_map.values():
                    _request.set_value(l, Value.ACTIVE)
                # 點亮目前模式 LED
                _request.set_value(led, Value.INACTIVE)
                # 廣播前端事件
                socketio.emit('mode_changed', {'mode': message_map[btn]})
            _prev_states[btn] = val
        socketio.sleep(POLL_INT)

def set_mode(mode):
    """外部呼叫：根據前端觸控切換 LED"""
    btn = message_button.get(mode)
    if btn is None:
        return
    for l in button_led_map.values():
        _request.set_value(l, Value.ACTIVE)
    _request.set_value(button_led_map[btn], Value.INACTIVE)

def cleanup_gpio():
    """釋放所有資源"""
    global _request, _chip
    if _request:
        _request.release()
    if _chip:
        _chip.close()
