$(document).ready(function(){
    //重新整理回index
    
    if (performance.navigation.type === 1) {
        if (window.location.pathname === "/setting") {
            window.location.href = "/";
        }
    }
        

    if (window.location.pathname === "/setting") {
        $("#checkbox").prop("checked", true);
    } else {
        $("#checkbox").prop("checked", false);
    }

    // 點擊 toggle 後延遲跳轉
    $("#toggle").click(function(){
        setTimeout(function(){
            if (window.location.pathname === "/setting") {
                location.href = "/";
            } else {
                location.href = "/setting";
            }
        }, 400);
    });
});