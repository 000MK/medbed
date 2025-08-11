import os, platform
class ProjConstant:
    PROJ_NAME = "medbed"

    APP_ROOT = f'/home/user/service/{PROJ_NAME}'
    LOGS_ROOT = f'/home/user/data/{PROJ_NAME}/logs'
    if platform.system() in ['Darwin']:
        APP_ROOT = f'/usr/local/projects/{PROJ_NAME}'
        LOGS_ROOT = f'/usr/local/projects/{PROJ_NAME}/logs'

    elif platform.system() == 'Windows':
        APP_ROOT = f'c:\\home\\user\\service\\{PROJ_NAME}'
        LOGS_ROOT = f'c:\\home\\user\\data\\{PROJ_NAME}\\logs'

    else:
        APP_ROOT = f'/home/user/service/{PROJ_NAME}'
        LOGS_ROOT = f'/home/user/data/{PROJ_NAME}/logs'

    