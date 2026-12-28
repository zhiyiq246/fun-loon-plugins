// 每日天气 v3：城市参数可改（插件 [Argument]），无参数回退化州。
// 主接口 Open-Meteo(https,经纬度)，失败切 sojson(http,城市代码)。免 key。
(function () {
  var args = {};
  try {
    if (typeof $argument === "object" && $argument) args = $argument;
    else if (typeof $argument === "string" && $argument) {
      try { args = JSON.parse($argument); }
      catch (e) {
        $argument.split("&").forEach(function (kv) {
          var p = kv.split("=");
          if (p[0]) args[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || "");
        });
      }
    }
  } catch (e) {}
  var cityName = (args.cityName || "化州") + "";
  var cityCode = (args.cityCode || "101282003") + "";
  var lat = parseFloat(args.lat); if (isNaN(lat)) lat = 21.66;
  var lon = parseFloat(args.lon); if (isNaN(lon)) lon = 110.63;
  var title = cityName + "今日天气";
  var done = false;
  function finish(sub, body) {
    if (done) return; done = true;
    $notification.post(title, sub, body);
    $done();
  }
  function fromSojson() {
    $httpClient.get({ url: "http://t.weather.sojson.com/api/weather/city/" + cityCode, timeout: 15000 }, function (error, response, data) {
      if (!error && data) {
        try {
          var j = JSON.parse(data), d = j.data || {}, f = (d.forecast && d.forecast[0]) || {};
          if (f.type) {
            var sub = f.type + " " + (f.low || "").replace("低温 ", "") + " ~ " + (f.high || "").replace("高温 ", "");
            var parts = [];
            if (d.wendu) parts.push("现在 " + d.wendu + "℃");
            if (d.shidu) parts.push("湿度 " + d.shidu);
            if (f.fx || f.fl) parts.push((f.fx || "") + (f.fl || ""));
            if (d.quality) parts.push("空气" + d.quality);
            var body = parts.join(" · ");
            if (f.notice) body += "\n" + f.notice;
            finish(sub, body);
            return;
          }
        } catch (e) {}
      }
      finish("天气数据没拉到", "两个接口都没响应，明早会自动再试。");
    });
  }
  function fromOpenMeteo() {
    var url = "https://api.open-meteo.com/v1/forecast?latitude=" + lat + "&longitude=" + lon + "&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=Asia%2FShanghai";
    $httpClient.get({ url: url, timeout: 15000 }, function (error, response, data) {
      if (!error && data) {
        try {
          var j = JSON.parse(data), c = j.current || {}, dy = j.daily || {};
          var codes = {0:"晴",1:"晴间多云",2:"多云",3:"阴",45:"雾",48:"雾",51:"小毛毛雨",53:"毛毛雨",55:"大毛毛雨",61:"小雨",63:"中雨",65:"大雨",80:"阵雨",81:"阵雨",82:"暴雨",95:"雷阵雨"};
          var type = codes[dy.weather_code && dy.weather_code[0]] || codes[c.weather_code] || "天气";
          var sub = type + " " + Math.round(dy.temperature_2m_min[0]) + "℃ ~ " + Math.round(dy.temperature_2m_max[0]) + "℃";
          var body = "现在 " + Math.round(c.temperature_2m) + "℃ · 湿度 " + c.relative_humidity_2m + "% · 风速 " + Math.round(c.wind_speed_10m) + "km/h";
          finish(sub, body);
          return;
        } catch (e) {}
      }
      console.log("open-meteo failed, fallback sojson");
      fromSojson();
    });
  }
  fromOpenMeteo();
})();
