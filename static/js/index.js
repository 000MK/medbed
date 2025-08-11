// 將 Flask 產生的圖片 URL 存成 JS 全域變數
const IMAGE_PATHS = {
  mobility_active:
    "/static/img/MODE_OPTIONS_OK/MOBILITY/item/BUTTON-MOB-ACTIVE.svg",
  mobility_inactive: "/static/img/MODE_OPTIONS_OK/MOBILITY/item/BUTTON-MOB.svg",
  immersion_active:
    "/static/img/MODE_OPTIONS_OK/IMMERSION/item/BUTTON-IMM-ACTIVE.svg",
  immersion_inactive: "/static/img/MODE_OPTIONS_OK/IMMERSION/item/BUTTON-IMM.svg",
  custom_immersion_active:
    "/static/img/MODE_OPTIONS_OK/CUSTOM_IMMERSION/item/BUTTON-CUSTIMM-ACTIVE.svg",
  custom_immersion_inactive:
    "/static/img/MODE_OPTIONS_OK/CUSTOM_IMMERSION/item/BUTTON-CUSTIMM.svg",
  cavity: "/static/img/CAVITY+HEELFLOAT_FUNCTIONS_OK/CAVITY/item/BUTTON-CAVITY.svg",
  cavity_unavailable:
    "/static/img/CAVITY+HEELFLOAT_FUNCTIONS_OK/CAVITY/item/BUTTON-CAVITY-UNAVAILABLE.svg",
  heel_float:
    "/static/img/CAVITY+HEELFLOAT_FUNCTIONS_OK/HEELFLOAT/item/BUTTON-HEELFLOAT.svg",
  heel_float_active:
    "/static/img/CAVITY+HEELFLOAT_FUNCTIONS_OK/HEELFLOAT/item/BUTTON-HEELFLOAT-ACTIVE.svg",
  heel_float_unavailable:
    "/static/img/CAVITY+HEELFLOAT_FUNCTIONS_OK/HEELFLOAT/item/BUTTON-HEELFLOAT-UNAVAILABLE.svg",
  creat_on:
    "/static/img/CAVITY+HEELFLOAT_FUNCTIONS_OK/CAVITY/item/BUTTON-CREATE-ON.svg",
  background_zone_mob: "/static/img/ZONES_OK/ZONE-MOB.svg",
  background_zone_imm: "/static/img/ZONES_OK/ZONE-IMM.svg",
  background_zone_custimm: "/static/img/ZONES_OK/ZONE-CUSTIMM.svg",
  button_dol: "/static/img/MODE_OPTIONS_OK/DOL/item/BUTTON-DOL-ACTIVE.svg",
  dol_inactive: "/static/img/MODE_OPTIONS_OK/DOL/item/BUTTON-DOL.svg",
  reset: "/static/img/SETTING_OK/reset.svg",
  reposition_start: "/static/img/TIMER_FUNCTION_OK/item/BUTTON-START-REPO.svg",
  locked: "/static/img/BASICS_OK/item/LOCKED.svg",
  unlocked: "/static/img/BASICS_OK/item/UNLOCKED.svg",
  mute_nolight: "/static/img/MUTE_BUTTON_OK/mute_nolight.svg",
  mute_white: "/static/img/MUTE_BUTTON_OK/mute_white.svg",
  mute_low_pressure_yellow: "/static/img/MUTE_BUTTON_OK/mute_low_pressure_yellow.svg",
  mute_low_pressure_nolight: "/static/img/MUTE_BUTTON_OK/mute_low_pressure_nolight.svg"

};

// 補0
function pad(n) {
  return n < 10 ? "0" + n : n;
}

//-----------------------------------------------//
// 取得 zone 1 ~ 14 更新畫面
//-----------------------------------------------//
let heel_float_lock_data;
async function get_zone_data(res) {
  // const res = await $.get("/api/zone/get_all_data");
  // for (const [key, value] of Object.entries(res)) {
  //   $("#" + key).text(pad(parseFloat(value).toFixed(1)));
  // }

  return res; // 回傳整個物件
}

// 取得剩餘時間並更新畫面
let timerInterval = null; // 檢查倒數是否在使用中(避免重複計時)
function updateTimerGeneric(apiUrl, hourSelector, minuteSelector) {
  return $.get(apiUrl).then(function (res) {
    const h = parseInt(res.hours);
    const m = parseInt(res.minutes);
    const s = parseInt(res.seconds);

    const totalSeconds = h * 3600 + m * 60 + s;

    // ✅ 判斷是否時間歸零（不要再進位）
    if (res.done || totalSeconds <= 0) {
      $(hourSelector).text("00");
      $(minuteSelector).text("00");
      $("#dol_time_text2").text("00");
    } else {
      // ✅ 正常進位邏輯
      const displayMinutes = Math.ceil(totalSeconds / 60); // ex: 89s -> 2min
      const displayHours = Math.floor(displayMinutes / 60); // ex: 121min -> 2h
      const displayMins = displayMinutes % 60; // ex: 121min -> 1min

      $(hourSelector).text(pad(displayHours));
      $(minuteSelector).text(pad(displayMins));
    }

    return res;
  });
}

// block test
let cavity = false;
let heel_float = false;
function block_button(status) {
  // 禁用
  if (status) {
    // A
    $(".plus_torso").css("pointer-events", "none");
    $(".minus_torso").css("pointer-events", "none");
    // B
    $(".plus_pelvis").css("pointer-events", "none");
    $(".minus_pelvis").css("pointer-events", "none");
    // C
    $(".plus_legs").css("pointer-events", "none");
    $(".minus_legs").css("pointer-events", "none");
    // D
    $(".plus_heel").css("pointer-events", "none");
    $(".minus_heel").css("pointer-events", "none");
  } else {
    // A
    $(".plus_torso").css("pointer-events", "auto");
    $(".minus_torso").css("pointer-events", "auto");
    // B
    $(".plus_pelvis").css("pointer-events", "auto");
    $(".minus_pelvis").css("pointer-events", "auto");
    // C
    $(".plus_legs").css("pointer-events", "auto");
    $(".minus_legs").css("pointer-events", "auto");
    // D
    $(".plus_heel").css("pointer-events", "auto");
    $(".minus_heel").css("pointer-events", "auto");
  }
}
$(document).ready(function () {
  //-----------------------------------------------//
  // 載入預設：
  //-----------------------------------------------//
  blockUI();
  console.log("初始化");
  // 預設 mobility 為反白
  $("#mobility").attr("src", IMAGE_PATHS.mobility_active);
  $("#immersion").attr("src", IMAGE_PATHS.immersion_inactive);

  // 預設隱藏
  $(
    "#immersion_value, #immersion_mmHg, #immersion_plus, #immersion_minus, #immersion_value_text, #immersion_head, #immersion_body, #immersion_feet"
  ).hide();
  $(
    "#value_torso, #plus_torso, #minus_torso, #value_pelvis, #text_pelvis, #plus_pelvis, #minus_pelvis"
  ).hide();
  $(
    "#value_legs, #text_legs, #plus_legs, #minus_legs, #value_heel, #text_heel, #plus_heel, #minus_heel"
  ).hide();
  $(
    "#DOL_ACTIVE, #dol_white, #dol_time, #dol_h, #dol_plus, #dol_minus, #dol_start ,#dol_time_text, #dol_time_text1, #dol_time_text2"
  ).hide();
  $(
    "#reposition, #reposition_time, #reposition_time_text1, #reposition_time_text2, #reposition_h, #reposition_start, #button_color"
  ).hide();
  $(
    "#pod1, #pod2, #pod3, #pod4, #pod5, #pod6, #pod7, #pod8, #pod9, #pod10, #pod11, #pod12,#custom_immersion_cyl_value_text, #pod13, #pod14"
  ).hide();
  $(
    "#immersion_cyl_value_text, #immersion_ball_value_text, #custom_immersion_ball_value_text"
  ).hide();
  $(
    "#immersion_ball_1, #immersion_ball_2, #immersion_ball_3, #immersion_ball_4, #immersion_ball_5, #immersion_ball_6, #immersion_ball_7, #immersion_ball_8, #immersion_ball_9, #immersion_ball_10, #immersion_ball_11, #immersion_ball_12"
  ).hide();
  $(
    "#custom_immersion_ball_1, #custom_immersion_ball_2, #custom_immersion_ball_3, #custom_immersion_ball_4, #custom_immersion_ball_5, #custom_immersion_ball_6, #custom_immersion_ball_7, #custom_immersion_ball_8, #custom_immersion_ball_9, #custom_immersion_ball_10, #custom_immersion_ball_11, #custom_immersion_ball_12"
  ).hide();
  // get_zone_data();
  // updateSvgColorByValue("mobility");

  unblockUI();
  //-----------------------------------------------//
  // 當按下 Mobility 按鈕時：
  //-----------------------------------------------//
  $("#mobility").click(function (res) {
    $.ajax({
      url: "/api/mobility",
      type: "POST",
      success: function (response) {
        console.log("Mobility 呼叫成功", response);
        $("#immersion_value_text").text(pad(res.pressure));
        // get_zone_data();
        // updateSvgColorByValue("mobility");
        // alert("Mobility 呼叫成功");
        // 圖片轉換
        $("#mobility").attr("src", IMAGE_PATHS.mobility_active);
        $("#immersion").attr("src", IMAGE_PATHS.immersion_inactive);
        $("#custom_immersion").attr(
          "src",
          IMAGE_PATHS.custom_immersion_inactive
        );
        $("#cavity").attr("src", IMAGE_PATHS.cavity_unavailable);
        $("#heel_float").attr("src", IMAGE_PATHS.heel_float_unavailable);
        $("#main_bed_container").css(
          "background-image",
          "url('" + IMAGE_PATHS.background_zone_mob + "')"
        );

        // 顯示
        $("#cyl_value, #body_ball_value, #feet_ball_value").show();
        $("#mmHg_value_text, #text_mmHg").show();
        // 隱藏
        $(
          "#pod1, #pod2, #pod3, #pod4, #pod5, #pod6, #pod7, #pod8, #pod9, #pod10, #pod11, #pod12, #pod13, #pod14"
        ).hide();
        $(
          "#immersion_value, #immersion_mmHg, #immersion_plus, #immersion_minus, #immersion_value_text, #immersion_head, #immersion_body, #immersion_feet"
        ).hide();
        $(
          "#value_torso, #plus_torso, #minus_torso, #value_pelvis, #text_pelvis, #plus_pelvis, #minus_pelvis"
        ).hide();
        $(
          "#value_legs, #text_legs, #plus_legs, #minus_legs, #value_heel, #text_heel, #plus_heel, #minus_heel"
        ).hide();
        $(
          "#DOL_ACTIVE, #dol_white, #dol_time, #dol_h, #dol_plus, #dol_minus, #dol_start ,#dol_time_text, #dol_time_text1, #dol_time_text2"
        ).hide();
        $(
          "#reposition, #reposition_time, #reposition_time_text1, #reposition_time_text2, #reposition_h, #reposition_start"
        ).hide();
        // 禁用
        $(".cavity").css("pointer-events", "none");
        $(".heel_float").css("pointer-events", "none");
      },
      error: function (xhr, status, error) {
        console.error("Mobility 呼叫失敗", error);
        alert("Mobility 呼叫失敗: " + error);
      },
    });
  });
  //-----------------------------------------------//
  // 當按下 Immersion 按鈕時：
  //-----------------------------------------------//
  $("#immersion").click(function () {
    currentMode = "immersion";
    selectedPods = [];
    selectedImmersionParts = [];
    exitCreateMode();

  // 先 GET immersion_default
  $.get("/api/immersion", function(data){
    const newVal = data.immersion_default;
    $("#immersion_value_text").text(newVal);
    // 根據數值設定文字顏色
    if (newVal > 26 && newVal <= 80) {
      $("#immersion_value_text").css("color", "yellow");
    } else {
      $("#immersion_value_text").css("color", "white");
    }

    // 呼叫 POST，將 immersion 重設為 immersion_default
    $.ajax({
      url: "/api/immersion",
      type: "POST",
      contentType: "application/json",
      data: JSON.stringify({
        pressure: newVal,
        set_default: false  // 不更新預設值，只更新當前值
      }),
      success: function(response){
        console.log("Immersion 重設為預設值成功，新值：", newVal, "response: ", response);
      },
      error: function(xhr, status, error){
        console.error("Immersion 重設失敗", error);
        alert("Immersion 重設失敗: " + error);
      }
    });
  });

    // 圖片轉換
    $("#mobility").attr("src", IMAGE_PATHS.mobility_inactive);
    $("#immersion").attr("src", IMAGE_PATHS.immersion_active);
    $("#custom_immersion").attr("src", IMAGE_PATHS.custom_immersion_inactive);
    $("#cavity").attr("src", IMAGE_PATHS.cavity);
    $("#heel_float").attr("src", IMAGE_PATHS.heel_float);
    $("#main_bed_container").css(
      "background-image",
      "url('" + IMAGE_PATHS.background_zone_imm + "')"
    );

    // 顯示
    $(
      "#immersion_value, #immersion_mmHg, #immersion_plus, #immersion_minus, #immersion_value_text"
    ).show();
    $(
      "#reposition, #reposition_time, #reposition_time_text1, #reposition_time_text2, #reposition_h, #reposition_start"
    ).show();
    // 隱藏
    $(
      "#pod1, #pod2, #pod3, #pod4, #pod5, #pod6, #pod7, #pod8, #pod9, #pod10, #pod11, #pod12, #custom_immersion_ball_value, #custom_immersion_cyl_value, #custom_immersion_feet_ball_value, #pod13, #pod14"
    ).hide();
    $("#mmHg_value_text, #text_mmHg").hide();
    $("#cyl_value, #body_ball_value, #feet_ball_value").hide();
    $(
      "#value_torso, #plus_torso, #minus_torso, #value_pelvis, #text_pelvis, #plus_pelvis, #minus_pelvis"
    ).hide();
    $(
      "#value_legs, #text_legs, #plus_legs, #minus_legs, #value_heel, #text_heel, #plus_heel, #minus_heel"
    ).hide();
    $(
      "#DOL_ACTIVE, #dol_white, #dol_time, #dol_h, #dol_plus, #dol_minus, #dol_start , #dol_time_text, #dol_time_text1, #dol_time_text2"
    ).hide();
    $(
      "#immersion_head, #immersion_body, #immersion_feet"
    ).hide();
    $("#button_color").hide();
    // 取消禁用
    $(".cavity").css("pointer-events", "auto");
    $(".heel_float").css("pointer-events", "auto");
  });

// 長按immersion +/- 設定
let immersionTimeout;
let immersionInterval;

function sendImmersionUpdate(newVal) {
  var data = { pressure: newVal };
  $.ajax({
    url: "/api/immersion",
    type: "POST",
    contentType: "application/json",
    data: JSON.stringify(data),
    success: function (response) {
      console.log("Immersion 呼叫成功，新值：", newVal, "response: ", response);
      get_zone_data();
    },
    error: function (xhr, status, error) {
      console.error("Immersion 呼叫失敗", error);
      alert("Immersion 呼叫失敗: " + error);
    },
  });
}

function updateImmersion(diff) {
  let current = parseInt($("#immersion_value_text").text());
  let newVal = current + diff;
  if (newVal < 0 || newVal > 80) return;

  if (newVal > 26 && newVal <= 80) {
    $("#immersion_value_text").css("color", "yellow");
  } else {
    $("#immersion_value_text").css("color", "white");
  }

  $("#immersion_value_text").text(pad(newVal));
  sendImmersionUpdate(newVal);
}

function ImmersionButton(selector, diff, radius) {
  $(selector).on("mousedown touchstart", function (e) {
    e.preventDefault();

    $(this).css({
      "background-color": "white",
      "transition": "background-color 0.3s ease",
      [radius]: "20px",
    });

    updateImmersion(diff);

    immersionTimeout = setTimeout(() => {
      immersionInterval = setInterval(() => {
        updateImmersion(diff);
      }, 200);
    }, 300);
  });

  $(selector).on("mouseup mouseleave touchend", function () {
    clearTimeout(immersionTimeout);
    clearInterval(immersionInterval);
    $(this).css("background-color", "");
  });
}

ImmersionButton("#immersion_plus", 2, "border-bottom-left-radius");
ImmersionButton("#immersion_minus", -2, "border-bottom-right-radius");

//------------------------------------------------//
  // Immersion count down
  // 倒數start
  let isReset = false;
  let timerInterval = null;
  
  $("#reposition_start").on("click", function () {

    const apiUrl = "/api/immersion/count_down";
    const hour = "#reposition_time";
    const minutes = "#reposition_time_text2";
  
    if (!isReset) {
      // Start 模式：開始倒數
      $.post(apiUrl, function () {
        if (timerInterval !== null) {
          clearInterval(timerInterval);
        }
  
        timerInterval = setInterval(() => {
          updateTimerGeneric(apiUrl, hour, minutes).then((res) => {
            if (res.done) {
              clearInterval(timerInterval);
              timerInterval = null;
              alert("倒數完成！");
              $("#reposition_start").attr("src", IMAGE_PATHS.reposition_start);
              isReset = false;
            }
          });
        }, 1000);
      });
  
      // 切換圖示為 reset
      $("#reposition_start").attr("src", IMAGE_PATHS.reset);
      isReset = true;
    } else {
      // Reset 模式：停止倒數 + 還原時間
      if (timerInterval !== null) {
        clearInterval(timerInterval);
        timerInterval = null;
      }
  
      // 還原畫面時間為初始值 2 小時（依實際格式調整）
      $(hour).text("02");
      $(minutes).text("00");
  
      // 切換圖示為 start
      $("#reposition_start").attr("src", IMAGE_PATHS.reposition_start);
      isReset = false;
    }
  });

  //reposition_start的按鈕背景
  function repositionstartclick(selector){
    $(selector).click(function(){    
      $(this).css({
        "background-color": "white",
        "border-bottom-left-radius": "22px",
        "border-bottom-right-radius": "22px",
        "transition": "background-color 0.3s ease-in"
      });
      setTimeout(() => {
        $(this).css({
          "background-color": "",
        });
      }, 200);
    });
  }
  repositionstartclick("#reposition_start");

  //-----------------------------------------------//
  // 當按下 Custom Immersion 按鈕時：
  //-----------------------------------------------//
  const modes = ["custom_A", "custom_B", "custom_C", "custom_D"];
  
  $("#custom_immersion").click(function () {
    currentMode = "custom_immersion";
    exitCreateMode();
    selectedPods = [];
    selectedImmersionParts = [];
    
    blockUI();
    var newVal = 26;
    // 逐步帶入
    modes.forEach((mode) => {
      const data = { pressure: newVal };
      $.ajax({
        url: `/api/custom/${mode}`,
        type: "POST",
        contentType: "application/json",
        data: JSON.stringify(data),
        success: function (response) {
          selectedPods = [];
          // get_zone_data();
          // updateSvgColorByValue("custom_immersion");
        },
        error: function (xhr, status, error) {
          console.error(`${mode} 設定失敗:`, error);
        },
      });
    });
    $("#value_torso").text(pad(newVal));
    $("#value_pelvis").text(pad(newVal));
    $("#value_legs").text(pad(newVal));
    $("#value_heel").text(pad(newVal));
    // console.log(`${mode} 設定成功`, response);

    $("#mobility").attr("src", IMAGE_PATHS.mobility_inactive);
    $("#immersion").attr("src", IMAGE_PATHS.immersion_inactive);
    $("#custom_immersion").attr("src", IMAGE_PATHS.custom_immersion_active);
    $("#cavity").attr("src", IMAGE_PATHS.cavity);
    $("#heel_float").attr("src", IMAGE_PATHS.heel_float);
    $("#main_bed_container").css(
      "background-image",
      "url('" + IMAGE_PATHS.background_zone_custimm + "')"
    );

    unblockUI();
    //顯示
    $(
      "#custom_immersion_ball_value, #custom_immersion_cyl_value, #custom_immersion_feet_ball_value"
    ).show();
    $(
      "#value_torso, #plus_torso, #minus_torso, #value_pelvis, #text_pelvis, #plus_pelvis, #minus_pelvis"
    ).show();
    $(
      "#value_legs, #text_legs, #plus_legs, #minus_legs, #value_heel, #text_heel, #plus_heel, #minus_heel"
    ).show();
    $("#button_color, #text_mmHg").show();
    //隱藏
    $(
      "#pod1, #pod2, #pod3, #pod4, #pod5, #pod6, #pod7, #pod8, #pod9, #pod10, #pod11, #pod12, #pod13, #pod14"
    ).hide();
    $(
      "#reposition, #reposition_time, #reposition_time_text1, #reposition_time_text2, #reposition_h, #reposition_start"
    ).hide();
    $("#cyl_value, #body_ball_value, #feet_ball_value").hide();
    $("#mmHg_value_text").hide();
    $(
      "#immersion_value, #immersion_mmHg, #immersion_plus, #immersion_minus, #immersion_value_text, #immersion_head, #immersion_body, #immersion_feet"
    ).hide();
    $(
      "#DOL_ACTIVE, #dol_white, #dol_time, #dol_h, #dol_plus, #dol_minus, #dol_start ,#dol_time_text, #dol_time_text1 , #dol_time_text2"
    ).hide();
    //取消禁用
    $(".cavity").css("pointer-events", "auto");
    $(".heel_float").css("pointer-events", "auto");
    //時間設為0
    $("#dol_time_text").text(pad(0));
    $("#dol_time_text2").text(pad(0));
  });

  //-----------------------------------------------//
  // DOL模式
  //-----------------------------------------------//
  $("#DOL").click(function () {
    currentMode = "DOL";
    
    $(
      "#DOL_ACTIVE, #dol_white, #dol_time, #dol_h, #dol_plus, #dol_minus, #dol_start ,#dol_time_text, #dol_time_text1 , #dol_time_text2"
    ).show();
    $("#mobility").attr("src", IMAGE_PATHS.mobility_inactive);
    $("#immersion").attr("src", IMAGE_PATHS.immersion_inactive);
    $("#custom_immersion").attr("src", IMAGE_PATHS.custom_immersion_inactive);
    $(
      "#pod1, #pod2, #pod3, #pod4, #pod5, #pod6, #pod7, #pod8, #pod9, #pod10, #pod11, #pod12, #custom_immersion_ball_value, #custom_immersion_cyl_value, #custom_immersion_feet_ball_value, #pod13, #pod14"
    ).hide();
    $("#mmHg_value_text, #text_mmHg").hide();
    $("#cyl_value, #body_ball_value, #feet_ball_value").hide();
    $(
      "#value_torso, #plus_torso, #minus_torso, #value_pelvis, #text_pelvis, #plus_pelvis, #minus_pelvis"
    ).hide();
    $(
      "#value_legs, #text_legs, #plus_legs, #minus_legs, #value_heel, #text_heel, #plus_heel, #minus_heel"
    ).hide();
    $("#button_color").hide();
    $(
      "#immersion_value, #immersion_mmHg, #immersion_plus, #immersion_minus, #immersion_value_text, #immersion_head, #immersion_body, #immersion_feet"
    ).hide();
    $(
      "#reposition, #reposition_time, #reposition_time_text1, #reposition_time_text2, #reposition_h, #reposition_start, #button_color"
    ).hide();
  });

  //-----------------------------------------------//
  // Custom Immersion 各區域 +2 / -2 控制 (A, B, C, D)
  //-----------------------------------------------//

  //torso的plus/minus
  function updateTorso(isIncrement) {
    let current = parseInt($("#value_torso").text());
    let newVal = isIncrement ? current + 2 : current - 2;
  
    if (newVal < 0 || newVal > 75) return;
  
    $("#value_torso").text(pad(newVal));
    let data = { pressure: newVal };
  
    $.ajax({
      url: "/api/custom/custom_A",
      type: "POST",
      contentType: "application/json",
      data: JSON.stringify(data),
      success: function (response) {
        console.log(`Custom A ${isIncrement ? "+2" : "-2"} 呼叫成功`, response);
        get_zone_data();
        //updateSvgColorByValue("custom_immersion");
      },
      error: function (xhr, status, error) {
        console.error(`Custom A ${isIncrement ? "+2" : "-2"} 呼叫失敗`, error);
        alert(`Custom A ${isIncrement ? "+2" : "-2"} 呼叫失敗: ` + error);
      },
    });
  }
  
  function setupTorsoButton(selector, isIncrement, borderRadius) {
    let interval, timeout;
  
    $(selector).on("mousedown touchstart", function (e) {
      e.preventDefault();
  
      $(this).css({
        "background-color": "white",
        "transition": "background-color 0.3s ease",
        [borderRadius]: "20px",
      });
  
      updateTorso(isIncrement); // 點一下
      timeout = setTimeout(() => {
        interval = setInterval(() => updateTorso(isIncrement), 200); // 長按
      }, 300);
    });
  
    $(selector).on("mouseup mouseleave touchend", function () {
      clearTimeout(timeout);
      clearInterval(interval);
      $(this).css("background-color", "");
    });
  }
  setupTorsoButton("#plus_torso", true, "border-bottom-left-radius");
  setupTorsoButton("#minus_torso", false, "border-bottom-right-radius");
  
  //pelvis的plus/minus
  function updatepelvis(isIncrement) {
    let current = parseInt($("#value_pelvis").text());
    let newVal = isIncrement ? current + 2 : current - 2;
  
    if (newVal < 0 || newVal > 75) return;
  
    $("#value_pelvis").text(pad(newVal));
    let data = { pressure: newVal };
  
    $.ajax({
      url: "/api/custom/custom_B",
      type: "POST",
      contentType: "application/json",
      data: JSON.stringify(data),
      success: function (response) {
        console.log(`Custom B ${isIncrement ? "+2" : "-2"} 呼叫成功`, response);
        get_zone_data();
        //updateSvgColorByValue("custom_immersion");
      },
      error: function (xhr, status, error) {
        console.error(`Custom B ${isIncrement ? "+2" : "-2"} 呼叫失敗`, error);
        alert(`Custom B ${isIncrement ? "+2" : "-2"} 呼叫失敗: ` + error);
      },
    });
  }

  function setuppelvisButton(selector, isIncrement, borderRadius) {
    let interval, timeout;
  
    $(selector).on("mousedown touchstart", function (e) {
      e.preventDefault();
  
      $(this).css({
        "background-color": "white",
        "transition": "background-color 0.3s ease",
        [borderRadius]: "20px",
      });
  
      updatepelvis(isIncrement); // 點一下
      timeout = setTimeout(() => {
        interval = setInterval(() => updatepelvis(isIncrement), 200); // 長按
      }, 300);
    });
  
    $(selector).on("mouseup mouseleave touchend", function () {
      clearTimeout(timeout);
      clearInterval(interval);
      $(this).css("background-color", "");
    });
  }
  setuppelvisButton("#plus_pelvis", true, "border-bottom-left-radius");
  setuppelvisButton("#minus_pelvis", false, "border-bottom-right-radius");

  //legs的plus/minus
  function updatelegs(isIncrement) {
    let current = parseInt($("#value_legs").text());
    let newVal = isIncrement ? current + 2 : current - 2;
  
    if (newVal < 0 || newVal > 75) return;
  
    $("#value_legs").text(pad(newVal));
    let data = { pressure: newVal };
  
    $.ajax({
      url: "/api/custom/custom_C",
      type: "POST",
      contentType: "application/json",
      data: JSON.stringify(data),
      success: function (response) {
        console.log(`Custom C ${isIncrement ? "+2" : "-2"} 呼叫成功`, response);
        get_zone_data();
        //updateSvgColorByValue("custom_immersion");
      },
      error: function (xhr, status, error) {
        console.error(`Custom C ${isIncrement ? "+2" : "-2"} 呼叫失敗`, error);
        alert(`Custom C ${isIncrement ? "+2" : "-2"} 呼叫失敗: ` + error);
      },
    });
  }

  function setuplegsButton(selector, isIncrement, borderRadius) {
    let interval, timeout;
  
    $(selector).on("mousedown touchstart", function (e) {
      e.preventDefault();
  
      $(this).css({
        "background-color": "white",
        "transition": "background-color 0.3s ease",
        [borderRadius]: "20px",
      });
  
      updatelegs(isIncrement); // 點一下
      timeout = setTimeout(() => {
        interval = setInterval(() => updatelegs(isIncrement), 200); // 長按
      }, 300);
    });
  
    $(selector).on("mouseup mouseleave touchend", function () {
      clearTimeout(timeout);
      clearInterval(interval);
      $(this).css("background-color", "");
    });
  }
  setuplegsButton("#plus_legs", true, "border-bottom-left-radius");
  setuplegsButton("#minus_legs", false, "border-bottom-right-radius");

  //heel的plus/minus
  function updateheel(isIncrement) {
    let current = parseInt($("#value_heel").text());
    let newVal = isIncrement ? current + 2 : current - 2;
  
    if (newVal < 0 || newVal > 75) return;
  
    $("#value_heel").text(pad(newVal));
    let data = { pressure: newVal };
  
    $.ajax({
      url: "/api/custom/custom_D",
      type: "POST",
      contentType: "application/json",
      data: JSON.stringify(data),
      success: function (response) {
        console.log(`Custom D ${isIncrement ? "+2" : "-2"} 呼叫成功`, response);
        get_zone_data();
        //updateSvgColorByValue("custom_immersion");
      },
      error: function (xhr, status, error) {
        console.error(`Custom D ${isIncrement ? "+2" : "-2"} 呼叫失敗`, error);
        alert(`Custom D ${isIncrement ? "+2" : "-2"} 呼叫失敗: ` + error);
      },
    });
  }

  function setupheelButton(selector, isIncrement, borderRadius) {
    let interval, timeout;
  
    $(selector).on("mousedown touchstart", function (e) {
      e.preventDefault();
  
      $(this).css({
        "background-color": "white",
        "transition": "background-color 0.3s ease",
        [borderRadius]: "20px",
      });
  
      updateheel(isIncrement); // 點一下
      timeout = setTimeout(() => {
        interval = setInterval(() => updateheel(isIncrement), 200); // 長按
      }, 300);
    });
  
    $(selector).on("mouseup mouseleave touchend", function () {
      clearTimeout(timeout);
      clearInterval(interval);
      $(this).css("background-color", "");
    });
  }
  setupheelButton("#plus_heel", true, "border-bottom-left-radius");
  setupheelButton("#minus_heel", false, "border-bottom-right-radius");

  // custom count down
  $("#dol_plus").click(function () {
    var current = parseInt($("#dol_time_text2").text());
    var dol_time_text = parseInt($("#dol_time_text").text());
    if (dol_time_text >= 24) {
      $("#dol_time_text").text(pad(24));
      $("#dol_time_text2").text(pad(0));
    } else if (current < 59) {
      var newVal = current + 1;
      $("#dol_time_text2").text(pad(newVal));
    } else {
      $("#dol_time_text").text(pad(dol_time_text + 1));
      $("#dol_time_text2").text(pad(0));
    }
  });
  $("#dol_minus").click(function () {
    var current = parseInt($("#dol_time_text2").text());
    var dol_time_text = parseInt($("#dol_time_text").text());
    if (current > 0) {
      var newVal = current - 1;
      $("#dol_time_text2").text(pad(newVal));
    } else {
      if (dol_time_text <= 0) {
        $("#dol_time_text").text(pad(0));
        $("#dol_time_text2").text(pad(0));
      } else {
        $("#dol_time_text").text(pad(dol_time_text - 1));
        $("#dol_time_text2").text(pad(59));
      }
    }
  });
  $("#dol_start").click(function () {
    const hours = parseInt($("#dol_time_text").text()) || 0;
    const minutes = parseInt($("#dol_time_text2").text()) || 0;
    $.ajax({
      url: "/api/custom/count_down",
      type: "POST",
      contentType: "application/json",
      data: JSON.stringify({
        hours: hours,
        minutes: minutes,
      }),
      success: function (res) {
        console.log("自訂倒數已啟動", res);

        // 設定倒數相關參數
        const apiUrl = "/api/custom/count_down";
        const hourSel = "#dol_time_text";
        const minuteSel = "#dol_time_text2";

        // 重置倒數
        if (timerInterval !== null) {
          clearInterval(timerInterval);
        }
        // updateTimerGeneric(apiUrl, hourSel, minuteSel); // 點擊後馬上更新一次畫面

        // 每秒更新
        timerInterval = setInterval(() => {
          updateTimerGeneric(apiUrl, hourSel, minuteSel).then((res) => {
            if (res.done) {
              clearInterval(timerInterval);
              timerInterval = null;
              // updateTimerGeneric(apiUrl, hourSel, minuteSel);
              alert("倒數完成！");
            }
          });
        }, 1000);
      },
    });
  });

  //-----------------------------------------------//
  // 當按下 HeelFloat 按鈕
  //-----------------------------------------------//
  $("#heel_float").click(function () {
    let $me = $(this);
    let postData = {};
    let imgPath = null;
    let oldHeelFloatState = $me.attr("is_heelfloat_on") || "0";
    let newHeelFloatState = oldHeelFloatState ^ 1;
    // console.log(
    //   "heelFloatState : " + oldHeelFloatState + " -> " + newHeelFloatState
    // );

    if (newHeelFloatState) {
      imgPath = IMAGE_PATHS.heel_float_active;
      postData.pressure = 0;
    } else {
      imgPath = IMAGE_PATHS.heel_float;
      postData.pressure = parseInt($("#value_heel").text());
    }

    FetchUtil.post({
      url: "/api/heel_float",
      contentType: "application/json",
      dataType: "json",
      data: JSON.stringify(postData),
      beforeSend: function () {
        blockUI();
        $me.attr("is_heelfloat_on", newHeelFloatState);
        $me.attr("src", imgPath);
      },
      success: function (resp) {
        // console.log("resp=", resp);
        $("#body_ball_13").text(pad(parseFloat(postData.pressure).toFixed(1)));
        updateSvgColorByValue("heel_float", newHeelFloatState);
        heel_float = !heel_float;
        // block_button(cavity || heel_float) // 鎖定
      },
      error: function (xhr, status, error) {
        console.error("Heel Float 呼叫失敗", error);
        alert("Heel Float 呼叫失敗: " + error);
      },
      complete: function () {
        setTimeout(function () {
          unblockUI();
        }, 300);
      },
    });
  });

  //-----------------------------------------------//
  // 當按下 CAVITY 按鈕時：
  //-----------------------------------------------//
  // 頁面初始化，先隱藏所有 pod 和 immersion 部位
$(
  "#pod1, #pod2, #pod3, #pod4, #pod5, #pod6, #pod7, #pod8, #pod9, #pod10, #pod11, #pod12, #pod13, #pod14," +
  "#immersion_head, #immersion_body, #immersion_feet"
).hide();

let currentMode = ""; // 例如 "custom_immersion" 或 "immersion"
let isCreateMode = false;
let selectedPods = [];
let selectedImmersionParts = [];

function exitCreateMode() {
  isCreateMode = false;
  $("#cavity").attr("src", IMAGE_PATHS.cavity);

  // 清除選取樣式（不清空陣列）
  document.querySelectorAll('[id^="pod"]').forEach((pod) => {
    pod.style.background = "";
    pod.classList.remove("selected");
  });

  selectedImmersionParts.forEach((id) => {
    const part = document.getElementById(id);
    if (part) {
      part.style.background = "";
      part.classList.remove("selected");
    }
  });

  document.querySelectorAll(".cell-svg").forEach((svg) => {
    svg.classList.remove("selected");
  });

  // 離開 create 模式時隱藏所有 pod 和 immersion
  $(
    "#pod1, #pod2, #pod3, #pod4, #pod5, #pod6, #pod7, #pod8, #pod9, #pod10, #pod11, #pod12, #pod13, #pod14," +
    "#immersion_head, #immersion_body, #immersion_feet"
  ).hide();
}

// cavity 點擊事件，切換 create 模式
$("#cavity").click(function () {
  isCreateMode = !isCreateMode;

  if (isCreateMode) {
    $(this).attr("src", IMAGE_PATHS.creat_on);

    // 根據 currentMode 顯示對應元素
    if (currentMode === "custom_immersion") {
      $(
        "#pod1, #pod2, #pod3, #pod4, #pod5, #pod6, #pod7, #pod8, #pod9, #pod10, #pod11, #pod12, #pod13, #pod14"
      ).show();
    } else if (currentMode === "immersion") {
      $("#immersion_head, #immersion_body, #immersion_feet").show();
    }

    // 把已選取的區塊反灰
    selectedPods.forEach((id) => {
      const pod = document.getElementById(id);
      if (pod) {
        pod.style.background = "rgba(128, 128, 128, 0.5)";
        pod.classList.add("selected");
      }
    });

    selectedImmersionParts.forEach((id) => {
      const part = document.getElementById(id);
      if (part) {
        part.style.background = "rgba(128, 128, 128, 0.5)";
        part.classList.add("selected");
      }
    });
  } else {
    // 送出資料給後端
    $.ajax({
      url: "/api/custom/zero_pressure",
      type: "POST",
      contentType: "application/json",
      data: JSON.stringify(selectedPods),
      success: function (response) {
        console.log("cavity 設定成功");
      },
      error: function (xhr, status, error) {
        console.error("cavity 設定失敗", error);
        alert("cavity 設定失敗: " + error);
      },
    });

    console.log("selectedPods:", selectedPods);
    console.log("selectedImmersionParts:", selectedImmersionParts);

    exitCreateMode();
  }
});

// 點選 pod，只有 custom_immersion 模式可選
document.querySelectorAll('[id^="pod"]').forEach(function (pod) {
  pod.addEventListener("click", function () {
    if (isCreateMode && currentMode === "custom_immersion") {
      const id = pod.id;
      const index = selectedPods.indexOf(id);

      if (index !== -1) {
        selectedPods.splice(index, 1);
        pod.style.background = "";
        pod.classList.remove("selected");
      } else {
        selectedPods.push(id);
        pod.style.background = "rgba(128, 128, 128, 0.5)";
        pod.classList.add("selected");
      }
    }
  });
});

// 點選 immersion 部位，只有 immersion 模式可選
["immersion_head", "immersion_body", "immersion_feet"].forEach((partId) => {
  const part = document.getElementById(partId);
  if (part) {
    part.addEventListener("click", function () {
      if (isCreateMode && currentMode === "immersion") {
        const index = selectedImmersionParts.indexOf(partId);

        if (index !== -1) {
          selectedImmersionParts.splice(index, 1);
          part.style.background = "";
          part.classList.remove("selected");
        } else {
          selectedImmersionParts.push(partId);
          part.style.background = "rgba(128, 128, 128, 0.5)";
          part.classList.add("selected");
        }
      }
    });
  }
});

  //-----------------------------------------------//
  // 更改顏色
  //-----------------------------------------------//
  // 更新SVG顏色
  let heel_float_lock = false;
  async function updateSvgColorByValue(mode) {
    if (mode === "mobility") {
      const value = parseFloat($("#mmHg_value_text").text());
      console.log("mode: ", mode);
      const color = getColorFromValue(value);
      document.querySelectorAll(".cyl_group rect").forEach((rect) => {
        rect.setAttribute("fill", color);
      });
      document.querySelectorAll(".cell circle").forEach((circle) => {
        circle.setAttribute("fill", color);
      });
      document
        .querySelectorAll(".feet_ball_value_group circle")
        .forEach((circle) => {
          circle.setAttribute("fill", color);
        });
        
    } else if (mode === "immersion") {
      const value = parseFloat($("#immersion_value_text").text());
      console.log("mode: ", mode);
      const color = getColorFromValue(value);
      document.querySelectorAll(".cyl_group rect").forEach((rect) => {
        rect.setAttribute("fill", color);
      });
      document.querySelectorAll(".cell circle").forEach((circle) => {
        circle.setAttribute("fill", color);
      });
      document
        .querySelectorAll(".feet_ball_value_group circle")
        .forEach((circle) => {
          circle.setAttribute("fill", color);
        });
    } else if (mode === "custom_immersion") {
      console.log("mode: ", mode);
      const zone_A = parseFloat($("#value_torso").text());
      const zone_B = parseFloat($("#value_pelvis").text());
      const zone_C = parseFloat($("#value_legs").text());
      const zone_D = parseFloat($("#value_heel").text());

      const zone_A_color = getColorFromValue(zone_A);
      const zone_B_color = getColorFromValue(zone_B);
      const zone_C_color = getColorFromValue(zone_C);
      const zone_D_color = getColorFromValue(zone_D);
      document.querySelectorAll(".cyl_group rect").forEach((rect) => {
        rect.setAttribute("fill", zone_A_color);
      });
      // ----------處理cavity-------------------------------
      const podList = selectedPods;
      const res = await get_zone_data(); // 等待資料回傳
      console.log("res: ", res);
      document.querySelectorAll(".cell_B circle").forEach((circle) => {
        circle.setAttribute("fill", zone_B_color);
      });
      document.querySelectorAll(".cell_C circle").forEach((circle) => {
        circle.setAttribute("fill", zone_C_color);
      });

      for (let i = 0; i < podList.length; i++) {
        const number = podList[i].replace("pod", ""); // 取 id
        const value = res[`body_ball_${number}`]; // ✅ 從 res 取得對應值
        // console.log(`body_ball_${number}:`, value);

        const colorValue = getColorFromValue(parseFloat(value));

        document.querySelectorAll(`.cell${number} circle`).forEach((circle) => {
          circle.setAttribute("fill", colorValue);
        });
      }

      // -----------------------------------------
      if (!heel_float_lock) {
        console.log("unlock");
        document
          .querySelectorAll(".feet_ball_value_group circle")
          .forEach((circle) => {
            circle.setAttribute("fill", zone_D_color);
          });
      } else {
        console.log("lock");
      }
    } else if (mode === "heel_float") {
      heel_float_lock = !heel_float_lock;
      console.log("mode: ", mode);
      const heel_float = parseFloat($("#body_ball_13").text());
      // console.log("body_ball_13: ", heel_float);
      const heel_float_color = getColorFromValue(heel_float);
      document
        .querySelectorAll(".feet_ball_value_group circle")
        .forEach((circle) => {
          circle.setAttribute("fill", heel_float_color);
        });
    } else if (mode === "cavity") {
      const podList = selectedPods;
      const res = await get_zone_data(); // 等待資料回傳
      // console.log("res: ", res);
      const zone_B = parseFloat($("#value_pelvis").text());
      // console.log("B: " ,zone_B);
      const zone_C = parseFloat($("#value_legs").text());
      const zone_B_color = getColorFromValue(zone_B);
      const zone_C_color = getColorFromValue(zone_C);
      document.querySelectorAll(".cell_B circle").forEach((circle) => {
        circle.setAttribute("fill", zone_B_color);
      });
      document.querySelectorAll(".cell_C circle").forEach((circle) => {
        circle.setAttribute("fill", zone_C_color);
      });

      for (let i = 0; i < podList.length; i++) {
        const number = podList[i].replace("pod", ""); // 取 id
        const value = res[`body_ball_${number}`]; // ✅ 從 res 取得對應值
        // console.log(`body_ball_${number}:`, value);

        const colorValue = getColorFromValue(parseFloat(value));

        document.querySelectorAll(`.cell${number} circle`).forEach((circle) => {
          circle.setAttribute("fill", colorValue);
        });
      }
    }
  }

  function getColorFromValue(value) {
    if (value <= 8) return "rgb(238, 238, 238)";
    else if (value <= 16) return "rgb(131, 187, 255)";
    else if (value <= 24) return "rgb(0, 121, 240)";
    else if (value <= 32) return "rgb(5, 162, 134)";
    else if (value <= 40) return "rgb(0, 191, 1)";
    else if (value <= 48) return "rgb(125, 233, 0)";
    else if (value <= 56) return "rgb(253, 255, 1)";
    else if (value <= 64) return "rgb(255, 187, 18)";
    else if (value <= 72) return "rgb(255, 124, 4)";
    else return "rgb(231, 1, 1)";
  }

  //-----------------------------------------------//
  // 顏色重置函數
  //-----------------------------------------------//
  function resetSvgColors() {
    const color = "rgb(238, 238, 238)";
    document.querySelectorAll(".cyl_group rect").forEach((rect) => {
      rect.setAttribute("fill", color);
    });
    document.querySelectorAll(".cell circle").forEach((circle) => {
      circle.setAttribute("fill", color);
    });
    document
      .querySelectorAll(".feet_ball_value_group circle")
      .forEach((circle) => {
        circle.setAttribute("fill", color);
      });
  }

  //-----------------------------------------------//
  // 長按解鎖
  //-----------------------------------------------//

  let holdTimer; //長按計時器
  let holdTime = 3000; // 預設值，馬上會被覆蓋
  let countdownInterval; //更新倒數計時
  let countdown = 3;
  let unlockedByHold = false; //長按解鎖 

  const autoLockTime = 30000; //自動鎖定時間 30 秒
  let autoLockTimer; //自動鎖定計時器 
  let autoLockCountdownInterval; //更新"自動鎖定"倒數計時

  // 讀取 localStorage 設定
  function updateHoldTimeFromSetting() {
    const settingVal = localStorage.getItem("lock_time_setting") || "3"; //如果一開始沒有預設的值，就設為3
    holdTime = parseInt(settingVal) * 1000; 
    countdown = parseInt(settingVal); //轉為數字給countdown變數
    console.log(`長按設定為 ${countdown} 秒`); 
  }

  
  $("#lock").data("locked", false);
  $("#mask").hide();
  $(".lock_icon").attr("src", IMAGE_PATHS.unlocked); // 預設為未鎖定狀態

  updateHoldTimeFromSetting();

  // 長按解鎖
  $("#lock").on("mousedown", function () {
    if (!$("#lock").data("locked")) return;
    
    updateHoldTimeFromSetting(); // 每次按下前更新一次時間（如果設定被更改）

    countdownInterval = setInterval(() => {
      countdown--;
    }, 1000);

    holdTimer = setTimeout(function () {
      $("#lock").data("locked", false);
      $("#mask").hide();
      unlockedByHold = true;
      $(".lock_icon").attr("src", IMAGE_PATHS.unlocked);
      console.log("長按完成，已解鎖！");

      startAutoLockOnIdle();
      setupIdleAutoLockReset();
    }, holdTime);
  });

  // 鬆開時取消長按解鎖
  $("#lock").on("mouseup", function () {
    clearTimeout(holdTimer);
    clearInterval(countdownInterval);

    if ($("#lock").data("locked")) {
      console.log("長按中斷，未解鎖！");
    }
  });

  // 點一下切換鎖定狀態
  $("#lock").on("click", function () {
    if (unlockedByHold) {
      unlockedByHold = false;
      return;
    }

    if (!$(this).data("locked")) {
      $(this).data("locked", true);
      $("#mask").show();
      $(".lock_icon").attr("src", IMAGE_PATHS.locked);
      console.log("已手動鎖上");

      clearTimeout(autoLockTimer);
      clearInterval(autoLockCountdownInterval);
      console.log("手動鎖上，自動倒數計時已取消！");
    } else {
      $(this).data("locked", false);
      $("#mask").hide();
      $(".lock_icon").attr("src", IMAGE_PATHS.unlocked);
      console.log("手動解鎖");

      startAutoLockOnIdle();
      setupIdleAutoLockReset();
    }
  });

  function startAutoLockOnIdle() {
    clearTimeout(autoLockTimer);
    clearInterval(autoLockCountdownInterval);

    let autoLockCountdown = 30;
    autoLockCountdownInterval = setInterval(() => {
      autoLockCountdown--;
      if (autoLockCountdown > 0) {
        console.log(`還有 ${autoLockCountdown} 秒將自動鎖定（閒置）...`);
      }
    }, 1000);

    autoLockTimer = setTimeout(() => {
      $("#lock").data("locked", true);
      $("#mask").show();
      $(".lock_icon").attr("src", IMAGE_PATHS.locked);
      console.log("閒置超過 30 秒，自動鎖定！");
    }, autoLockTime);
  }
  
  function setupIdleAutoLockReset() {
    const resetEvents = ["click", "mousemove", "keydown", "scroll", "touchstart"];
    resetEvents.forEach(event => {
      $(document).off(event + ".autoLock").on(event + ".autoLock", function () {
        if (!$("#lock").data("locked")) {
          clearTimeout(autoLockTimer);
          clearInterval(autoLockCountdownInterval);
          startAutoLockOnIdle();
        }
      });
    });
  }

  //-----------------------------------------------//
  // 靜音模式
  //-----------------------------------------------//
  let ismuteButton = false;
  let muteTimer = null;
  const muteDuration = 1200; // 預設 20 分鐘

  // 點擊靜音按鈕邏輯
  $("#mute_button").click(function () {
    ismuteButton = !ismuteButton;

    if (ismuteButton) {
      $(this).attr("src", IMAGE_PATHS.mute_nolight);

      let countdown = muteDuration;
      console.log(`靜音模式啟動，倒數開始：${Math.floor(countdown / 60)} 分 ${countdown % 60} 秒`);

      muteTimer = setInterval(() => {
        countdown--;
        let minute = Math.floor(countdown / 60);
        let second = countdown % 60;
        let formatted = `${minute.toString().padStart(2, "0")} : ${second.toString().padStart(2, "0")}`;
        console.log("剩餘時間 : " + formatted);

        if (countdown <= 0) {
          clearInterval(muteTimer);
          ismuteButton = false;
          $("#mute_button").attr("src", IMAGE_PATHS.mute_white);
          console.log("靜音模式結束");
        }
      }, 1000);
    } else {
      clearInterval(muteTimer); // 手動取消靜音模式
      $(this).attr("src", IMAGE_PATHS.mute_white);
      console.log("手動取消靜音模式");
    }
  })

  ispressureButton = false; // 預設為未按下狀態
  $("#mute_low_pressure").click(function () {
    ispressureButton = !ispressureButton;
    if (ispressureButton) {
      $(this).attr("src", IMAGE_PATHS.mute_low_pressure_yellow);
    } else {
      $(this).attr("src", IMAGE_PATHS.mute_low_pressure_nolight);
    }
  });

  //-----------------------------------------------//
  // 可拖曳功能取消
  //-----------------------------------------------//
  document.querySelectorAll('.container img').forEach(img => {
    img.setAttribute('draggable', 'false');
    img.addEventListener('dragstart', e => e.preventDefault());
  });

  //-----------------------------------------------//
  // 即時資料推送
  //-----------------------------------------------//
  const socket = io();

  socket.on("connect", () => {
    console.log("🔌 WebSocket 已連線！");
  });
  const lastValues = {};
  socket.on("modbus_data", (data) => {
    // 假設你有 <span id="body_ball_1">…</span> ~ <span id="body_ball_15">…</span>
    for (let i = 1; i <= 15; i++) {
      const key = `body_ball_${i}`;
      const $el = $("#" + key);
      if (!$el.length) continue;

      const raw = data[key];
      const num = Number(raw);

      if (raw != null && !isNaN(num)) {
        // 如果是有效數字，就更新畫面，並記錄到 lastValues
        $el.text(parseFloat(num).toFixed(1));
        lastValues[key] = num;
      
      } else if (lastValues[key] !== undefined) {
        // 否則（null、undefined、或 NaN）就顯示上次記錄的值
        $el.text(parseFloat(lastValues[key]).toFixed(1));
        
      }
      
      // 如果連 lastValues 都沒有，什麼都不做，讓欄位保持初始狀態
    }
    // console.log("test")
    updatecolor(data)
  });

  socket.on("disconnect", () => {
    console.log("❌ WebSocket 已斷線");
  });
  //-------------color test
  function updatecolor(data){
    Object.entries(data).forEach(([key, value]) => {
      // key = "body_ball_1", value = 7.4
      const num = Number(value);
      // 如果不是有效數字，就跳過
      if (value == null || isNaN(num)) return;

      const color = getColorFromValue(num);
      key = key.replace("body_ball_", "");
      if(key === "13"){
        document
        .querySelectorAll(".feet_ball_value_group circle")
        .forEach((circle) => {
          circle.setAttribute("fill", color);
        });
      }
      else if(key === "15"){
        document.querySelectorAll(".cyl_group rect").forEach((rect) => {
          rect.setAttribute("fill", color);
        });
      }
      else{
        document.querySelectorAll(`.cell${key} circle`).forEach((circle) => {
          circle.setAttribute("fill", color);
        });
      }

    });
 
  }
});
