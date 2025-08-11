##############################################################################
#             eeeeeeeeeeee    nnnn  nnnnnnnn vvvvvvv           vvvvvvv
#           ee::::::::::::ee  n:::nn::::::::nnv:::::v         v:::::v
#          e::::::eeeee:::::een::::::::::::::nnv:::::v       v:::::v
#         e::::::e     e:::::enn:::::::::::::::nv:::::v     v:::::v
#         e:::::::eeeee::::::e  n:::::nnnn:::::n v:::::v   v:::::v
#         e:::::::::::::::::e   n::::n    n::::n  v:::::v v:::::v
#         e::::::eeeeeeeeeee    n::::n    n::::n   v:::::v:::::v
#         e:::::::e             n::::n    n::::n    v:::::::::v
#         e::::::::e            n::::n    n::::n     v:::::::v
#  ......  e::::::::eeeeeeee    n::::n    n::::n      v:::::v
#  .::::.   ee:::::::::::::e    n::::n    n::::n       v:::v
#  ......     eeeeeeeeeeeeee    nnnnnn    nnnnnn        vvv
##############################################################################
##
# Note! Must the first line!
##
import load_env




# import eventlet
# 一定要在 import threading/Flask 之前做 monkey patch
# eventlet.monkey_patch()

from flask import Flask, render_template,  jsonify, request
from flask import Flask, send_from_directory, Response, abort
import os
from flask_restx import Api
from flask_socketio import SocketIO
from modbus import modbus_loop, modbus_loop_sim
import time
from dotenv import load_dotenv
# import GPIO

# 環境變數
# env_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.env')
# load_dotenv(env_path)

# from redis import Redis, RedisError

app = Flask(__name__)
# redis_client = Redis(host="localhost", port=6379, db=0, decode_responses=True)
SVG_DIRECTORY = 'svgs'
socketio = SocketIO(app, cors_allowed_origins="*", async_mode="eventlet")

# 註冊 blueprint
from app_api import api_bp
app.register_blueprint(api_bp)

@app.route("/")
def home():
    return render_template("index.html")

@app.route("/setting")
def setting():
    return render_template("setting.html")



@app.route('/get_svg/<filename>')
def get_svg(filename):
    file_path = os.path.join(SVG_DIRECTORY, filename)
    
    # 檢查檔案是否存在
    if not os.path.exists(file_path):
        abort(404)  # 如果檔案不存在，返回 404 錯誤

    # 讀取檔案內容
    with open(file_path, 'r') as svg_file:
        svg_content = svg_file.read()
    
    # 返回 SVG 內容並設置正確的 Content-Type
    return Response(svg_content, content_type='image/svg+xml')

# 前端傳輸mode API
@socketio.on('switch_mode')
def on_switch_mode(data): 
    mode = data.get('mode')
    # GPIO.set_mode(mode)
       
if __name__ == "__main__":
    # socketio.start_background_task(modbus_loop, socketio) # 上機
    socketio.start_background_task(modbus_loop_sim, socketio) # 模擬
    # GPIO.init_gpio(socketio)
    try:
        socketio.run(app, debug=False, port=5030, host="0.0.0.0", use_reloader=False)
    finally:
        # GPIO.cleanup_gpio()
        print("服務關閉")
