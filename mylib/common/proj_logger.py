import sys
import logging
import json, os
import time
from concurrent_log_handler import ConcurrentRotatingFileHandler


# -------------------------
# Constant 
# -------------------------
LOGS_ROOT = os.environ.get("LOGS_ROOT", "logs")


# -------------------------
# 設定 logging
# -------------------------
logger = logging.getLogger()
logger.setLevel(logging.INFO)
log_filepath = os.path.join(LOGS_ROOT, "medbed.log")
print(f"log_filepath: {log_filepath}")

file_handler = ConcurrentRotatingFileHandler(
    log_filepath,
    mode="a", 
    maxBytes=10*1024*1024, 
    backupCount=5, 
    encoding="utf-8"
)
stream_handler = logging.StreamHandler(sys.stdout)
formatter = logging.Formatter('%(asctime)s [%(levelname)s] %(message)s', '%Y-%m-%d %H:%M:%S')
file_handler.setFormatter(formatter)
stream_handler.setFormatter(formatter)
logger.addHandler(file_handler)
logger.addHandler(stream_handler)
