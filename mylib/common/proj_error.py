
class ProjError(Exception):
    def __init__(self, 
        code: int, 
        message: str
    ):
        """
        @param code: HTTP status code
        @param message: Error message
        """
        self.code = code
        self.message = message
    
    def to_dict(self):
        return {
            "code": self.code,
            "message": self.message
        }
    
    





  
