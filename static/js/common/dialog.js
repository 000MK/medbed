
function blockUI() {
	$.blockUI({
		message : $("<h5 style=\"text-align:center\"><img src=\"/static/img/loading.gif\" /></h5>"),
		css : {
			top : ($(window).height() - 40) / 2 + "px",
			left : ($(window).width() - 40) / 2 + "px",
			width : "60px",
			color : "#fff",
			background : "none",
			border : "0px",
			opacity : .7
		}
	});
}

function unblockUI() {
	$.unblockUI({
		fadeOut : 500
	});
}

//=====================================================
// Include: sweet-alert.css, sweet-alert.min.js
// http://tristanedwards.me/sweetalert
//=====================================================
function itgAlert(msg, cb, type) {
	if(swal) {
		swal({   
			title: msg,   
			type: type || "", // "info"(i)|"success"(v)|"error"(x)|"warning"(!)
			showCancelButton: false,   
			confirmButtonColor: "#DD6B55",   
			confirmButtonText: "OK",   
			allowOutsideClick: false,
			closeOnConfirm: true,
			closeOnCancel: false, // will affect 'allowOutsideClick'
			animation: true 
		}, function() { 
			//swal.close();
			if(cb) {cb();}
		});
	} else {
		alert(msg);
		if(cb) {cb();}
	}
}

//=====================================================
// Purpose: use swal to impl. input-popup dialog
// Params:  params:{placeholder:"xxx", defaultValue:"default-input-value"}
// http://tristanedwards.me/sweetalert
//=====================================================
function itgInputDialog(title, params, cb) {
	var autoClose = params ? params.autoClose : true;
	var subtitle = params ? params.subtitle : "";
	swal({   
		title: title || "",   
		text: subtitle,
		type: "input",   
		showCancelButton: true,   
		closeOnConfirm: false,  
		animation: "slide-from-top",   
		inputPlaceholder: params ? params.placeholder||"" : "",
		inputValue: params ? params.defaultValue||"" : ""
	}, function(inputValue) {   
		if (inputValue === false) 
			return false;      
		if (inputValue === "") {     
			swal.showInputError("You need to write something!");     
			return false;
		}
		
		if(cb) {
			if(autoClose) {
				swal.close(); 
			}
			cb(inputValue);
		}
	});
}

function itgConfirm(title, msg, cb) {
	if(swal) {
		swal({
				title: title,   
				text: msg,
				type: "info",
				showCancelButton: true,   
				confirmButtonColor: "#DD6B55",   
				confirmButtonText: "Yes",  
				cancelButtonText: "Cancel", 
				closeOnConfirm: true
			}, 
			function(isConfirm){
				// swal.close(); // following swal() may not work
				if(cb) {
					setTimeout(function() {
						// $.log("isConfirm = " + isConfirm); 
						cb(isConfirm);
					}, 100);
				}
			}
		);
	} else {
		var yes = confirm(title);
		if(yes) {
			if(cb) {cb();}
		}
	}
}

function itgAdvancedConfirm(params) {
	if(swal) {
		swal({
				title: params.title || "",
				text: params.msg || "",
				type: params.type || "warning",
				allowOutsideClick: false,
				showCancelButton: true,   
				confirmButtonColor: "#DD6B55",   
				confirmButtonText: params.confirmButtonText || "Yes",  
				cancelButtonText: params.cancelButtonText || "Cancel", 
				closeOnConfirm: true
			}, 
			function(isConfirm){
				// swal.close(); // following swal() may not work
				if(params.cb) {
					params.cb(isConfirm);
				}
			}
		);
	} else {
		var isConfirm = confirm(params.title || "");
		if(params.cb) {
			params.cb(isConfirm);
		}
	}
}

function itgAutoCloseMessageDialog(msg, timeout, cb) {
	if(swal) {
		swal({   
			title: msg,   
			// text: msg,   
			type: "", // "info"(i)|"success"(v)|"error"(x)|"warning"(!)
			showConfirmButton: false,
			showCancelButton: false,   
			confirmButtonColor: "#DD6B55",   
			confirmButtonText: "OK",   
			closeOnConfirm: true,
			animation: true
		}, function() { 
			swal.close();
			if(cb) {cb();}
		});

		var oriPaddingBottom = $(".sweet-alert").css('padding-bottom');
		$(".sweet-alert").css('padding-bottom', "0px");
		
		setTimeout(function() {
			swal.close();
			$(".sweet-alert").css('padding-bottom', oriPaddingBottom);
			
			if(cb) {cb();}
		}, timeout);
	} else {
		alert(msg);
		if(cb) {cb();}
	}
}

function itgHtmlDialog(params) {
	var type = params.type || "";
	var confirmButtonColor;
	switch(type) {
		case "error":
		case "warning":
			confirmButtonColor = "#DD6B55";
			break;
		default: // 'info', 'success'
			confirmButtonColor = params.confirmButtonColor || "#a1d9f2";
			break;
	}
	swal({
		title: params.title || "",   
		text: params.text || "",
		type: type,   
		showCancelButton: params.showCancelButton != undefined ? params.showCancelButton : true,   
		confirmButtonColor: confirmButtonColor,
		confirmButtonText: params.confirmButtonText || "OK",   
		closeOnConfirm: false,
		html: true
	}, function(isConfirm){ // cb for OK
		swal.close();  
		if(params.cb) {params.cb(isConfirm);}
	});
}

function itgAjaxHtmlDialog(params) {
	var type = params.type || "";
	var confirmButtonColor;
	switch(type) {
		case "error":
		case "warning":
			confirmButtonColor = "#DD6B55";
			break;
		default: // 'info', 'success'
			confirmButtonColor = "#a1d9f2";
			break;
	}
	swal({
		title: params.title || "",   
		text: params.text || "",
		type: type,   
		showCancelButton: true,   
		confirmButtonColor: confirmButtonColor,
		confirmButtonText: params.confirmButtonText || "OK",   
		closeOnConfirm: false,
		showLoaderOnConfirm: true,
		html: true
	}, function(){ // Callback of [OK] button
		//swal.close();  
		if(params.cb) {params.cb();}
	});
}