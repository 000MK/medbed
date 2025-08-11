import time
import threading

from enum import Enum

class TimerState(Enum):
    INIT = (0, 'init')
    STARTED = (1, 'started')
    RUNNING = (2, 'running')
    PAUSED = (3, 'paused')
    FINISHED = (4, 'finished')
    STOPPED = (5, 'stopped')

    # arg的順序，就是enum的(int, str)
    def __init__(self, code, name):
        self._code = code
        self._name = name

    @property
    def code(self):
        return self._code

    @property
    def name(self):
        return self._name

class CountdownTimer:
    """
    A countdown timer with optional callback and user data.

    :param duration_seconds: The duration of the countdown in seconds
    :param interval_seconds: The interval between updates in seconds
    :param callback: Optional callback function to be called when the countdown finishes
    :param user_data: Optional user data to be passed to the callback function
    """
    def __init__(self, 
        duration_seconds, 
        interval_seconds=1,
        callback=None, 
        user_data=None,
        logger=None):
        
        self.original_duration = duration_seconds
        self.duration = duration_seconds
        self.interval_seconds = interval_seconds
        self.callback = callback
        self.user_data = user_data
        self.logger = logger

        self.remaining = duration_seconds
        self.state = TimerState.INIT
        self._start_time = None
        self._pause_time = None
        self._thread = None
        self._stop_event = threading.Event()

    def _run(self, stop_event):
        self._start_time = time.time()
        while self.remaining > 0 and not self._stop_event.is_set():
            time.sleep(self.interval_seconds)
            if self.state == TimerState.RUNNING:
                self.remaining -= self.interval_seconds
                self._callback() # callback for RUNNING
                if self.remaining <= 0:
                    self.state = TimerState.FINISHED
                    break
        if self.state == TimerState.FINISHED:
            self._callback() # callback for FINISHED
    
    def _callback(self):
        if self.callback:
            callback_data = {
                'state': self.state.name,
                'remaining': self.remaining,
                'duration': self.duration,
                'user_data': self.user_data
            }
            self.__LOG__(f"... CountdownTimer run callback: callback_data={callback_data}")
            self.callback(self, callback_data)

    def start(self):
        if self.state in {TimerState.INIT, TimerState.STOPPED}:
            self._stop_event.clear()
            self._thread = threading.Thread(
                                target=self._run, 
                                args=(self._stop_event,)
                            )
            self.state = TimerState.STARTED
            self._callback() # callback for STARTED
            self.state = TimerState.RUNNING
            self._thread.start()

    def pause(self):
        if self.state == TimerState.RUNNING:
            self._pause_time = time.time()
            self.duration = self.remaining
            self.state = TimerState.PAUSED
            self._callback() # callback for PAUSED

    def resume(self):
        if self.state == TimerState.PAUSED:
            self._start_time = time.time()
            self.state = TimerState.RUNNING

    def stop(self):
        self.state = TimerState.STOPPED
        if self._thread and self._thread.is_alive():
            self._stop_event.set()
            #self._thread.join()  # 等待線程結束 (發生: cannot join current thread)
            self._thread = None
        # self.remaining = self.duration

        # if self._stop_event.is_set():
        #     self._callback()
        
        self.remaining = self.original_duration
        self._stop_event.clear()

        self._callback()

    def is_finished(self):
        """timer是否有完整的跑完
        """
        return self.state in { TimerState.FINISHED, TimerState.STOPPED }
    
    def is_available(self):
        """timer是否可以開始 
            就是沒有任何已跑過的狀態
        """
        return self.state in { TimerState.INIT, TimerState.STOPPED }

    def destroy(self):
        self.stop()

    def __LOG__(self, msg):
        if self.logger:
            self.logger.info(msg)
        else:
            print(msg)