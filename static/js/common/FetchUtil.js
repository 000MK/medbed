const FetchUtil = {
  queryCsrfToken: function() {
    const defaultValue = ''
    const meta = document.querySelector('meta[name=csrf-token]');
    const token = meta && meta.getAttribute('content');
    return token ?? defaultValue;
  },
  createHeader: function() {
    var h = new Headers();
    h.append('Accept', 'application/json');
    h.append('Content-Type', 'application/json');
    h.append('X-CSRF-Token', this.queryCsrfToken()); // for rails7
    return h;
  },
  get: function(params) {
    params.method = 'GET';
    this.request(params);
  },
  post: function(params) {
    params.method = 'POST';
    this.request(params);
  },
  request: function(params) {
    params = params || {};
    var method = (params.method || "").toUpperCase();
    var url = params.url;
    var postData = params.data;
    var beforeSend = params.beforeSend;
    var successCB = params.success;
    var errorCB = params.error;
    var completeCB = params.complete;
    var isAwait = params.isAwait;
    
    // for debug
    var isDebug = params.isDebug;
    var tag = params.tag; 

    var headers = this.createHeader();

    var req = null;
    switch(method) {
      case 'GET':
        req = new Request(url, {
          method: 'GET',
          //mode: 'cors',
          //cache: 'reload', // 'default'
          headers: headers,
        });
        break;

      case 'POST':
        req = new Request(url, {
          method: 'POST',
          //mode: 'cors',
          //cache: 'reload', // 'default'
          headers: headers,
          body: postData,
        });
        break;

      default:
        break;
    }

    if(isDebug) {
      console.debug('[', method, tag || url, '] postData => ', postData);
    }

    if(beforeSend) {
        beforeSend(params);
    }

    fetch(req).then(function(response) {
      // 處理成 json 再 return
      //return response.json();
      
      // 然後解析成 json
      return response.json().then(json => ({
        status: response.status,
        statusText: response.statusText,
        data: json
      }));
    })
    .then(function(json) {
      try { // for promise debug
        if(successCB){
          if(isDebug) {
            console.debug('[', method, tag || url, '] response => ', json);
          }

          successCB(json);
        }
      } catch(e) {
        console.error(e);
        if(errorCB){
          errorCB(e);
        }
      } finally {
        if(completeCB) {
          completeCB(json);
        }
      }
    })
    .catch(function(err) {
      if(errorCB){
        errorCB(err);
      }
      if(completeCB) {
        completeCB(err);
      }
    });
    //.done();
  },
  download: function(url) {
    window.location = url;
    // window.open(url);
  }
};
